import crypto from 'node:crypto';
import express from 'express';
import {
  hashPassword,
  optionalAuth,
  requireAuth,
  requireRole,
  signAuthToken,
  toPublicUser,
  verifyPassword,
} from './auth.ts';
import type { AuthedRequest } from './auth.ts';
import { getDb, mutateDb } from './store.ts';
import {
  askBatohiAssistant,
  askBatohiAssistantStream,
  type ChatMenuItemInput,
  type ChatMessageInput,
} from './gemini.ts';
import type {
  CouponRecord,
  MenuItemRecord,
  OrderItemRecord,
  OrderRecord,
  OrderServiceType,
  OrderStatus,
  PaymentMethod,
  RefundRecord,
  RefundStatus,
  ReservationRecord,
  ReservationStatus,
  RestaurantRecord,
  ReviewRecord,
  SettlementRecord,
  UserRecord,
  UserRole,
} from './types.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SAFE_URL_RE = /^(https?:\/\/|\/)/i;

const ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

const SERVICE_TYPES: OrderServiceType[] = [
  'delivery',
  'takeout',
  'dine_in',
  'drive_through',
];

const RESERVATION_STATUSES: ReservationStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
];

const REFUND_STATUSES: RefundStatus[] = [
  'requested',
  'approved',
  'processed',
  'rejected',
];

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeImageUrl(value: unknown, fallback: string): string {
  const s = cleanString(value, 500);
  if (!s) return fallback;
  return SAFE_URL_RE.test(s) ? s : fallback;
}

function toSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || `restaurant-${Date.now()}`
  );
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim(),
  );
}

function computeCouponDiscount(
  coupon: CouponRecord,
  subtotal: number,
  restaurantId: string,
): { valid: boolean; discount: number; reason?: string } {
  if (!coupon.isActive) {
    return { valid: false, discount: 0, reason: 'This coupon is currently inactive.' };
  }
  if (coupon.restaurantId && coupon.restaurantId !== restaurantId) {
    return {
      valid: false,
      discount: 0,
      reason: 'This coupon is not valid for the selected restaurant.',
    };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, discount: 0, reason: 'This coupon has expired.' };
  }
  if (
    coupon.usageLimit !== null &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    return {
      valid: false,
      discount: 0,
      reason: 'This coupon has reached its usage limit.',
    };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discount: 0,
      reason: `Minimum order of ₹${coupon.minOrderAmount} required for this coupon.`,
    };
  }
  let discount =
    coupon.type === 'percentage'
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.round(coupon.value);
  if (coupon.maxDiscount !== null && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  if (discount > subtotal) discount = subtotal;
  return { valid: true, discount };
}

function buildPublicRestaurant(r: RestaurantRecord, distanceKm?: number | null) {
  const db = getDb();
  const reviews = db.reviews.filter((rev) => rev.restaurantId === r.id);
  const platformAvg =
    reviews.length > 0
      ? Math.round(
          (reviews.reduce((s, rev) => s + rev.rating, 0) / reviews.length) * 10,
        ) / 10
      : null;

  return {
    ...r,
    distanceKm: distanceKm ?? null,
    platformRating: platformAvg,
    platformReviewCount: reviews.length,
    menuCount: r.menu.length,
  };
}

