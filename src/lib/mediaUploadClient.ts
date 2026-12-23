import { auth } from './firebase';

export interface UploadedMediaResult {
  url: string;
  filename: string;
  type: 'photo' | 'video';
  size: number;
}

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'];

export async function uploadOwnerMediaFile(file: File): Promise<UploadedMediaResult> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in as the restaurant owner before uploading media.');
  }

  const mime = (file.type || '').toLowerCase();
  const isImage = ACCEPTED_IMAGE_TYPES.includes(mime);
  const isVideo = ACCEPTED_VIDEO_TYPES.includes(mime);

  if (!isImage && !isVideo) {
    throw new Error('Unsupported format. Please upload JPG, PNG, WebP images or MP4/WebM videos.');
  }

  const maxBytes = isImage ? 10 * 1024 * 1024 : 30 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(isImage ? 'Image must be 10 MB or smaller.' : 'Video must be 30 MB or smaller.');
  }

  const idToken = await user.getIdToken();
  const res = await fetch('/api/media/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': mime,
    },
    body: file,
  });

  const payload = (await res.json().catch(() => ({}))) as Partial<UploadedMediaResult> & { error?: string };
  if (!res.ok || !payload.url) {
    throw new Error(payload.error || 'Upload failed. Please try again or paste a direct URL.');
  }

  return payload as UploadedMediaResult;
}

export async function deleteOwnerMediaFile(url: string): Promise<void> {
  const match = url.match(/^\/uploads\/([a-f0-9-]{36}\.(jpg|png|webp|mp4|webm))$/);
  if (!match) return;
  const user = auth.currentUser;
  if (!user) return;
  const idToken = await user.getIdToken();
  await fetch(`/api/media/${match[1]}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${idToken}` },
  }).catch(() => undefined);
}
