import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';

const PROJECT_ID = 'curious-cogency-clhpf';
const OWNER_EMAIL = (process.env.OWNER_ADMIN_EMAIL || 'rnmaurya669@gmail.com').trim().toLowerCase();
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

const ALLOWED_MIME_MAP: Record<string, { ext: string; type: 'photo' | 'video'; maxBytes: number }> = {
  'image/jpeg': { ext: 'jpg', type: 'photo', maxBytes: 10 * 1024 * 1024 },
  'image/png': { ext: 'png', type: 'photo', maxBytes: 10 * 1024 * 1024 },
  'image/webp': { ext: 'webp', type: 'photo', maxBytes: 10 * 1024 * 1024 },
  'video/mp4': { ext: 'mp4', type: 'video', maxBytes: 30 * 1024 * 1024 },
  'video/webm': { ext: 'webm', type: 'video', maxBytes: 30 * 1024 * 1024 },
};

const SAFE_UPLOAD_NAME_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|png|webp|mp4|webm)$/;

interface JwkCache {
  keys: Map<string, crypto.KeyObject>;
  expiresAt: number;
}

let jwkCache: JwkCache | null = null;

async function getFirebasePublicKey(kid: string): Promise<crypto.KeyObject | null> {
  const now = Date.now();
  if (!jwkCache || now >= jwkCache.expiresAt || !jwkCache.keys.has(kid)) {
    const res = await fetch(JWKS_URL);
    if (!res.ok) return null;
    const body = (await res.json()) as { keys?: Array<crypto.JsonWebKey & { kid?: string }> };
    const map = new Map<string, crypto.KeyObject>();
    for (const jwk of body.keys ?? []) {
      if (jwk.kid) {
        map.set(jwk.kid, crypto.createPublicKey({ key: jwk, format: 'jwk' }));
      }
    }
    jwkCache = { keys: map, expiresAt: now + 55 * 60 * 1000 };
  }
  return jwkCache.keys.get(kid) ?? null;
}

interface VerifiedTokenPayload {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  iss?: string;
  aud?: string;
  exp?: number;
}

async function verifyOwnerBearer(req: Request): Promise<{ ok: true; email: string } | { ok: false; status: number; error: string }> {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Owner sign-in token required.' };
  }
  const token = header.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Invalid authentication token format.' };
  }

  try {
    const [rawHeader, rawPayload, rawSig] = parts;
    const jwtHeader = JSON.parse(Buffer.from(rawHeader, 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (jwtHeader.alg !== 'RS256' || !jwtHeader.kid) {
      return { ok: false, status: 401, error: 'Unsupported token algorithm.' };
    }

    const publicKey = await getFirebasePublicKey(jwtHeader.kid);
    if (!publicKey) {
      return { ok: false, status: 401, error: 'Unable to verify signing key.' };
    }

    const signedData = Buffer.from(`${rawHeader}.${rawPayload}`);
    const signature = Buffer.from(rawSig, 'base64url');
    const validSig = crypto.verify('RSA-SHA256', signedData, publicKey, signature);
    if (!validSig) {
      return { ok: false, status: 401, error: 'Invalid token signature.' };
    }

    const payload = JSON.parse(Buffer.from(rawPayload, 'base64url').toString('utf8')) as VerifiedTokenPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.iss !== `https://securetoken.google.com/${PROJECT_ID}` ||
      payload.aud !== PROJECT_ID ||
      !payload.exp ||
      payload.exp <= nowSec
    ) {
      return { ok: false, status: 401, error: 'Token expired or invalid audience.' };
    }

    if (!payload.email_verified || (payload.email || '').toLowerCase() !== OWNER_EMAIL) {
      return { ok: false, status: 403, error: 'Only the authorized restaurant owner can upload or delete media files.' };
    }

    return { ok: true, email: payload.email || OWNER_EMAIL };
  } catch {
    return { ok: false, status: 401, error: 'Failed to verify authentication token.' };
  }
}

function matchesMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  switch (mime) {
    case 'image/jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'image/png':
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    case 'image/webp':
      return (
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'video/mp4':
      return buf.subarray(4, 8).toString('ascii') === 'ftyp';
    case 'video/webm':
      return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    default:
      return false;
  }
}

export function createMediaUploadRouter() {
  const router = express.Router();
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  router.post(
    '/upload',
    express.raw({
      type: Object.keys(ALLOWED_MIME_MAP),
      limit: '30mb',
    }),
    async (req: Request, res: Response) => {
      const authResult = await verifyOwnerBearer(req);
      if (!authResult.ok) {
        res.status(authResult.status).json({ error: authResult.error });
        return;
      }

      const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const rule = ALLOWED_MIME_MAP[contentType];
      if (!rule) {
        res.status(400).json({ error: 'Only JPEG, PNG, WebP images and MP4/WebM videos are allowed.' });
        return;
      }

      const data = req.body;
      if (!Buffer.isBuffer(data) || data.length === 0) {
        res.status(400).json({ error: 'Empty upload payload.' });
        return;
      }

      if (data.length > rule.maxBytes) {
        res.status(413).json({
          error: rule.type === 'photo' ? 'Image must be 10 MB or smaller.' : 'Video must be 30 MB or smaller.',
        });
        return;
      }

      if (!matchesMagicBytes(data, contentType)) {
        res.status(400).json({ error: 'File contents do not match the declared image or video format.' });
        return;
      }

      const filename = `${crypto.randomUUID()}.${rule.ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      await fs.promises.writeFile(targetPath, data);
      res.status(201).json({
        url: `/uploads/${filename}`,
        filename,
        type: rule.type,
        size: data.length,
      });
    },
  );

  router.delete('/:filename', async (req: Request, res: Response) => {
    const authResult = await verifyOwnerBearer(req);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const filename = String(req.params.filename || '').trim();
    if (!SAFE_UPLOAD_NAME_RE.test(filename)) {
      res.status(400).json({ error: 'Invalid media filename.' });
      return;
    }

    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid file path.' });
      return;
    }

    if (fs.existsSync(targetPath)) {
      await fs.promises.unlink(targetPath);
    }
    res.json({ deleted: true });
  });

  return router;
}