export function createApiRouter() {
  const router = express.Router();

  // --- HEALTH & PAYMENTS STATUS ---
  router.get('/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  router.get('/payments/status', (_req, res) => {
    const configured = isRazorpayConfigured();
    res.json({
      razorpayConfigured: configured,
      keyId: configured ? process.env.RAZORPAY_KEY_ID!.trim() : null,
      supportedMethods: configured
        ? ['COD', 'PAY_AT_COUNTER', 'RAZORPAY']
        : ['COD', 'PAY_AT_COUNTER'],
    });
  });

  // --- AUTH ---
  router.get('/auth/bootstrap-status', (_req, res) => {
    const db = getDb();
    const hasAdmin = db.users.some((u) => u.role === 'super_admin');
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE?.trim());
    res.json({
      needsAdminSetup: !hasAdmin && !envPasscodeSet,
      envPasscodeSet,
      hasAdmin,
    });
  });

  router.post('/auth/setup-admin', async (req, res) => {
    const name = cleanString(req.body?.name, 80);
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const phone = cleanString(req.body?.phone, 20);
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    const result = await mutateDb((db) => {
      const hasAdmin = db.users.some((u) => u.role === 'super_admin');
      if (hasAdmin || process.env.ADMIN_PASSCODE?.trim()) {
        return { error: 'Super Admin setup is already locked.' as const, status: 409 };
      }
      if (db.users.some((u) => u.email === email)) {
        return { error: 'An account with this email already exists.' as const, status: 409 };
      }
      const { salt, hash } = hashPassword(password);
      const user: UserRecord = {
        id: newId('usr'),
        name,
        email,
        phone: phone || '',
        role: 'super_admin',
        passwordSalt: salt,
        passwordHash: hash,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      return { user };
    });

    if ('error' in result) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }

    const token = signAuthToken(result.user);
    res.status(201).json({ token, user: toPublicUser(result.user) });
  });

  router.post('/auth/signup', async (req, res) => {
    const name = cleanString(req.body?.name, 80);
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const phone = cleanString(req.body?.phone, 20);
    const rawRole = cleanString(req.body?.role, 30);
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    const allowedSignupRoles: UserRole[] = [
      'customer',
      'restaurant_owner',
      'delivery_partner',
    ];
    const role: UserRole = allowedSignupRoles.includes(rawRole as UserRole)
      ? (rawRole as UserRole)
      : 'customer';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (phone.replace(/[^\d]/g, '').length < 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const result = await mutateDb((db) => {
      if (db.users.some((u) => u.email === email)) {
        return { error: 'An account with this email already exists.' as const };
      }
      const { salt, hash } = hashPassword(password);
      const user: UserRecord = {
        id: newId('usr'),
        name,
        email,
        phone,
        role,
        passwordSalt: salt,
        passwordHash: hash,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      return { user };
    });

    if ('error' in result) {
      res.status(409).json({ error: result.error });
      return;
    }

    const token = signAuthToken(result.user);
    res.status(201).json({ token, user: toPublicUser(result.user) });
  });

  router.post('/auth/login', async (req, res) => {
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_RE.test(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    // Optional ADMIN_PASSCODE env override for Super Admin login
    const envAdminPass = process.env.ADMIN_PASSCODE?.trim();
    if (envAdminPass && email === 'admin@batohidhaba.local') {
      const a = Buffer.from(password, 'utf8');
      const b = Buffer.from(envAdminPass, 'utf8');
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const adminRecord = await mutateDb((db) => {
          let existing = db.users.find((u) => u.email === email);
          if (!existing) {
            const { salt, hash } = hashPassword(envAdminPass);
            existing = {
              id: 'usr-env-admin',
              name: 'Super Admin',
              email,
              phone: '',
              role: 'super_admin',
              passwordSalt: salt,
              passwordHash: hash,
              isActive: true,
              createdAt: new Date().toISOString(),
            };
            db.users.push(existing);
          }
          return existing;
        });
        const token = signAuthToken(adminRecord);
        res.json({ token, user: toPublicUser(adminRecord) });
        return;
      }
    }

    const db = getDb();
    const user = db.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ error: 'This account has been deactivated.' });
      return;
    }

    const token = signAuthToken(user);
    res.json({ token, user: toPublicUser(user) });
  });

  router.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  // --- RESTAURANTS ---
  router.get('/restaurants', optionalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const search = cleanString(req.query.search, 100).toLowerCase();
    const city = cleanString(req.query.city, 80).toLowerCase();
    const vegOnly = req.query.vegOnly === 'true';
    const includeAll =
      req.query.includeAll === 'true' && req.auth?.role === 'super_admin';
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const hasCoords =
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180;

    let list = db.restaurants.filter((r) => {
      if (!includeAll && r.status !== 'approved') return false;
      if (vegOnly && !r.isPureVeg) return false;
      if (city && city !== 'all') {
        const hay = `${r.city} ${r.locality} ${r.address} ${r.state}`.toLowerCase();
        if (!hay.includes(city)) return false;
      }
      if (search) {
        const hay =
          `${r.name} ${r.cuisineSummary} ${r.locality} ${r.city} ${r.address} ${r.menu
            .map((m) => m.name)
            .join(' ')}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const mapped = list.map((r) => {
      const dist =
        hasCoords && r.lat !== null && r.lng !== null
          ? haversineKm(lat, lng, r.lat, r.lng)
          : null;
      return buildPublicRestaurant(r, dist);
    });

    if (hasCoords) {
      mapped.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }

    res.json({ restaurants: mapped });
  });

  router.get('/restaurants/:idOrSlug', optionalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const key = cleanString(req.params.idOrSlug, 100);
    const restaurant = db.restaurants.find(
      (r) => r.id === key || r.slug === key,
    );
    if (!restaurant) {
      res.status(404).json({ error: 'Restaurant not found.' });
      return;
    }
    if (restaurant.status !== 'approved') {
      const isAdmin = req.auth?.role === 'super_admin';
      const isOwner = req.auth?.sub && restaurant.ownerId === req.auth.sub;
      if (!isAdmin && !isOwner) {
        res.status(404).json({ error: 'Restaurant is not currently active.' });
        return;
      }
    }
    res.json({ restaurant: buildPublicRestaurant(restaurant) });
  });

  router.post(
    '/restaurants',
    requireAuth,
    requireRole('restaurant_owner', 'super_admin'),
    async (req: AuthedRequest, res) => {
      const name = cleanString(req.body?.name, 100);
      const tagline = cleanString(req.body?.tagline, 140) || 'Freshly prepared daily.';
      const description = cleanString(req.body?.description, 600);
      const cuisineSummary = cleanString(req.body?.cuisineSummary, 160);
      const address = cleanString(req.body?.address, 260);
      const locality = cleanString(req.body?.locality, 100);
      const city = cleanString(req.body?.city, 80);
      const state = cleanString(req.body?.state, 80) || 'Uttar Pradesh';
      const pincode = cleanString(req.body?.pincode, 12);
      const phone = cleanString(req.body?.phone, 24);
      const whatsapp = cleanString(req.body?.whatsapp, 20).replace(/[^\d]/g, '') || phone.replace(/[^\d]/g, '');
      const openingHours = cleanString(req.body?.openingHours, 100) || 'Mon – Sun';
      const avgCost = cleanString(req.body?.avgCost, 40) || '₹200 – ₹400';
      const gstNumber = cleanString(req.body?.gstNumber, 30);
      const isPureVeg = Boolean(req.body?.isPureVeg ?? true);
      const hasVeganOptions = Boolean(req.body?.hasVeganOptions ?? false);
      const latVal = req.body?.lat !== undefined && req.body?.lat !== '' ? Number(req.body.lat) : null;
      const lngVal = req.body?.lng !== undefined && req.body?.lng !== '' ? Number(req.body.lng) : null;

      if (name.length < 2 || address.length < 5 || city.length < 2 || phone.replace(/[^\d]/g, '').length < 10) {
        res.status(400).json({
          error: 'Restaurant name, city, full address, and valid phone number are required.',
        });
        return;
      }

      const heroImage = sanitizeImageUrl(
        req.body?.heroImage,
        '/src/assets/images/hero_dhaba_feast_1797916927781.jpg',
      );

      const isAdmin = req.auth!.role === 'super_admin';

      const created = await mutateDb((db) => {
        const id = newId('rest');
        let slug = toSlug(name);
        if (db.restaurants.some((r) => r.slug === slug)) {
          slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
        }

        const record: RestaurantRecord = {
          id,
          slug,
          ownerId: isAdmin && typeof req.body?.ownerId === 'string' ? req.body.ownerId : req.auth!.sub,
          name,
          tagline,
          description: description || `${name} serving ${cuisineSummary || 'fresh meals'} in ${city}.`,
          cuisineSummary: cuisineSummary || 'Indian Cuisine',
          address,
          locality: locality || city,
          city,
          state,
          pincode,
          phone,
          whatsapp,
          openingHours,
          avgCost,
          isPureVeg,
          hasVeganOptions,
          services: ['Dine-in', 'Takeout', 'Delivery'],
          features: ['Freshly cooked'],
          gstNumber: gstNumber || undefined,
          gstRatePercent: 5,
          commissionPercent: 10,
          heroImage,
          galleryImages: [],
          lat: latVal !== null && Number.isFinite(latVal) ? latVal : null,
          lng: lngVal !== null && Number.isFinite(lngVal) ? lngVal : null,
          externalRating: null,
          externalReviewCount: null,
          status: isAdmin ? 'approved' : 'pending',
          createdAt: new Date().toISOString(),
          menu: [],
        };
        db.restaurants.push(record);

        const ownerUser = db.users.find((u) => u.id === req.auth!.sub);
        if (ownerUser && ownerUser.role === 'restaurant_owner' && !ownerUser.restaurantId) {
          ownerUser.restaurantId = id;
        }
        return record;
      });

      res.status(201).json({ restaurant: buildPublicRestaurant(created) });
    },
  );

  router.patch(
    '/restaurants/:id',
    requireAuth,
    requireRole('restaurant_owner', 'super_admin'),
    async (req: AuthedRequest, res) => {
      const restId = cleanString(req.params.id, 100);
      const isAdmin = req.auth!.role === 'super_admin';

      const result = await mutateDb((db) => {
        const rest = db.restaurants.find((r) => r.id === restId);
        if (!rest) return { error: 'Restaurant not found.', status: 404 as const };
        if (!isAdmin && rest.ownerId !== req.auth!.sub) {
          return { error: 'Forbidden: you do not own this restaurant.', status: 403 as const };
        }

        if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
          rest.name = cleanString(req.body.name, 100);
        }
        if (typeof req.body?.tagline === 'string') rest.tagline = cleanString(req.body.tagline, 140);
        if (typeof req.body?.description === 'string') rest.description = cleanString(req.body.description, 600);
        if (typeof req.body?.cuisineSummary === 'string') rest.cuisineSummary = cleanString(req.body.cuisineSummary, 160);
        if (typeof req.body?.address === 'string' && req.body.address.trim()) rest.address = cleanString(req.body.address, 260);
        if (typeof req.body?.locality === 'string') rest.locality = cleanString(req.body.locality, 100);
        if (typeof req.body?.city === 'string' && req.body.city.trim()) rest.city = cleanString(req.body.city, 80);
        if (typeof req.body?.phone === 'string' && req.body.phone.trim()) rest.phone = cleanString(req.body.phone, 24);
        if (typeof req.body?.whatsapp === 'string') rest.whatsapp = cleanString(req.body.whatsapp, 20).replace(/[^\d]/g, '');
        if (typeof req.body?.openingHours === 'string') rest.openingHours = cleanString(req.body.openingHours, 100);
        if (typeof req.body?.avgCost === 'string') rest.avgCost = cleanString(req.body.avgCost, 40);
        if (typeof req.body?.gstNumber === 'string') rest.gstNumber = cleanString(req.body.gstNumber, 30);
        if (typeof req.body?.isPureVeg === 'boolean') rest.isPureVeg = req.body.isPureVeg;
        if (typeof req.body?.hasVeganOptions === 'boolean') rest.hasVeganOptions = req.body.hasVeganOptions;
        if (typeof req.body?.heroImage === 'string') {
          rest.heroImage = sanitizeImageUrl(req.body.heroImage, rest.heroImage);
        }

        if (isAdmin) {
          if (['approved', 'pending', 'suspended'].includes(req.body?.status)) {
            rest.status = req.body.status;
          }
          if (req.body?.commissionPercent !== undefined) {
            const c = Number(req.body.commissionPercent);
            if (Number.isFinite(c) && c >= 0 && c <= 50) {
              rest.commissionPercent = Math.round(c * 10) / 10;
            }
          }
          if (req.body?.gstRatePercent !== undefined) {
            const g = Number(req.body.gstRatePercent);
            if (Number.isFinite(g) && g >= 0 && g <= 28) {
              rest.gstRatePercent = Math.round(g * 10) / 10;
            }
          }
          if (typeof req.body?.ownerId === 'string') {
            rest.ownerId = req.body.ownerId || null;
          }
        }
        return { rest };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ restaurant: buildPublicRestaurant(result.rest) });
    },
  );

  // --- MENU CRUD ---
  router.post(
    '/restaurants/:id/menu',
    requireAuth,
    requireRole('restaurant_owner', 'super_admin'),
    async (req: AuthedRequest, res) => {
      const restId = cleanString(req.params.id, 100);
      const name = cleanString(req.body?.name, 100);
      const categoryTitle = cleanString(req.body?.categoryTitle, 60) || 'Signature Dishes';
      const subcategory = cleanString(req.body?.subcategory, 60) || 'Specials';
      const note = cleanString(req.body?.note, 180);
      const priceNum =
        req.body?.price === null || req.body?.price === '' || req.body?.price === undefined
          ? null
          : Number(req.body.price);

      if (name.length < 2) {
        res.status(400).json({ error: 'Dish name is required.' });
        return;
      }
      if (priceNum !== null && (!Number.isFinite(priceNum) || priceNum < 0 || priceNum > 50000)) {
        res.status(400).json({ error: 'Enter a valid dish price.' });
        return;
      }

      const isAdmin = req.auth!.role === 'super_admin';
      const result = await mutateDb((db) => {
        const rest = db.restaurants.find((r) => r.id === restId);
        if (!rest) return { error: 'Restaurant not found.', status: 404 as const };
        if (!isAdmin && rest.ownerId !== req.auth!.sub) {
          return { error: 'Forbidden.', status: 403 as const };
        }
        const item: MenuItemRecord = {
          id: newId('item'),
          category: toSlug(categoryTitle),
          categoryTitle,
          categoryNumber: '01',
          subcategory,
          name,
          price: priceNum !== null ? Math.round(priceNum) : null,
          note: note || undefined,
          isChefsSpecial: Boolean(req.body?.isChefsSpecial),
          isSeasonal: Boolean(req.body?.isSeasonal),
          isDesiGhee: Boolean(req.body?.isDesiGhee),
          isSpicy: Boolean(req.body?.isSpicy),
          isVeg: req.body?.isVeg !== false,
          isAvailable: req.body?.isAvailable !== false,
        };
        rest.menu.push(item);
        return { item };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.status(201).json({ item: result.item });
    },
  );

  router.patch(
    '/restaurants/:id/menu/:itemId',
    requireAuth,
    requireRole('restaurant_owner', 'super_admin'),
    async (req: AuthedRequest, res) => {
      const restId = cleanString(req.params.id, 100);
      const itemId = cleanString(req.params.itemId, 100);
      const isAdmin = req.auth!.role === 'super_admin';

      const result = await mutateDb((db) => {
        const rest = db.restaurants.find((r) => r.id === restId);
        if (!rest) return { error: 'Restaurant not found.', status: 404 as const };
        if (!isAdmin && rest.ownerId !== req.auth!.sub) {
          return { error: 'Forbidden.', status: 403 as const };
        }
        const item = rest.menu.find((m) => m.id === itemId);
        if (!item) return { error: 'Menu item not found.', status: 404 as const };

        if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
          item.name = cleanString(req.body.name, 100);
        }
        if (req.body?.price !== undefined) {
          if (req.body.price === null || req.body.price === '') {
            item.price = null;
          } else {
            const p = Number(req.body.price);
            if (Number.isFinite(p) && p >= 0 && p <= 50000) {
              item.price = Math.round(p);
            }
          }
        }
        if (typeof req.body?.note === 'string') item.note = cleanString(req.body.note, 180) || undefined;
        if (typeof req.body?.isAvailable === 'boolean') item.isAvailable = req.body.isAvailable;
        if (typeof req.body?.isChefsSpecial === 'boolean') item.isChefsSpecial = req.body.isChefsSpecial;
        return { item };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ item: result.item });
    },
  );

  router.delete(
    '/restaurants/:id/menu/:itemId',
    requireAuth,
    requireRole('restaurant_owner', 'super_admin'),
    async (req: AuthedRequest, res) => {
      const restId = cleanString(req.params.id, 100);
      const itemId = cleanString(req.params.itemId, 100);
      const isAdmin = req.auth!.role === 'super_admin';

      const result = await mutateDb((db) => {
        const rest = db.restaurants.find((r) => r.id === restId);
        if (!rest) return { error: 'Restaurant not found.', status: 404 as const };
        if (!isAdmin && rest.ownerId !== req.auth!.sub) {
          return { error: 'Forbidden.', status: 403 as const };
        }
        const before = rest.menu.length;
        rest.menu = rest.menu.filter((m) => m.id !== itemId);
        if (rest.menu.length === before) {
          return { error: 'Menu item not found.', status: 404 as const };
        }
        return { ok: true };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ ok: true });
    },
  );

  // --- COUPONS ---
  router.get('/coupons/public', (req, res) => {
    const db = getDb();
    const restId = cleanString(req.query.restaurantId, 100);
    const now = Date.now();
    const active = db.coupons.filter((c) => {
      if (!c.isActive) return false;
      if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return false;
      if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return false;
      if (restId && c.restaurantId && c.restaurantId !== restId) return false;
      return true;
    });
    res.json({ coupons: active });
  });

  router.get(
    '/coupons',
    requireAuth,
    requireRole('super_admin', 'restaurant_owner'),
    (req: AuthedRequest, res) => {
      const db = getDb();
      if (req.auth!.role === 'super_admin') {
        res.json({ coupons: db.coupons });
        return;
      }
      const ownedIds = new Set(
        db.restaurants
          .filter((r) => r.ownerId === req.auth!.sub)
          .map((r) => r.id),
      );
      res.json({
        coupons: db.coupons.filter(
          (c) => c.restaurantId && ownedIds.has(c.restaurantId),
        ),
      });
    },
  );

  router.post(
    '/coupons',
    requireAuth,
    requireRole('super_admin', 'restaurant_owner'),
    async (req: AuthedRequest, res) => {
      const code = cleanString(req.body?.code, 24)
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '');
      const title = cleanString(req.body?.title, 80);
      const description = cleanString(req.body?.description, 200);
      const type = req.body?.type === 'flat' ? 'flat' : 'percentage';
      const value = Number(req.body?.value);
      const minOrderAmount = Math.max(0, Number(req.body?.minOrderAmount) || 0);
      const maxDiscount =
        req.body?.maxDiscount !== undefined &&
        req.body?.maxDiscount !== '' &&
        req.body?.maxDiscount !== null
          ? Number(req.body.maxDiscount)
          : null;
      const usageLimit =
        req.body?.usageLimit !== undefined &&
        req.body?.usageLimit !== '' &&
        req.body?.usageLimit !== null
          ? Math.max(1, Math.floor(Number(req.body.usageLimit)))
          : null;
      const expiresAt = cleanString(req.body?.expiresAt, 40) || null;
      const requestedRestId = cleanString(req.body?.restaurantId, 100) || null;

      if (code.length < 3 || !title) {
        res.status(400).json({ error: 'Coupon code (min 3 chars) and title are required.' });
        return;
      }
      if (!Number.isFinite(value) || value <= 0 || (type === 'percentage' && value > 90)) {
        res.status(400).json({ error: 'Enter a valid discount value.' });
        return;
      }

      const isAdmin = req.auth!.role === 'super_admin';
      const result = await mutateDb((db) => {
        if (db.coupons.some((c) => c.code === code)) {
          return { error: 'A coupon with this code already exists.', status: 409 as const };
        }
        let targetRestId: string | null = requestedRestId;
        if (!isAdmin) {
          const owned = db.restaurants.find(
            (r) =>
              r.ownerId === req.auth!.sub &&
              (!requestedRestId || r.id === requestedRestId),
          );
          if (!owned) {
            return { error: 'No owned restaurant found for this coupon.', status: 403 as const };
          }
          targetRestId = owned.id;
        }
        const coupon: CouponRecord = {
          id: newId('cpn'),
          code,
          title,
          description,
          type,
          value: Math.round(value),
          minOrderAmount: Math.round(minOrderAmount),
          maxDiscount: maxDiscount !== null && Number.isFinite(maxDiscount) ? Math.round(maxDiscount) : null,
          restaurantId: targetRestId,
          usageLimit,
          usedCount: 0,
          isActive: true,
          expiresAt,
          createdBy: req.auth!.sub,
          createdAt: new Date().toISOString(),
        };
        db.coupons.push(coupon);
        return { coupon };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.status(201).json({ coupon: result.coupon });
    },
  );

  router.patch(
    '/coupons/:id',
    requireAuth,
    requireRole('super_admin', 'restaurant_owner'),
    async (req: AuthedRequest, res) => {
      const id = cleanString(req.params.id, 100);
      const isAdmin = req.auth!.role === 'super_admin';
      const result = await mutateDb((db) => {
        const coupon = db.coupons.find((c) => c.id === id);
        if (!coupon) return { error: 'Coupon not found.', status: 404 as const };
        if (!isAdmin) {
          const owned = db.restaurants.some(
            (r) => r.id === coupon.restaurantId && r.ownerId === req.auth!.sub,
          );
          if (!owned) return { error: 'Forbidden.', status: 403 as const };
        }
        if (typeof req.body?.isActive === 'boolean') coupon.isActive = req.body.isActive;
        return { coupon };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ coupon: result.coupon });
    },
  );

  router.delete(
    '/coupons/:id',
    requireAuth,
    requireRole('super_admin', 'restaurant_owner'),
    async (req: AuthedRequest, res) => {
      const id = cleanString(req.params.id, 100);
      const isAdmin = req.auth!.role === 'super_admin';
      const result = await mutateDb((db) => {
        const coupon = db.coupons.find((c) => c.id === id);
        if (!coupon) return { error: 'Coupon not found.', status: 404 as const };
        if (!isAdmin) {
          const owned = db.restaurants.some(
            (r) => r.id === coupon.restaurantId && r.ownerId === req.auth!.sub,
          );
          if (!owned) return { error: 'Forbidden.', status: 403 as const };
        }
        db.coupons = db.coupons.filter((c) => c.id !== id);
        return { ok: true };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ ok: true });
    },
  );

  router.post('/coupons/validate', (req, res) => {
    const db = getDb();
    const code = cleanString(req.body?.code, 24).toUpperCase();
    const restaurantId = cleanString(req.body?.restaurantId, 100);
    const subtotal = Math.max(0, Number(req.body?.subtotal) || 0);
    const coupon = db.coupons.find((c) => c.code === code);
    if (!coupon) {
      res.status(404).json({ error: 'Invalid coupon code.' });
      return;
    }
    const check = computeCouponDiscount(coupon, subtotal, restaurantId);
    if (!check.valid) {
      res.status(400).json({ error: check.reason });
      return;
    }
    res.json({
      coupon: {
        code: coupon.code,
        title: coupon.title,
        type: coupon.type,
        value: coupon.value,
      },
      discountAmount: check.discount,
    });
  });

  // --- ORDERS ---
  router.get('/orders', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const { role, sub } = req.auth!;

    let list: OrderRecord[] = [];
    if (role === 'super_admin') {
      list = db.orders;
    } else if (role === 'restaurant_owner') {
      const ownedIds = new Set(
        db.restaurants.filter((r) => r.ownerId === sub).map((r) => r.id),
      );
      list = db.orders.filter((o) => ownedIds.has(o.restaurantId));
    } else if (role === 'delivery_partner') {
      list = db.orders.filter((o) => o.assignedDeliveryPartnerId === sub);
    } else {
      list = db.orders.filter((o) => o.customerId === sub);
    }

    const sorted = [...list].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    res.json({ orders: sorted });
  });

  router.post('/orders', requireAuth, async (req: AuthedRequest, res) => {
    const restaurantId = cleanString(req.body?.restaurantId, 100);
    const serviceTypeRaw = cleanString(req.body?.serviceType, 30);
    const serviceType: OrderServiceType = SERVICE_TYPES.includes(
      serviceTypeRaw as OrderServiceType,
    )
      ? (serviceTypeRaw as OrderServiceType)
      : 'takeout';
    const paymentMethodRaw = cleanString(req.body?.paymentMethod, 30);
    const paymentMethod: PaymentMethod =
      paymentMethodRaw === 'RAZORPAY'
        ? 'RAZORPAY'
        : paymentMethodRaw === 'PAY_AT_COUNTER'
          ? 'PAY_AT_COUNTER'
          : 'COD';

    const deliveryAddress = cleanString(req.body?.deliveryAddress, 300);
    const customerPhone = cleanString(req.body?.customerPhone, 24);
    const notes = cleanString(req.body?.notes, 280);
    const couponCodeRaw = cleanString(req.body?.couponCode, 24).toUpperCase();
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!rawItems.length) {
      res.status(400).json({ error: 'Add at least one item to place an order.' });
      return;
    }
    if (serviceType === 'delivery' && deliveryAddress.length < 8) {
      res.status(400).json({ error: 'Enter a complete delivery address.' });
      return;
    }
    if (paymentMethod === 'RAZORPAY' && !isRazorpayConfigured()) {
      res.status(503).json({
        error:
          'Online payment gateway is not configured on this server yet. Please choose Cash on Delivery or Pay at Counter.',
      });
      return;
    }

    const result = await mutateDb((db) => {
      const user = db.users.find((u) => u.id === req.auth!.sub);
      if (!user) return { error: 'User not found.', status: 404 as const };

      const rest = db.restaurants.find(
        (r) => r.id === restaurantId && r.status === 'approved',
      );
      if (!rest) return { error: 'Restaurant not available.', status: 404 as const };

      const orderItems: OrderItemRecord[] = [];
      let subtotal = 0;

      for (const raw of rawItems) {
        const itemId = cleanString(raw?.itemId, 100);
        const qty = Math.floor(Number(raw?.quantity));
        if (!itemId || !Number.isFinite(qty) || qty < 1 || qty > 50) {
          return { error: 'Invalid item or quantity.', status: 400 as const };
        }
        const menuItem = rest.menu.find((m) => m.id === itemId && m.isAvailable);
        if (!menuItem) {
          return { error: `Dish not available on menu.`, status: 400 as const };
        }
        if (typeof menuItem.price !== 'number' || menuItem.price <= 0) {
          return {
            error: `"${menuItem.name}" does not have a fixed online price. Please inquire on WhatsApp.`,
            status: 400 as const,
          };
        }
        const lineTotal = menuItem.price * qty;
        subtotal += lineTotal;
        orderItems.push({
          itemId: menuItem.id,
          name: menuItem.name,
          unitPrice: menuItem.price,
          quantity: qty,
          lineTotal,
        });
      }

      let appliedCoupon: CouponRecord | null = null;
      let discountAmount = 0;
      if (couponCodeRaw) {
        const c = db.coupons.find((x) => x.code === couponCodeRaw);
        if (!c) {
          return { error: 'Coupon code not found.', status: 400 as const };
        }
        const check = computeCouponDiscount(c, subtotal, rest.id);
        if (!check.valid) {
          return { error: check.reason || 'Coupon invalid.', status: 400 as const };
        }
        discountAmount = check.discount;
        appliedCoupon = c;
      }

      const taxableAmount = Math.max(0, subtotal - discountAmount);
      const halfRate = rest.gstRatePercent / 2 / 100;
      const cgstAmount = Math.round(taxableAmount * halfRate * 100) / 100;
      const sgstAmount = Math.round(taxableAmount * halfRate * 100) / 100;
      const gstAmount = Math.round((cgstAmount + sgstAmount) * 100) / 100;
      const deliveryFee = serviceType === 'delivery' ? 40 : 0;
      const grandTotal = Math.round(taxableAmount + gstAmount + deliveryFee);

      const commissionAmount =
        Math.round((taxableAmount * rest.commissionPercent) / 100 * 100) / 100;
      const restaurantNetPayout =
        Math.round((taxableAmount - commissionAmount) * 100) / 100;

      db.counters.order += 1;
      db.counters.invoice += 1;
      const now = new Date().toISOString();
      const order: OrderRecord = {
        id: newId('ord'),
        orderNumber: `BD-${db.counters.order}`,
        invoiceNumber: `INV-2026-${db.counters.invoice}`,
        restaurantId: rest.id,
        restaurantName: rest.name,
        restaurantPhone: rest.phone,
        restaurantAddress: rest.address,
        customerId: user.id,
        customerName: user.name,
        customerPhone: customerPhone || user.phone,
        customerEmail: user.email,
        serviceType,
        deliveryAddress:
          serviceType === 'delivery'
            ? deliveryAddress
            : `${serviceType.replace('_', ' ')} at ${rest.name}`,
        notes,
        items: orderItems,
        subtotal,
        couponCode: appliedCoupon ? appliedCoupon.code : null,
        discountAmount,
        taxableAmount,
        cgstAmount,
        sgstAmount,
        gstAmount,
        deliveryFee,
        grandTotal,
        commissionPercent: rest.commissionPercent,
        commissionAmount,
        restaurantNetPayout,
        paymentMethod,
        paymentStatus: 'PENDING',
        status: 'placed',
        assignedDeliveryPartnerId: null,
        assignedDeliveryPartnerName: null,
        settlementId: null,
        timeline: [
          {
            status: 'placed',
            timestamp: now,
            note:
              paymentMethod === 'RAZORPAY'
                ? 'Order placed — awaiting online payment verification.'
                : `Order placed (${paymentMethod === 'COD' ? 'Cash on Delivery' : 'Pay at Counter'}).`,
            updatedBy: user.name,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      if (appliedCoupon) {
        appliedCoupon.usedCount += 1;
      }

      db.orders.push(order);
      return { order };
    });

    if ('error' in result) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }

    res.status(201).json({ order: result.order });
  });

  // REAL Razorpay server-side order creation & HMAC signature verification
  router.post('/payments/razorpay/order', requireAuth, async (req: AuthedRequest, res) => {
    if (!isRazorpayConfigured()) {
      res.status(503).json({
        error:
          'Razorpay credentials are not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable online payments.',
      });
      return;
    }
    const orderId = cleanString(req.body?.orderId, 100);
    const db = getDb();
    const order = db.orders.find(
      (o) => o.id === orderId && o.customerId === req.auth!.sub,
    );
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.paymentStatus === 'PAID') {
      res.status(400).json({ error: 'This order is already paid.' });
      return;
    }

    const keyId = process.env.RAZORPAY_KEY_ID!.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(order.grandTotal * 100),
        currency: 'INR',
        receipt: order.orderNumber,
      }),
    });

    if (!response.ok) {
      res.status(502).json({ error: 'Unable to initialize payment gateway order.' });
      return;
    }

    const rzpOrder = (await response.json()) as { id: string; amount: number; currency: string };
    await mutateDb((mDb) => {
      const target = mDb.orders.find((o) => o.id === order.id);
      if (target) {
        target.razorpayOrderId = rzpOrder.id;
        target.updatedAt = new Date().toISOString();
      }
    });

    res.json({
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId,
    });
  });

  router.post('/payments/razorpay/verify', requireAuth, async (req: AuthedRequest, res) => {
    if (!isRazorpayConfigured()) {
      res.status(503).json({ error: 'Razorpay is not configured on this server.' });
      return;
    }
    const orderId = cleanString(req.body?.orderId, 100);
    const rzpOrderId = cleanString(req.body?.razorpay_order_id, 100);
    const rzpPaymentId = cleanString(req.body?.razorpay_payment_id, 100);
    const rzpSignature = cleanString(req.body?.razorpay_signature, 200);

    if (!orderId || !rzpOrderId || !rzpPaymentId || !rzpSignature) {
      res.status(400).json({ error: 'Missing payment verification fields.' });
      return;
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest('hex');

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(rzpSignature, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(400).json({ error: 'Payment signature verification failed.' });
      return;
    }

    const result = await mutateDb((db) => {
      const order = db.orders.find(
        (o) =>
          o.id === orderId &&
          o.customerId === req.auth!.sub &&
          o.razorpayOrderId === rzpOrderId,
      );
      if (!order) return { error: 'Order mismatch.', status: 404 as const };
      order.paymentStatus = 'PAID';
      order.razorpayPaymentId = rzpPaymentId;
      order.updatedAt = new Date().toISOString();
      order.timeline.push({
        status: order.status,
        timestamp: order.updatedAt,
        note: `Online payment verified (${rzpPaymentId}).`,
        updatedBy: 'Payment Gateway',
      });
      return { order };
    });

    if ('error' in result) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }
    res.json({ order: result.order });
  });

  router.patch(
    '/orders/:id/status',
    requireAuth,
    requireRole('super_admin', 'restaurant_owner', 'delivery_partner'),
    async (req: AuthedRequest, res) => {
      const orderId = cleanString(req.params.id, 100);
      const nextStatus = cleanString(req.body?.status, 30) as OrderStatus;
      const note = cleanString(req.body?.note, 200);

      if (!ORDER_STATUSES.includes(nextStatus)) {
        res.status(400).json({ error: 'Invalid order status.' });
        return;
      }

      const result = await mutateDb((db) => {
        const actor = db.users.find((u) => u.id === req.auth!.sub);
        const order = db.orders.find((o) => o.id === orderId);
        if (!order || !actor) {
          return { error: 'Order not found.', status: 404 as const };
        }
        if (actor.role === 'restaurant_owner') {
          const owns = db.restaurants.some(
            (r) => r.id === order.restaurantId && r.ownerId === actor.id,
          );
          if (!owns) return { error: 'Forbidden.', status: 403 as const };
        } else if (actor.role === 'delivery_partner') {
          if (order.assignedDeliveryPartnerId !== actor.id) {
            return { error: 'Forbidden: not assigned to you.', status: 403 as const };
          }
          if (!['out_for_delivery', 'delivered'].includes(nextStatus)) {
            return {
              error: 'Delivery partners can only update Out for Delivery or Delivered.',
              status: 403 as const,
            };
          }
        }
        const now = new Date().toISOString();
        order.status = nextStatus;
        order.updatedAt = now;
        order.timeline.push({
          status: nextStatus,
          timestamp: now,
          note: note || `Status updated to ${nextStatus.replace(/_/g, ' ')}.`,
          updatedBy: actor.name,
        });
        return { order };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ order: result.order });
    },
  );

  router.patch(
    '/orders/:id/assign-delivery',
    requireAuth,
    requireRole('super_admin', 'restaurant_owner'),
    async (req: AuthedRequest, res) => {
      const orderId = cleanString(req.params.id, 100);
      const partnerId = cleanString(req.body?.deliveryPartnerId, 100);

      const result = await mutateDb((db) => {
        const order = db.orders.find((o) => o.id === orderId);
        if (!order) return { error: 'Order not found.', status: 404 as const };
        if (req.auth!.role === 'restaurant_owner') {
          const owns = db.restaurants.some(
            (r) => r.id === order.restaurantId && r.ownerId === req.auth!.sub,
          );
          if (!owns) return { error: 'Forbidden.', status: 403 as const };
        }
        const partner = db.users.find(
          (u) => u.id === partnerId && u.role === 'delivery_partner',
        );
        if (!partner) {
          return { error: 'Delivery partner not found.', status: 404 as const };
        }
        order.assignedDeliveryPartnerId = partner.id;
        order.assignedDeliveryPartnerName = partner.name;
        order.updatedAt = new Date().toISOString();
        order.timeline.push({
          status: order.status,
          timestamp: order.updatedAt,
          note: `Assigned to delivery partner ${partner.name} (${partner.phone}).`,
          updatedBy: 'Dispatch',
        });
        return { order };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ order: result.order });
    },
  );

  router.patch(
    '/orders/:id/payment',
    requireAuth,
    requireRole('super_admin', 'restaurant_owner', 'delivery_partner'),
    async (req: AuthedRequest, res) => {
      const orderId = cleanString(req.params.id, 100);
      const paymentStatus = req.body?.paymentStatus;
      if (!['PENDING', 'PAID', 'FAILED'].includes(paymentStatus)) {
        res.status(400).json({ error: 'Invalid payment status.' });
        return;
      }

      const result = await mutateDb((db) => {
        const actor = db.users.find((u) => u.id === req.auth!.sub);
        const order = db.orders.find((o) => o.id === orderId);
        if (!order || !actor) return { error: 'Order not found.', status: 404 as const };
        if (actor.role === 'restaurant_owner') {
          const owns = db.restaurants.some(
            (r) => r.id === order.restaurantId && r.ownerId === actor.id,
          );
          if (!owns) return { error: 'Forbidden.', status: 403 as const };
        } else if (actor.role === 'delivery_partner') {
          if (order.assignedDeliveryPartnerId !== actor.id) {
            return { error: 'Forbidden.', status: 403 as const };
          }
        }
        order.paymentStatus = paymentStatus;
        order.updatedAt = new Date().toISOString();
        order.timeline.push({
          status: order.status,
          timestamp: order.updatedAt,
          note: `Payment marked ${paymentStatus} by ${actor.name}.`,
          updatedBy: actor.name,
        });
        return { order };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ order: result.order });
    },
  );

  router.post('/orders/:id/cancel', requireAuth, async (req: AuthedRequest, res) => {
    const orderId = cleanString(req.params.id, 100);
    const reason = cleanString(req.body?.reason, 240) || 'Cancelled by user';

    const result = await mutateDb((db) => {
      const actor = db.users.find((u) => u.id === req.auth!.sub);
      const order = db.orders.find((o) => o.id === orderId);
      if (!order || !actor) return { error: 'Order not found.', status: 404 as const };

      const isAdmin = actor.role === 'super_admin';
      const isOwner =
        actor.role === 'restaurant_owner' &&
        db.restaurants.some(
          (r) => r.id === order.restaurantId && r.ownerId === actor.id,
        );
      const isCustomer = order.customerId === actor.id;

      if (!isAdmin && !isOwner && !isCustomer) {
        return { error: 'Forbidden.', status: 403 as const };
      }
      if (isCustomer && !['placed', 'confirmed'].includes(order.status)) {
        return {
          error: 'Orders in preparation or out for delivery cannot be self-cancelled. Please contact the restaurant.',
          status: 400 as const,
        };
      }
      if (order.status === 'cancelled') {
        return { error: 'Order is already cancelled.', status: 400 as const };
      }

      const now = new Date().toISOString();
      order.status = 'cancelled';
      order.cancellationReason = reason;
      order.updatedAt = now;
      order.timeline.push({
        status: 'cancelled',
        timestamp: now,
        note: `Order cancelled: ${reason}`,
        updatedBy: actor.name,
      });

      let refund: RefundRecord | null = null;
      if (order.paymentStatus === 'PAID') {
        refund = {
          id: newId('ref'),
          orderId: order.id,
          orderNumber: order.orderNumber,
          restaurantId: order.restaurantId,
          customerId: order.customerId,
          customerName: order.customerName,
          amount: order.grandTotal,
          reason: `Auto-created on cancellation: ${reason}`,
          status: 'requested',
          createdAt: now,
          updatedAt: now,
        };
        db.refunds.push(refund);
      }

      return { order, refund };
    });

    if ('error' in result) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }
    res.json({ order: result.order, refund: result.refund });
  });

  // --- REFUNDS ---
  router.get('/refunds', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const { role, sub } = req.auth!;
    let list: RefundRecord[] = [];
    if (role === 'super_admin') {
      list = db.refunds;
    } else if (role === 'restaurant_owner') {
      const owned = new Set(
        db.restaurants.filter((r) => r.ownerId === sub).map((r) => r.id),
      );
      list = db.refunds.filter((f) => owned.has(f.restaurantId));
    } else {
      list = db.refunds.filter((f) => f.customerId === sub);
    }
    res.json({ refunds: [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
  });

  router.post('/orders/:id/refund-request', requireAuth, async (req: AuthedRequest, res) => {
    const orderId = cleanString(req.params.id, 100);
    const reason = cleanString(req.body?.reason, 280);
    if (reason.length < 5) {
      res.status(400).json({ error: 'Please explain the refund reason (min 5 characters).' });
      return;
    }

    const result = await mutateDb((db) => {
      const order = db.orders.find(
        (o) => o.id === orderId && o.customerId === req.auth!.sub,
      );
      if (!order) return { error: 'Order not found.', status: 404 as const };
      if (order.paymentStatus !== 'PAID') {
        return {
          error: 'Refund requests apply only to orders marked as Paid.',
          status: 400 as const,
        };
      }
      if (db.refunds.some((r) => r.orderId === order.id && r.status !== 'rejected')) {
        return { error: 'A refund request already exists for this order.', status: 409 as const };
      }
      const now = new Date().toISOString();
      const refund: RefundRecord = {
        id: newId('ref'),
        orderId: order.id,
        orderNumber: order.orderNumber,
        restaurantId: order.restaurantId,
        customerId: order.customerId,
        customerName: order.customerName,
        amount: order.grandTotal,
        reason,
        status: 'requested',
        createdAt: now,
        updatedAt: now,
      };
      db.refunds.push(refund);
      return { refund };
    });

    if ('error' in result) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }
    res.status(201).json({ refund: result.refund });
  });

  router.patch(
    '/refunds/:id',
    requireAuth,
    requireRole('super_admin'),
    async (req: AuthedRequest, res) => {
      const refundId = cleanString(req.params.id, 100);
      const status = cleanString(req.body?.status, 30) as RefundStatus;
      const adminNote = cleanString(req.body?.adminNote, 240);
      const refundReference = cleanString(req.body?.refundReference, 80);

      if (!REFUND_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid refund status.' });
        return;
      }

      const result = await mutateDb((db) => {
        const refund = db.refunds.find((f) => f.id === refundId);
        if (!refund) return { error: 'Refund record not found.', status: 404 as const };
        refund.status = status;
        if (adminNote) refund.adminNote = adminNote;
        if (refundReference) refund.refundReference = refundReference;
        refund.updatedAt = new Date().toISOString();

        if (status === 'processed') {
          const order = db.orders.find((o) => o.id === refund.orderId);
          if (order) {
            order.paymentStatus = 'REFUNDED';
            order.updatedAt = refund.updatedAt;
          }
        }
        return { refund };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ refund: result.refund });
    },
  );

  // --- TABLE RESERVATIONS ---
  router.get('/reservations', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const { role, sub } = req.auth!;
    let list: ReservationRecord[] = [];
    if (role === 'super_admin') {
      list = db.reservations;
    } else if (role === 'restaurant_owner') {
      const owned = new Set(
        db.restaurants.filter((r) => r.ownerId === sub).map((r) => r.id),
      );
      list = db.reservations.filter((r) => owned.has(r.restaurantId));
    } else {
      list = db.reservations.filter((r) => r.customerId === sub);
    }
    res.json({
      reservations: [...list].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    });
  });

  router.post('/reservations', optionalAuth, async (req: AuthedRequest, res) => {
    const restaurantId = cleanString(req.body?.restaurantId, 100);
    const customerName = cleanString(req.body?.customerName, 80);
    const customerPhone = cleanString(req.body?.customerPhone, 24);
    const date = cleanString(req.body?.date, 20);
    const timeSlot = cleanString(req.body?.timeSlot, 30);
    const guests = Math.floor(Number(req.body?.guests));
    const seatingPreference =
      cleanString(req.body?.seatingPreference, 60) || 'AC Family Hall';
    const notes = cleanString(req.body?.notes, 240);

    if (customerName.length < 2 || customerPhone.replace(/[^\d]/g, '').length < 10) {
      res.status(400).json({ error: 'Name and valid 10-digit phone number are required.' });
      return;
    }
    if (!date || !timeSlot || !Number.isFinite(guests) || guests < 1 || guests > 80) {
      res.status(400).json({ error: 'Valid date, time slot, and guest count (1–80) are required.' });
      return;
    }

    const result = await mutateDb((db) => {
      const rest = db.restaurants.find(
        (r) => r.id === restaurantId && r.status === 'approved',
      );
      if (!rest) return { error: 'Restaurant not found.', status: 404 as const };
      db.counters.reservation += 1;
      const now = new Date().toISOString();
      const reservation: ReservationRecord = {
        id: newId('res'),
        bookingCode: `TB-${db.counters.reservation}`,
        restaurantId: rest.id,
        restaurantName: rest.name,
        restaurantPhone: rest.phone,
        customerId: req.auth?.sub ?? null,
        customerName,
        customerPhone,
        date,
        timeSlot,
        guests,
        seatingPreference,
        notes,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      db.reservations.push(reservation);
      return { reservation };
    });

    if ('error' in result) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }
    res.status(201).json({ reservation: result.reservation });
  });

  router.patch('/reservations/:id', requireAuth, async (req: AuthedRequest, res) => {
    const id = cleanString(req.params.id, 100);
    const status = cleanString(req.body?.status, 30) as ReservationStatus;
    if (!RESERVATION_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid reservation status.' });
      return;
    }

    const result = await mutateDb((db) => {
      const reservation = db.reservations.find((r) => r.id === id);
      if (!reservation) return { error: 'Reservation not found.', status: 404 as const };
      const isAdmin = req.auth!.role === 'super_admin';
      const isOwner =
        req.auth!.role === 'restaurant_owner' &&
        db.restaurants.some(
          (r) => r.id === reservation.restaurantId && r.ownerId === req.auth!.sub,
        );
      const isCustomer = reservation.customerId === req.auth!.sub;

      if (!isAdmin && !isOwner && !(isCustomer && status === 'cancelled')) {
        return { error: 'Forbidden.', status: 403 as const };
      }
      reservation.status = status;
      reservation.updatedAt = new Date().toISOString();
      return { reservation };
    });

    if ('error' in result) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }
    res.json({ reservation: result.reservation });
  });

  // --- REVIEWS ---
  router.get('/reviews', (req, res) => {
    const db = getDb();
    const restaurantId = cleanString(req.query.restaurantId, 100);
    const filtered = restaurantId
      ? db.reviews.filter((r) => r.restaurantId === restaurantId)
      : db.reviews;
    res.json({
      reviews: [...filtered].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    });
  });

  router.post('/reviews', requireAuth, async (req: AuthedRequest, res) => {
    const restaurantId = cleanString(req.body?.restaurantId, 100);
    const rating = Math.round(Number(req.body?.rating));
    const comment = cleanString(req.body?.comment, 500);

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }
    if (comment.length < 5) {
      res.status(400).json({ error: 'Please write at least a short review (5+ characters).' });
      return;
    }

    const result = await mutateDb((db) => {
      const user = db.users.find((u) => u.id === req.auth!.sub);
      const rest = db.restaurants.find((r) => r.id === restaurantId);
      if (!user || !rest) {
        return { error: 'Restaurant or user not found.', status: 404 as const };
      }
      const review: ReviewRecord = {
        id: newId('rev'),
        restaurantId: rest.id,
        customerId: user.id,
        customerName: user.name,
        rating,
        comment,
        createdAt: new Date().toISOString(),
      };
      db.reviews.push(review);
      return { review };
    });

    if ('error' in result) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }
    res.status(201).json({ review: result.review });
  });

  // --- DELIVERY PARTNERS ---
  router.get(
    '/delivery/partners',
    requireAuth,
    requireRole('super_admin', 'restaurant_owner'),
    (_req, res) => {
      const db = getDb();
      const partners = db.users
        .filter((u) => u.role === 'delivery_partner' && u.isActive)
        .map(toPublicUser);
      res.json({ partners });
    },
  );

  // --- SETTLEMENTS & COMMISSIONS ---
  router.get(
    '/settlements',
    requireAuth,
    requireRole('super_admin', 'restaurant_owner'),
    (req: AuthedRequest, res) => {
      const db = getDb();
      if (req.auth!.role === 'super_admin') {
        res.json({
          settlements: [...db.settlements].sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt),
          ),
        });
        return;
      }
      const owned = new Set(
        db.restaurants
          .filter((r) => r.ownerId === req.auth!.sub)
          .map((r) => r.id),
      );
      res.json({
        settlements: db.settlements
          .filter((s) => owned.has(s.restaurantId))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      });
    },
  );

  router.post(
    '/settlements/generate',
    requireAuth,
    requireRole('super_admin'),
    async (req: AuthedRequest, res) => {
      const restaurantId = cleanString(req.body?.restaurantId, 100);
      const result = await mutateDb((db) => {
        const rest = db.restaurants.find((r) => r.id === restaurantId);
        if (!rest) return { error: 'Restaurant not found.', status: 404 as const };

        const eligible = db.orders.filter(
          (o) =>
            o.restaurantId === rest.id &&
            o.status === 'delivered' &&
            o.paymentStatus === 'PAID' &&
            !o.settlementId,
        );
        if (eligible.length === 0) {
          return {
            error: 'No unsettled paid & delivered orders for this restaurant.',
            status: 400 as const,
          };
        }

        const gross =
          Math.round(eligible.reduce((s, o) => s + o.taxableAmount, 0) * 100) / 100;
        const commission =
          Math.round(eligible.reduce((s, o) => s + o.commissionAmount, 0) * 100) / 100;
        const net =
          Math.round(eligible.reduce((s, o) => s + o.restaurantNetPayout, 0) * 100) / 100;

        db.counters.settlement += 1;
        const settlement: SettlementRecord = {
          id: newId('set'),
          settlementCode: `STL-${db.counters.settlement}`,
          restaurantId: rest.id,
          restaurantName: rest.name,
          orderIds: eligible.map((o) => o.id),
          orderCount: eligible.length,
          grossOrderAmount: gross,
          commissionAmount: commission,
          netPayoutAmount: net,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        for (const o of eligible) {
          o.settlementId = settlement.id;
        }
        db.settlements.push(settlement);
        return { settlement };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.status(201).json({ settlement: result.settlement });
    },
  );

  router.patch(
    '/settlements/:id/mark-paid',
    requireAuth,
    requireRole('super_admin'),
    async (req: AuthedRequest, res) => {
      const id = cleanString(req.params.id, 100);
      const payoutReference = cleanString(req.body?.payoutReference, 80);
      if (payoutReference.length < 3) {
        res.status(400).json({ error: 'Enter a valid payout UTR / reference.' });
        return;
      }

      const result = await mutateDb((db) => {
        const s = db.settlements.find((x) => x.id === id);
        if (!s) return { error: 'Settlement not found.', status: 404 as const };
        s.status = 'paid';
        s.payoutReference = payoutReference;
        s.paidAt = new Date().toISOString();
        return { settlement: s };
      });

      if ('error' in result) {
        res.status(result.status ?? 400).json({ error: result.error });
        return;
      }
      res.json({ settlement: result.settlement });
    },
  );

  // --- ADMIN & OWNER OVERVIEWS ---
  router.get(
    '/admin/overview',
    requireAuth,
    requireRole('super_admin'),
    (_req, res) => {
      const db = getDb();
      const nonCancelled = db.orders.filter((o) => o.status !== 'cancelled');
      const totalGmv = Math.round(
        nonCancelled.reduce((s, o) => s + o.grandTotal, 0),
      );
      const totalGst =
        Math.round(nonCancelled.reduce((s, o) => s + o.gstAmount, 0) * 100) / 100;
      const totalCommission =
        Math.round(
          nonCancelled.reduce((s, o) => s + o.commissionAmount, 0) * 100,
        ) / 100;
      const pendingRestaurants = db.restaurants.filter(
        (r) => r.status === 'pending',
      ).length;
      const pendingRefunds = db.refunds.filter(
        (f) => f.status === 'requested' || f.status === 'approved',
      ).length;
      const pendingSettlementAmount = Math.round(
        db.settlements
          .filter((s) => s.status === 'pending')
          .reduce((s, x) => s + x.netPayoutAmount, 0),
      );

      res.json({
        kpis: {
          totalRestaurants: db.restaurants.length,
          pendingRestaurants,
          totalUsers: db.users.length,
          totalOrders: db.orders.length,
          totalGmv,
          totalGst,
          totalCommission,
          pendingRefunds,
          pendingSettlementAmount,
        },
        users: db.users.map(toPublicUser),
      });
    },
  );

  router.get(
    '/owner/overview',
    requireAuth,
    requireRole('restaurant_owner', 'super_admin'),
    (req: AuthedRequest, res) => {
      const db = getDb();
      const restaurants =
        req.auth!.role === 'super_admin'
          ? db.restaurants
          : db.restaurants.filter((r) => r.ownerId === req.auth!.sub);
      const ownedIds = new Set(restaurants.map((r) => r.id));
      const orders = db.orders.filter((o) => ownedIds.has(o.restaurantId));
      const reservations = db.reservations.filter((r) =>
        ownedIds.has(r.restaurantId),
      );
      const activeOrders = orders.filter(
        (o) => !['delivered', 'cancelled'].includes(o.status),
      ).length;
      const revenue = Math.round(
        orders
          .filter((o) => o.status !== 'cancelled')
          .reduce((s, o) => s + o.taxableAmount, 0),
      );
      const netEarned = Math.round(
        orders
          .filter((o) => o.status === 'delivered' && o.paymentStatus === 'PAID')
          .reduce((s, o) => s + o.restaurantNetPayout, 0),
      );

      res.json({
        kpis: {
          restaurantsCount: restaurants.length,
          totalOrders: orders.length,
          activeOrders,
          pendingReservations: reservations.filter((r) => r.status === 'pending')
            .length,
          revenue,
          netEarned,
        },
        restaurants: restaurants.map((r) => buildPublicRestaurant(r)),
      });
    },
  );

  // Public AI Dish Assistant endpoint with per-IP rate limiting
  const chatRateMap = new Map<string, { count: number; resetAt: number }>();
  router.post('/chat', async (req, res) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const bucket = chatRateMap.get(ip);
    if (!bucket || now > bucket.resetAt) {
      chatRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    } else if (bucket.count >= 20) {
      return res
        .status(429)
        .json({ error: 'Too many messages sent. Please wait a minute and try again.' });
    } else {
      bucket.count += 1;
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages: ChatMessageInput[] = rawMessages
      .filter((m: unknown): m is { role?: unknown; text?: unknown } => Boolean(m && typeof m === 'object'))
      .map((m: { role?: unknown; text?: unknown }) => ({
        role: m.role === 'model' ? ('model' as const) : ('user' as const),
        text: cleanString(m.text, 600),
      }))
      .filter((m: ChatMessageInput) => m.text.length > 0);

    const rawMenu = Array.isArray(req.body?.menuItems) ? req.body.menuItems : [];
    const menuItems: ChatMenuItemInput[] = rawMenu
      .slice(0, 80)
      .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item: Record<string, unknown>) => ({
        name: cleanString(item.name, 80),
        category: cleanString(item.category, 40),
        price: typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0 ? Math.round(item.price) : 0,
        description: cleanString(item.description, 220),
        isAvailable: item.isAvailable !== false,
      }))
      .filter((item: ChatMenuItemInput) => item.name.length > 0);

    const wantsStream =
      req.query.stream === '1' ||
      String(req.headers.accept || '').includes('text/event-stream');

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      const result = await askBatohiAssistantStream(messages, menuItems, (chunk) => {
        res.write(`data: ${JSON.stringify({ delta: chunk })}\n\n`);
      });

      if (!result.ok) {
        res.write(`data: ${JSON.stringify({ error: result.error })}\n\n`);
      } else {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      }
      return res.end();
    }

    const result = await askBatohiAssistant(messages, menuItems);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json({ reply: result.reply });
  });

  return router;
}
