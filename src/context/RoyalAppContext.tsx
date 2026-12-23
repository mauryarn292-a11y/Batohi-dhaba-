import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BATOHI_VERIFIED_INFO,
  DEFAULT_RESTAURANT_SETTINGS,
  DEMO_CATEGORIES,
  DEMO_COUPONS,
  DEMO_PRODUCTS,
  REAL_DHABA_GALLERY,
  ROYAL_IMAGES,
} from '../data/royalSeed';
import {
  POLICY_PAGES_DEFAULT,
  POLICY_SLUGS,
  type PolicySlug,
} from '../data/policyDefaults';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  ALL_ADMIN_PERMISSIONS,
  type AdminPermission,
  type AppNotification,
  type AppRoute,
  type CartEntry,
  type CmsBanner,
  type ContentBlock,
  type ContentBlockKey,
  type ContentVersionDoc,
  type Coupon,
  type CustomerOrder,
  type DeletionRequest,
  type DeletionRequestStatus,
  type GuestReview,
  type MenuCategory,
  type MenuProduct,
  type NotificationCategory,
  type OrderStatus,
  type PolicyPageDoc,
  type ReservationStatus,
  type RestaurantSettings,
  type SavedAddress,
  type SiteConfigDoc,
  type SiteMediaItem,
  type StaffMember,
  type SupportRequestCategory,
  type SupportRequestStatus,
  type TableReservation,
  type TransactionMethod,
  type TransactionStatus,
  type TransactionType,
  type UserProfile,
  type UserRole,
} from '../types/royal';

const CART_STORAGE_KEY = 'royal_table_cart_v1';
const READ_BROADCASTS_KEY = 'batohi_read_broadcasts_v1';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface PlaceOrderPayload {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  address: string;
  city: string;
  postalCode: string;
  instructions?: string;
}

interface RoyalAppContextValue {
  // Navigation
  route: AppRoute;
  routeParam: string | null;
  navigate: (route: AppRoute, param?: string | null) => void;

  // Auth
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  activeStaffMember: StaffMember | null;
  hasAdminAccess: boolean;
  adminPermissions: AdminPermission[];
  hasPermission: (perm: AdminPermission) => boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string, phone?: string, privacyConsent?: boolean) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  verifyIdentityForDeletion: (password?: string) => Promise<'password' | 'google'>;
  logout: () => Promise<void>;
  updateUserProfile: (displayName: string, phone: string) => Promise<void>;
  savePrivacySettings: (prefs: { marketingOptIn: boolean; analyticsOptIn: boolean }) => Promise<void>;

  // Catalog & Settings
  catalogLoading: boolean;
  isUsingDemoData: boolean;
  settings: RestaurantSettings;
  categories: MenuCategory[];
  products: MenuProduct[];
  coupons: Coupon[];
  reviews: GuestReview[];
  banners: CmsBanner[];
  contentBlocks: Record<ContentBlockKey, ContentBlock | undefined>;
  publishedSiteConfig: SiteConfigDoc;
  draftSiteConfig: SiteConfigDoc;
  effectiveSiteConfig: SiteConfigDoc;
  hasDraftChanges: boolean;
  cmsPreviewMode: boolean;
  setCmsPreviewMode: (enabled: boolean) => void;
  mediaLibrary: SiteMediaItem[];
  contentVersions: ContentVersionDoc[];
  notifications: AppNotification[];
  unreadNotificationCount: number;
  refreshPublicCatalog: () => Promise<void>;

  // Cart & Coupon
  cart: Record<string, CartEntry>;
  cartItems: CartEntry[];
  cartCount: number;
  subtotal: number;
  deliveryCharge: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  appliedCoupon: Coupon | null;
  addToCart: (product: MenuProduct, quantity?: number) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  applyCouponCode: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;

  // Wishlist & Addresses
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  addresses: SavedAddress[];
  saveAddress: (addr: Omit<SavedAddress, 'id' | 'createdAt'>) => Promise<void>;
  deleteAddress: (addressId: string) => Promise<void>;

  // Orders, Reservations, Deletions, Support, Policies & Reviews
  policyPages: Record<PolicySlug, PolicyPageDoc>;
  myOrders: CustomerOrder[];
  myDeletionRequests: DeletionRequest[];
  myReservations: TableReservation[];
  placeCodOrder: (payload: PlaceOrderPayload) => Promise<CustomerOrder>;
  cancelMyOrder: (orderId: string) => Promise<void>;
  submitDeletionRequest: (reason: string, verifiedMethod: 'password' | 'google') => Promise<void>;
  submitSupportRequest: (payload: {
    name: string;
    phone: string;
    email?: string;
    category: SupportRequestCategory;
    orderNumber?: string;
    message: string;
    consentAccepted: boolean;
  }) => Promise<void>;
  submitReservation: (payload: {
    guestName: string;
    guestPhone: string;
    guests: string;
    seating: string;
    dayLabel: string;
    timeSlot: string;
  }) => Promise<void>;
  cancelMyReservation: (resId: string) => Promise<void>;
  exportMyDataJson: () => Record<string, unknown>;
  submitReview: (rating: number, comment: string, productId?: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Admin Operations
  adminSeedDemoCatalog: () => Promise<void>;
  adminSaveProduct: (product: Omit<MenuProduct, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  adminDeleteProduct: (productId: string) => Promise<void>;
  adminSaveCategory: (cat: Omit<MenuCategory, 'id'>, existingId?: string) => Promise<void>;
  adminDeleteCategory: (categoryId: string) => Promise<void>;
  adminUpdateOrderStatus: (order: CustomerOrder, status: OrderStatus, paymentStatus?: 'Unpaid' | 'Paid' | 'Refunded') => Promise<void>;
  adminSaveCoupon: (coupon: Omit<Coupon, 'id' | 'createdAt'>, existingId?: string) => Promise<void>;
  adminDeleteCoupon: (couponId: string) => Promise<void>;
  adminSaveSettings: (next: RestaurantSettings) => Promise<void>;
  adminUpdateUser: (
    targetUid: string,
    patch: {
      displayName?: string;
      phone?: string;
      role?: UserRole;
      isVerified?: boolean;
      isBlocked?: boolean;
      blockedReason?: string;
      adminNotes?: string;
    },
  ) => Promise<void>;
  adminSaveBanner: (
    banner: Omit<CmsBanner, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  adminDeleteBanner: (bannerId: string) => Promise<void>;
  adminSaveContentBlock: (block: Omit<ContentBlock, 'id' | 'updatedAt'>) => Promise<void>;
  adminSaveTransaction: (
    tx: {
      orderId?: string;
      orderNumber: string;
      userId?: string;
      customerName: string;
      type: TransactionType;
      method: TransactionMethod;
      status: TransactionStatus;
      grossAmount: number;
      taxAmount: number;
      commissionPercent: number;
      referenceId?: string;
      reason?: string;
    },
    existingId?: string,
  ) => Promise<void>;
  adminUpdateTransactionStatus: (
    txId: string,
    status: TransactionStatus,
    extra?: { type?: TransactionType; reason?: string; referenceId?: string },
  ) => Promise<void>;
  adminDeleteTransaction: (txId: string) => Promise<void>;
  adminSendNotification: (payload: {
    audience: 'ALL' | 'VERIFIED' | 'USER';
    targetUserId?: string;
    title: string;
    message: string;
    category: NotificationCategory;
    targetRoute?: string;
  }) => Promise<void>;
  adminDeleteNotification: (notificationId: string) => Promise<void>;
  adminSaveStaffMember: (
    member: Omit<StaffMember, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  adminDeleteStaffMember: (staffId: string) => Promise<void>;
  adminLogAudit: (action: string, targetType: string, targetId: string, summary: string) => Promise<void>;
  adminSavePolicyPage: (docData: { slug: PolicySlug; title: string; summary: string; content: string; lastUpdated: string }) => Promise<void>;
  adminUpdateDeletionRequest: (reqId: string, status: DeletionRequestStatus, adminNote?: string, targetUid?: string) => Promise<void>;
  adminCompleteAccountDeletion: (req: DeletionRequest, adminNote?: string) => Promise<void>;
  adminUpdateSupportRequest: (reqId: string, status: SupportRequestStatus, adminNote?: string) => Promise<void>;
  adminUpdateReservationStatus: (resId: string, status: ReservationStatus) => Promise<void>;
  adminSaveDraftSiteConfig: (config: SiteConfigDoc) => Promise<void>;
  adminPublishSiteConfig: (config: SiteConfigDoc, label?: string) => Promise<void>;
  adminCancelDraftChanges: () => Promise<void>;
  adminRestoreContentVersion: (version: ContentVersionDoc, publishImmediately?: boolean) => Promise<void>;
  adminSaveMediaItem: (item: Omit<SiteMediaItem, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  adminDeleteMediaItem: (mediaId: string) => Promise<void>;
  adminReorderMediaItems: (orderedIds: string[]) => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  notify: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: number) => void;
}

const RoyalAppContext = createContext<RoyalAppContextValue | null>(null);

function sanitizeId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || `item-${Date.now()}`;
}

export const DEFAULT_SITE_CONFIG: SiteConfigDoc = {
  heroEyebrow: 'Batohi Dhaba · Sawaiya Hasan',
  heroHeading: '',
  heroDescription: '',
  heroBgImageUrl: '',
  heroPrimaryCtaLabel: 'Add to Cart',
  heroPrimaryCtaRoute: 'menu',
  heroSecondaryCtaLabel: 'Dish Details',
  heroSecondaryCtaRoute: 'menu',
  bannerEyebrow: 'Sawaiya Hasan · NH-30 Landmark',
  bannerHeading: 'Open 24 Hours. Every Day.',
  bannerBody:
    'Clean AC dining hall, free car & bus parking, spotless washrooms, and fresh pure vegetarian food round the clock.',
  bannerImageUrl: ROYAL_IMAGES.realExteriorNight,
  bannerCtaLabel: 'Open on Google Maps',
  bannerCtaHref: BATOHI_VERIFIED_INFO.googleMapsUrl,
  announcementText: '100% Pure Veg · Open 24 Hours on NH-30 · Flat 10% off above ₹299 with code BATOHI10',
  announcementActive: false,
  marqueeItems: [
    '100% Pure Vegetarian',
    'Open 24 Hours · NH-30',
    'Butter Masala Dosa ₹180',
    'Ghee Roast Dosa ₹210',
    'Paneer Tikka ₹280',
    'Batohi Special Dosa ₹250',
    'Pav Bhaji (Amul Butter) ₹140',
    'Hot Chai ₹25 · Samosa ₹20',
    'Sweet Lassi ₹80',
    'AC Family Dining Hall',
  ],
  aboutHeading: 'One Kitchen. Pure Craft.',
  aboutBody:
    'Batohi Dhaba at Sawaiya Hasan serves 100% pure vegetarian North Indian classics, crispy dosas, snacks, Chinese favorites, and warm highway hospitality 24 hours a day.',
  customSections: [],
};

function sanitizeSiteConfigPayload(cfg: SiteConfigDoc) {
  return {
    heroEyebrow: (cfg.heroEyebrow || '').trim().slice(0, 120),
    heroHeading: (cfg.heroHeading || '').trim().slice(0, 140),
    heroDescription: (cfg.heroDescription || '').trim().slice(0, 500),
    heroBgImageUrl: (cfg.heroBgImageUrl || '').trim().slice(0, 500),
    heroPrimaryCtaLabel: (cfg.heroPrimaryCtaLabel || 'Add to Cart').trim().slice(0, 40),
    heroPrimaryCtaRoute: (cfg.heroPrimaryCtaRoute || 'menu') as AppRoute,
    heroSecondaryCtaLabel: (cfg.heroSecondaryCtaLabel || '').trim().slice(0, 40),
    heroSecondaryCtaRoute: (cfg.heroSecondaryCtaRoute || 'menu') as AppRoute,
    bannerEyebrow: (cfg.bannerEyebrow || '').trim().slice(0, 100),
    bannerHeading: (cfg.bannerHeading || '').trim().slice(0, 140),
    bannerBody: (cfg.bannerBody || '').trim().slice(0, 600),
    bannerImageUrl: (cfg.bannerImageUrl || '').trim().slice(0, 500),
    bannerCtaLabel: (cfg.bannerCtaLabel || '').trim().slice(0, 40),
    bannerCtaHref: (cfg.bannerCtaHref || '').trim().slice(0, 500),
    announcementText: (cfg.announcementText || '').trim().slice(0, 240),
    announcementActive: Boolean(cfg.announcementActive),
    marqueeItems: (cfg.marqueeItems || [])
      .map((s) => String(s || '').trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 20),
    aboutHeading: (cfg.aboutHeading || '').trim().slice(0, 140),
    aboutBody: (cfg.aboutBody || '').trim().slice(0, 2000),
    customSections: (cfg.customSections || []).slice(0, 12).map((sec, idx) => ({
      id: (sec.id || `sec-${idx + 1}`).slice(0, 64),
      heading: (sec.heading || '').trim().slice(0, 120),
      eyebrow: (sec.eyebrow || '').trim().slice(0, 80),
      body: (sec.body || '').trim().slice(0, 800),
      imageUrl: (sec.imageUrl || '').trim().slice(0, 500),
      ctaLabel: (sec.ctaLabel || '').trim().slice(0, 40),
      ctaRoute: (sec.ctaRoute || 'menu') as AppRoute,
      ctaHref: (sec.ctaHref || '').trim().slice(0, 500),
      style: (sec.style === 'crimson' || sec.style === 'cream' ? sec.style : 'dark') as 'crimson' | 'dark' | 'cream',
      isActive: Boolean(sec.isActive),
    })),
  };
}

function comparableSiteConfig(cfg: SiteConfigDoc): string {
  return JSON.stringify(sanitizeSiteConfigPayload(cfg));
}

export function RoyalAppProvider({ children }: { children: ReactNode }) {
  // Hash-based routing keeps URLs bookmarkable inside SPA / iframe environments
  const parseHash = (): { route: AppRoute; param: string | null } => {
    const clean = window.location.hash.replace(/^#\/?/, '').trim();
    if (!clean) return { route: 'home', param: null };
    const [rawRoute, ...rest] = clean.split('/');
    const param = rest.length > 0 ? decodeURIComponent(rest.join('/')) : null;
    const valid: AppRoute[] = [
      'home', 'menu', 'categories', 'food-detail', 'cart', 'checkout',
      'login', 'register', 'profile', 'orders', 'track-order', 'wishlist',
      'offers', 'about', 'contact', 'faq', 'privacy', 'terms',
      'refund-policy', 'cancellation-policy', 'shipping-policy', 'return-policy',
      'payment-policy', 'cookie-policy', 'allergy-disclaimer', 'account-deletion-policy',
      'data-protection-policy', 'grievance-policy', 'admin',
    ];
    if (valid.includes(rawRoute as AppRoute)) {
      return { route: rawRoute as AppRoute, param };
    }
    return { route: 'home', param: null };
  };

  const initial = parseHash();
  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [routeParam, setRouteParam] = useState<string | null>(initial.param);

  const navigate = useCallback((nextRoute: AppRoute, param: string | null = null) => {
    const hash = param ? `#${nextRoute}/${encodeURIComponent(param)}` : `#${nextRoute}`;
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setRoute(nextRoute);
    setRouteParam(param);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHash = () => {
      const parsed = parseHash();
      setRoute(parsed.route);
      setRouteParam(parsed.param);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);
  const notify = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Auth state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [activeStaffMember, setActiveStaffMember] = useState<StaffMember | null>(null);

  const isSuperAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return (user.email || '').toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
  }, [user]);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return isSuperAdmin || hasAdminDoc;
  }, [user, isSuperAdmin, hasAdminDoc]);

  const hasAdminAccess = useMemo(() => {
    return isAdmin || Boolean(activeStaffMember && activeStaffMember.isActive);
  }, [isAdmin, activeStaffMember]);

  const adminPermissions = useMemo<AdminPermission[]>(() => {
    if (isAdmin) return ALL_ADMIN_PERMISSIONS.map((p) => p.id);
    if (activeStaffMember && activeStaffMember.isActive) return activeStaffMember.permissions;
    return [];
  }, [isAdmin, activeStaffMember]);

  const hasPermission = useCallback(
    (perm: AdminPermission) => isAdmin || adminPermissions.includes(perm),
    [isAdmin, adminPermissions],
  );

  // Catalog state (falls back cleanly to explicitly-flagged DEMO preview until seeded in Firestore)
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_RESTAURANT_SETTINGS);
  const [dbCategories, setDbCategories] = useState<MenuCategory[]>([]);
  const [dbProducts, setDbProducts] = useState<MenuProduct[]>([]);
  const [dbCoupons, setDbCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<GuestReview[]>([]);
  const [banners, setBanners] = useState<CmsBanner[]>([]);
  const [contentBlocks, setContentBlocks] = useState<Record<ContentBlockKey, ContentBlock | undefined>>({
    announcement_bar: undefined,
    home_promo_strip: undefined,
    about_story: undefined,
    offers_headline: undefined,
    footer_notice: undefined,
  });
  const [personalNotifs, setPersonalNotifs] = useState<AppNotification[]>([]);
  const [allBroadcastNotifs, setAllBroadcastNotifs] = useState<AppNotification[]>([]);
  const [verifiedBroadcastNotifs, setVerifiedBroadcastNotifs] = useState<AppNotification[]>([]);
  const [readBroadcastIds, setReadBroadcastIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(READ_BROADCASTS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // User-scoped state
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [myOrders, setMyOrders] = useState<CustomerOrder[]>([]);
  const [myDeletionRequests, setMyDeletionRequests] = useState<DeletionRequest[]>([]);
  const [myReservations, setMyReservations] = useState<TableReservation[]>([]);
  const [dbPolicyPages, setDbPolicyPages] = useState<Partial<Record<PolicySlug, PolicyPageDoc>>>({});
  const [publishedSiteConfig, setPublishedSiteConfig] = useState<SiteConfigDoc>(DEFAULT_SITE_CONFIG);
  const [draftSiteConfig, setDraftSiteConfig] = useState<SiteConfigDoc>(DEFAULT_SITE_CONFIG);
  const [cmsPreviewMode, setCmsPreviewMode] = useState(false);
  const [dbMediaLibrary, setDbMediaLibrary] = useState<SiteMediaItem[]>([]);
  const [contentVersions, setContentVersions] = useState<ContentVersionDoc[]>([]);

  const hasDraftChanges = useMemo(
    () => comparableSiteConfig(draftSiteConfig) !== comparableSiteConfig(publishedSiteConfig),
    [draftSiteConfig, publishedSiteConfig],
  );

  const effectiveSiteConfig = useMemo<SiteConfigDoc>(
    () => (isAdmin && cmsPreviewMode ? draftSiteConfig : publishedSiteConfig),
    [isAdmin, cmsPreviewMode, draftSiteConfig, publishedSiteConfig],
  );

  const mediaLibrary = useMemo<SiteMediaItem[]>(() => {
    if (dbMediaLibrary.length > 0) return dbMediaLibrary;
    return REAL_DHABA_GALLERY.map((photo, idx) => ({
      id: photo.id || `default-gallery-${idx + 1}`,
      type: 'photo' as const,
      title: photo.tag,
      caption: photo.caption,
      tag: photo.tag,
      url: photo.imageUrl,
      sortOrder: idx + 1,
      isActive: true,
    }));
  }, [dbMediaLibrary]);

  const policyPages = useMemo<Record<PolicySlug, PolicyPageDoc>>(() => {
    const merged = {} as Record<PolicySlug, PolicyPageDoc>;
    for (const slug of POLICY_SLUGS) {
      const def = POLICY_PAGES_DEFAULT[slug];
      const live = dbPolicyPages[slug];
      merged[slug] = live
        ? { ...def, ...live, slug }
        : { slug: def.slug, title: def.title, summary: def.summary, content: def.content, lastUpdated: def.lastUpdated };
    }
    return merged;
  }, [dbPolicyPages]);

  const isUsingDemoData = dbProducts.length === 0;
  const categories = dbCategories.length > 0 ? dbCategories : DEMO_CATEGORIES;
  const products = dbProducts.length > 0 ? dbProducts : DEMO_PRODUCTS;
  const coupons = dbCoupons.length > 0 ? dbCoupons : DEMO_COUPONS;

  const notifications = useMemo<AppNotification[]>(() => {
    const toMs = (val: unknown): number => {
      if (!val) return 0;
      if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      if (val instanceof Date) return val.getTime();
      if (typeof val === 'string') {
        const parsed = Date.parse(val);
        return Number.isNaN(parsed) ? 0 : parsed;
      }
      return 0;
    };
    const mergedMap = new Map<string, AppNotification>();
    for (const n of personalNotifs) mergedMap.set(n.id, n);
    for (const n of allBroadcastNotifs) {
      mergedMap.set(n.id, { ...n, isRead: n.isRead || readBroadcastIds.includes(n.id) });
    }
    if (profile?.isVerified) {
      for (const n of verifiedBroadcastNotifs) {
        mergedMap.set(n.id, { ...n, isRead: n.isRead || readBroadcastIds.includes(n.id) });
      }
    }
    return Array.from(mergedMap.values()).sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
  }, [personalNotifs, allBroadcastNotifs, verifiedBroadcastNotifs, readBroadcastIds, profile?.isVerified]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  // Startup connection validation
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  // Load public catalog once (one-time bounded reads for quota efficiency)
  const refreshPublicCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [settingsSnap, catSnap, prodSnap, couponSnap, revSnap, bannerSnap, blockSnap, policySnap, sitePubSnap, mediaSnap] = await Promise.allSettled([
        getDoc(doc(db, 'settings', 'restaurant')),
        getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(50))),
        getDocs(query(collection(db, 'products'), limit(150))),
        getDocs(query(collection(db, 'coupons'), where('isActive', '==', true), limit(30))),
        getDocs(query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(40))),
        getDocs(query(collection(db, 'banners'), where('isActive', '==', true), limit(20))),
        getDocs(query(collection(db, 'contentBlocks'), where('isActive', '==', true), limit(20))),
        getDocs(query(collection(db, 'policyPages'), limit(20))),
        getDoc(doc(db, 'siteConfig', 'published')),
        getDocs(query(collection(db, 'mediaLibrary'), where('isActive', '==', true), limit(80))),
      ]);

      if (settingsSnap.status === 'fulfilled' && settingsSnap.value.exists()) {
        setSettings({
          ...DEFAULT_RESTAURANT_SETTINGS,
          ...(settingsSnap.value.data() as RestaurantSettings),
        });
      }
      if (catSnap.status === 'fulfilled') {
        setDbCategories(
          catSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MenuCategory, 'id'>) })),
        );
      }
      if (prodSnap.status === 'fulfilled') {
        setDbProducts(
          prodSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MenuProduct, 'id'>) })),
        );
      }
      if (couponSnap.status === 'fulfilled') {
        setDbCoupons(
          couponSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) })),
        );
      }
      if (revSnap.status === 'fulfilled') {
        setReviews(
          revSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GuestReview, 'id'>) })),
        );
      }
      if (bannerSnap.status === 'fulfilled') {
        const list = bannerSnap.value.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsBanner, 'id'>) }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setBanners(list);
      }
      if (blockSnap.status === 'fulfilled') {
        const map: Record<ContentBlockKey, ContentBlock | undefined> = {
          announcement_bar: undefined,
          home_promo_strip: undefined,
          about_story: undefined,
          offers_headline: undefined,
          footer_notice: undefined,
        };
        for (const d of blockSnap.value.docs) {
          const item = { id: d.id, ...(d.data() as Omit<ContentBlock, 'id'>) };
          map[item.key] = item;
        }
        setContentBlocks(map);
      }
      if (policySnap.status === 'fulfilled') {
        const pMap: Partial<Record<PolicySlug, PolicyPageDoc>> = {};
        for (const d of policySnap.value.docs) {
          if (POLICY_SLUGS.includes(d.id as PolicySlug)) {
            pMap[d.id as PolicySlug] = d.data() as PolicyPageDoc;
          }
        }
        setDbPolicyPages(pMap);
      }
      if (sitePubSnap.status === 'fulfilled' && sitePubSnap.value.exists()) {
        const pub = { ...DEFAULT_SITE_CONFIG, ...(sitePubSnap.value.data() as Partial<SiteConfigDoc>) };
        setPublishedSiteConfig(pub);
        setDraftSiteConfig((prev) =>
          comparableSiteConfig(prev) === comparableSiteConfig(DEFAULT_SITE_CONFIG) ? pub : prev,
        );
      }
      if (mediaSnap.status === 'fulfilled') {
        const items = mediaSnap.value.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SiteMediaItem, 'id'>) }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setDbMediaLibrary(items);
      }
    } catch (error) {
      console.error('Failed loading public catalog:', error);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  // Auth listener & profile hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setHasAdminDoc(false);
        setActiveStaffMember(null);
        setWishlistIds([]);
        setAddresses([]);
        setMyOrders([]);
        setMyDeletionRequests([]);
        setMyReservations([]);
        setPersonalNotifs([]);
        setAllBroadcastNotifs([]);
        setVerifiedBroadcastNotifs([]);
        setAuthReady(true);
        return;
      }

      try {
        // Check optional admin doc (never leaks others' roles)
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid)).catch(() => null);
        setHasAdminDoc(Boolean(adminDoc && adminDoc.exists()));

        // Check if verified email has a delegated staff role
        if (nextUser.emailVerified && nextUser.email) {
          const staffSnap = await getDocs(
            query(
              collection(db, 'staffRoles'),
              where('email', '==', nextUser.email.toLowerCase()),
              limit(1),
            ),
          ).catch(() => null);
          if (staffSnap && !staffSnap.empty) {
            const d = staffSnap.docs[0];
            setActiveStaffMember({ id: d.id, ...(d.data() as Omit<StaffMember, 'id'>) });
          } else {
            setActiveStaffMember(null);
          }
        } else {
          setActiveStaffMember(null);
        }

        const userRef = doc(db, 'users', nextUser.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setProfile(userSnap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: nextUser.uid,
            displayName: nextUser.displayName || nextUser.email?.split('@')[0] || 'Royal Guest',
            email: nextUser.email || '',
            phone: nextUser.phoneNumber || '',
            role: 'customer',
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(newProfile);
        }
      } catch (err) {
        console.error('Profile sync issue:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Scoped real-time listeners when authenticated (orders & notifications)
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;

    const toMillis = (val: unknown): number => {
      if (!val) return 0;
      if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      if (val instanceof Date) return val.getTime();
      if (typeof val === 'string') {
        const parsed = Date.parse(val);
        return Number.isNaN(parsed) ? 0 : parsed;
      }
      return 0;
    };

    const ordersQuery = query(
      collection(db, 'orders'),
      where('userId', '==', uid),
      limit(40),
    );
    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerOrder, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setMyOrders(list);
      },
      (err) => {
        console.warn('Order listener issue:', err.message);
      },
    );

    const wishQuery = query(collection(db, 'users', uid, 'wishlist'), limit(100));
    const unsubWish = onSnapshot(
      wishQuery,
      (snap) => {
        setWishlistIds(snap.docs.map((d) => d.id));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/wishlist`);
      },
    );

    const addrQuery = query(collection(db, 'users', uid, 'addresses'), limit(20));
    const unsubAddr = onSnapshot(
      addrQuery,
      (snap) => {
        setAddresses(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedAddress, 'id'>) })),
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/addresses`);
      },
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(25),
    );
    const unsubNotif = onSnapshot(
      notifQuery,
      (snap) => {
        setPersonalNotifs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) })),
        );
      },
      () => undefined,
    );

    const allBroadcastQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', 'ALL'),
      limit(20),
    );
    const unsubAllNotif = onSnapshot(
      allBroadcastQuery,
      (snap) => {
        setAllBroadcastNotifs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) })),
        );
      },
      () => undefined,
    );

    const verifiedBroadcastQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', 'VERIFIED'),
      limit(20),
    );
    const unsubVerifiedNotif = onSnapshot(
      verifiedBroadcastQuery,
      (snap) => {
        setVerifiedBroadcastNotifs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) })),
        );
      },
      () => undefined,
    );

    const delReqQuery = query(
      collection(db, 'deletionRequests'),
      where('userId', '==', uid),
      limit(10),
    );
    const unsubDelReq = onSnapshot(
      delReqQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<DeletionRequest, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setMyDeletionRequests(list);
      },
      () => undefined,
    );

    const resQuery = query(
      collection(db, 'reservations'),
      where('userId', '==', uid),
      limit(25),
    );
    const unsubRes = onSnapshot(
      resQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<TableReservation, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setMyReservations(list);
      },
      () => undefined,
    );

    return () => {
      unsubOrders();
      unsubWish();
      unsubAddr();
      unsubNotif();
      unsubAllNotif();
      unsubVerifiedNotif();
      unsubDelReq();
      unsubRes();
    };
  }, [authReady, uid]);

  // Cart persistence in localStorage
  const [cart, setCart] = useState<Record<string, CartEntry>>(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, CartEntry>) : {};
    } catch {
      return {};
    }
  });
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const cartItems = useMemo(() => Object.values(cart), [cart]);
  const cartCount = useMemo(
    () => cartItems.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartItems],
  );
  const subtotal = useMemo(() => {
    return cartItems.reduce((sum, entry) => {
      const unit = entry.product.discountPrice ?? entry.product.price;
      return sum + unit * entry.quantity;
    }, 0);
  }, [cartItems]);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal < appliedCoupon.minOrderAmount) return 0;
    const raw = (subtotal * appliedCoupon.discountPercent) / 100;
    const capped = appliedCoupon.maxDiscount ? Math.min(raw, appliedCoupon.maxDiscount) : raw;
    return Math.min(subtotal, Math.round(capped * 100) / 100);
  }, [appliedCoupon, subtotal]);

  const deliveryCharge = useMemo(() => {
    if (subtotal === 0) return 0;
    if (settings.freeDeliveryAbove > 0 && subtotal >= settings.freeDeliveryAbove) return 0;
    return settings.deliveryCharge;
  }, [subtotal, settings.deliveryCharge, settings.freeDeliveryAbove]);

  const taxAmount = useMemo(() => {
    const taxable = Math.max(0, subtotal - discountAmount);
    return Math.round(((taxable * settings.taxPercent) / 100) * 100) / 100;
  }, [subtotal, discountAmount, settings.taxPercent]);

  const grandTotal = useMemo(() => {
    if (subtotal === 0) return 0;
    return Math.max(0, Math.round((subtotal - discountAmount + deliveryCharge + taxAmount) * 100) / 100);
  }, [subtotal, discountAmount, deliveryCharge, taxAmount]);

  const addToCart = useCallback(
    (product: MenuProduct, quantity = 1) => {
      if (!product.isAvailable) {
        notify(`${product.name} is currently unavailable.`, 'error');
        return;
      }
      if (!product.price || product.price <= 0) {
        notify(`Please confirm today's counter price for ${product.name} on WhatsApp (+91 99364 50077).`, 'info');
        return;
      }
      setCart((prev) => {
        const existing = prev[product.id];
        const nextQty = Math.min(20, (existing?.quantity ?? 0) + quantity);
        return { ...prev, [product.id]: { product, quantity: nextQty } };
      });
      notify(`Added ${product.name} to your cart.`, 'success');
    },
    [notify],
  );

  const updateCartQty = useCallback((productId: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      if (!prev[productId]) return prev;
      return {
        ...prev,
        [productId]: { ...prev[productId], quantity: Math.min(20, quantity) },
      };
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart({});
    setAppliedCoupon(null);
  }, []);

  const applyCouponCode = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return { ok: false, message: 'Please enter a coupon code.' };
      const found = coupons.find((c) => c.isActive && c.code.toUpperCase() === code);
      if (!found) return { ok: false, message: 'Coupon code is invalid or inactive.' };
      if (found.startsAt && new Date(found.startsAt) > new Date()) {
        return { ok: false, message: `This coupon becomes active on ${found.startsAt}.` };
      }
      if (found.expiresAt && new Date(found.expiresAt) < new Date()) {
        return { ok: false, message: 'This coupon has expired.' };
      }
      if (subtotal < found.minOrderAmount) {
        return {
          ok: false,
          message: `Minimum order of ₹${found.minOrderAmount} required for ${found.code}.`,
        };
      }
      setAppliedCoupon(found);
      notify(`Coupon ${found.code} applied.`, 'success');
      return { ok: true, message: `${found.code} applied successfully!` };
    },
    [coupons, subtotal, notify],
  );

  const removeCoupon = useCallback(() => setAppliedCoupon(null), []);

  // Auth methods
  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    notify('Signed in with Google.', 'success');
  }, [notify]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      notify('Welcome back to BATOHI DHABA.', 'success');
    },
    [notify],
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string, phone = '', privacyConsent = true) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        displayName: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role: 'customer',
        marketingOptIn: false,
        analyticsOptIn: false,
        deletionStatus: 'None',
        ...(privacyConsent ? { privacyConsentAt: serverTimestamp() } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await sendEmailVerification(cred.user).catch(() => undefined);
      notify('Account created! Check your email to verify.', 'success');
    },
    [notify],
  );

  const sendPasswordReset = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      notify('Password reset link sent to your email.', 'success');
    },
    [notify],
  );

  const changeUserPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user || !user.email) throw new Error('Not signed in.');
      if (newPassword.length < 6) throw new Error('New password must be at least 6 characters.');
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPassword);
      notify('Password updated securely.', 'success');
    },
    [user, notify],
  );

  const verifyIdentityForDeletion = useCallback(
    async (password?: string): Promise<'password' | 'google'> => {
      if (!user) throw new Error('Please sign in first.');
      const usesPassword = user.providerData.some((p) => p.providerId === 'password');
      if (usesPassword && password && user.email) {
        const cred = EmailAuthProvider.credential(user.email, password);
        await reauthenticateWithCredential(user, cred);
        return 'password';
      }
      await reauthenticateWithPopup(user, googleProvider);
      return 'google';
    },
    [user],
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    notify('Signed out safely. Your account remains active.', 'info');
    navigate('home');
  }, [notify, navigate]);

  const updateUserProfile = useCallback(
    async (displayName: string, phone: string) => {
      if (!user) throw new Error('Not signed in.');
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: displayName.trim().slice(0, 80),
          phone: phone.trim().slice(0, 24),
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev ? { ...prev, displayName: displayName.trim(), phone: phone.trim() } : prev,
        );
        notify('Profile updated.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, notify],
  );

  const savePrivacySettings = useCallback(
    async (prefs: { marketingOptIn: boolean; analyticsOptIn: boolean }) => {
      if (!user) throw new Error('Not signed in.');
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, path), {
          marketingOptIn: Boolean(prefs.marketingOptIn),
          analyticsOptIn: Boolean(prefs.analyticsOptIn),
          privacyConsentAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? { ...prev, marketingOptIn: prefs.marketingOptIn, analyticsOptIn: prefs.analyticsOptIn }
            : prev,
        );
        notify('Privacy preferences saved.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, notify],
  );

  // Wishlist & Addresses
  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        notify('Please sign in to save dishes to your wishlist.', 'info');
        navigate('login');
        return;
      }
      const ref = doc(db, 'users', user.uid, 'wishlist', productId);
      const exists = wishlistIds.includes(productId);
      try {
        if (exists) {
          await deleteDoc(ref);
          notify('Removed from wishlist.', 'info');
        } else {
          await setDoc(ref, { productId, addedAt: serverTimestamp() });
          notify('Saved to your wishlist.', 'success');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/wishlist/${productId}`);
      }
    },
    [user, wishlistIds, notify, navigate],
  );

  const saveAddress = useCallback(
    async (addr: Omit<SavedAddress, 'id' | 'createdAt'>) => {
      if (!user) throw new Error('Sign in required.');
      const colPath = `users/${user.uid}/addresses`;
      try {
        await addDoc(collection(db, colPath), {
          ...addr,
          createdAt: serverTimestamp(),
        });
        notify('Delivery address saved.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, colPath);
      }
    },
    [user, notify],
  );

  const deleteAddress = useCallback(
    async (addressId: string) => {
      if (!user) return;
      const path = `users/${user.uid}/addresses/${addressId}`;
      try {
        await deleteDoc(doc(db, path));
        notify('Address removed.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user, notify],
  );

  // Place COD order in Firestore
  const placeCodOrder = useCallback(
    async (payload: PlaceOrderPayload): Promise<CustomerOrder> => {
      if (!user) throw new Error('Please sign in to place your order.');
      if (profile?.isBlocked) {
        throw new Error(
          profile.blockedReason
            ? `Your account is restricted: ${profile.blockedReason}`
            : 'Your account is currently blocked from placing orders. Please contact support.',
        );
      }
      if (cartItems.length === 0) throw new Error('Your cart is empty.');
      if (subtotal < settings.minOrderAmount) {
        throw new Error(`Minimum order amount is ₹${settings.minOrderAmount}.`);
      }

      const orderNumber = `RT-${new Date().getFullYear().toString().slice(-2)}${String(
        Date.now(),
      ).slice(-6)}`;
      const lineItems = cartItems.map((entry) => {
        const unitPrice = entry.product.discountPrice ?? entry.product.price;
        return {
          productId: entry.product.id,
          name: entry.product.name.slice(0, 100),
          imageUrl: entry.product.imageUrl.slice(0, 500),
          unitPrice,
          quantity: entry.quantity,
          isVeg: entry.product.isVeg,
          lineTotal: Math.round(unitPrice * entry.quantity * 100) / 100,
        };
      });

      const orderDocData = {
        orderNumber,
        userId: user.uid,
        customerName: payload.customerName.trim().slice(0, 80),
        customerPhone: payload.customerPhone.trim().slice(0, 24),
        customerEmail: (payload.customerEmail || user.email || '').trim().slice(0, 160),
        address: payload.address.trim().slice(0, 300),
        city: payload.city.trim().slice(0, 80),
        postalCode: payload.postalCode.trim().slice(0, 16),
        instructions: (payload.instructions || '').trim().slice(0, 300),
        paymentMethod: 'COD' as const,
        paymentStatus: 'Unpaid' as const,
        status: 'Pending' as const,
        items: lineItems,
        subtotal: Math.round(subtotal * 100) / 100,
        deliveryCharge: Math.round(deliveryCharge * 100) / 100,
        taxAmount: Math.round(taxAmount * 100) / 100,
        couponCode: appliedCoupon?.code || '',
        discountAmount: Math.round(discountAmount * 100) / 100,
        grandTotal: Math.round(grandTotal * 100) / 100,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        const orderRef = await addDoc(collection(db, 'orders'), orderDocData);
        await addDoc(collection(db, 'notifications'), {
          userId: user.uid,
          title: `Order ${orderNumber} Placed`,
          message: `We received your COD order of ₹${orderDocData.grandTotal}. Our kitchen will confirm shortly.`,
          orderId: orderRef.id,
          isRead: false,
          createdAt: serverTimestamp(),
        }).catch(() => undefined);

        clearCart();
        notify(`Order ${orderNumber} placed successfully.`, 'success');
        return {
          id: orderRef.id,
          ...orderDocData,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'orders');
      }
    },
    [user, profile?.isBlocked, profile?.blockedReason, cartItems, subtotal, settings.minOrderAmount, deliveryCharge, taxAmount, appliedCoupon, discountAmount, grandTotal, clearCart, notify],
  );

  const cancelMyOrder = useCallback(
    async (orderId: string) => {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'Cancelled',
          updatedAt: serverTimestamp(),
        });
        notify('Order cancelled.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [notify],
  );

  const submitDeletionRequest = useCallback(
    async (reason: string, verifiedMethod: 'password' | 'google') => {
      if (!user) throw new Error('Please sign in first.');
      try {
        await addDoc(collection(db, 'deletionRequests'), {
          userId: user.uid,
          userEmail: (user.email || profile?.email || 'unknown').slice(0, 160),
          userName: (profile?.displayName || user.displayName || 'Customer').slice(0, 80),
          reason: reason.trim().slice(0, 500),
          verifiedMethod,
          status: 'Pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify('Account deletion request submitted. Track its status below.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'deletionRequests');
      }
    },
    [user, profile, notify],
  );

  const submitSupportRequest = useCallback(
    async (payload: {
      name: string;
      phone: string;
      email?: string;
      category: SupportRequestCategory;
      orderNumber?: string;
      message: string;
      consentAccepted: boolean;
    }) => {
      if (!payload.consentAccepted) throw new Error('Please accept the privacy notice checkbox first.');
      try {
        const docPayload: Record<string, unknown> = {
          name: payload.name.trim().slice(0, 80),
          phone: payload.phone.trim().slice(0, 24),
          email: (payload.email || '').trim().slice(0, 160),
          category: payload.category,
          orderNumber: (payload.orderNumber || '').trim().slice(0, 40),
          message: payload.message.trim().slice(0, 1500),
          consentAccepted: true,
          status: 'Open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (user?.uid) docPayload.userId = user.uid;
        await addDoc(collection(db, 'supportRequests'), docPayload);
        notify('Support request submitted. Our team will review it shortly.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'supportRequests');
      }
    },
    [user?.uid, notify],
  );

  const submitReservation = useCallback(
    async (payload: {
      guestName: string;
      guestPhone: string;
      guests: string;
      seating: string;
      dayLabel: string;
      timeSlot: string;
    }) => {
      if (!user) return;
      try {
        await addDoc(collection(db, 'reservations'), {
          userId: user.uid,
          guestName: payload.guestName.trim().slice(0, 80),
          guestPhone: payload.guestPhone.trim().slice(0, 24),
          guests: payload.guests.trim().slice(0, 16),
          seating: payload.seating.trim().slice(0, 60),
          dayLabel: payload.dayLabel.trim().slice(0, 40),
          timeSlot: payload.timeSlot.trim().slice(0, 24),
          status: 'Requested',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking save; WhatsApp flow still completes
      }
    },
    [user],
  );

  const cancelMyReservation = useCallback(
    async (resId: string) => {
      try {
        await updateDoc(doc(db, 'reservations', resId), {
          status: 'Cancelled',
          updatedAt: serverTimestamp(),
        });
        notify('Reservation cancelled.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `reservations/${resId}`);
      }
    },
    [notify],
  );

  const exportMyDataJson = useCallback(() => {
    return {
      exportedAt: new Date().toISOString(),
      restaurant: settings.name,
      profile: profile
        ? {
            uid: profile.uid,
            displayName: profile.displayName,
            email: profile.email,
            phone: profile.phone || '',
            marketingOptIn: Boolean(profile.marketingOptIn),
            analyticsOptIn: Boolean(profile.analyticsOptIn),
            deletionStatus: profile.deletionStatus || 'None',
          }
        : null,
      savedAddresses: addresses.map(({ label, recipientName, phone, street, city, postalCode }) => ({
        label,
        recipientName,
        phone,
        street,
        city,
        postalCode,
      })),
      wishlistProductIds: wishlistIds,
      orders: myOrders.map(({ orderNumber, status, paymentMethod, paymentStatus, grandTotal, items }) => ({
        orderNumber,
        status,
        paymentMethod,
        paymentStatus,
        grandTotal,
        itemCount: items.length,
      })),
      reservations: myReservations.map(({ guestName, guests, seating, dayLabel, timeSlot, status }) => ({
        guestName,
        guests,
        seating,
        dayLabel,
        timeSlot,
        status,
      })),
      deletionRequests: myDeletionRequests.map(({ status, reason, verifiedMethod, retainedSummary }) => ({
        status,
        reason: reason || '',
        verifiedMethod,
        retainedSummary: retainedSummary || '',
      })),
    };
  }, [settings.name, profile, addresses, wishlistIds, myOrders, myReservations, myDeletionRequests]);

  const submitReview = useCallback(
    async (rating: number, comment: string, productId?: string) => {
      if (!user) throw new Error('Please sign in to post a review.');
      try {
        const data: Record<string, unknown> = {
          userId: user.uid,
          userName: (profile?.displayName || user.displayName || 'Royal Guest').slice(0, 80),
          rating: Math.max(1, Math.min(5, Math.round(rating))),
          comment: comment.trim().slice(0, 500),
          createdAt: serverTimestamp(),
        };
        if (productId) data.productId = productId.slice(0, 128);
        const ref = await addDoc(collection(db, 'reviews'), data);
        setReviews((prev) => [
          {
            id: ref.id,
            userId: user.uid,
            userName: String(data.userName),
            productId,
            rating: Number(data.rating),
            comment: String(data.comment),
            createdAt: new Date(),
          },
          ...prev,
        ]);
        notify('Thank you for your review.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'reviews');
      }
    },
    [user, profile, notify],
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      const target = notifications.find((n) => n.id === notificationId);
      if (target && (target.userId === 'ALL' || target.userId === 'VERIFIED')) {
        setReadBroadcastIds((prev) => {
          if (prev.includes(notificationId)) return prev;
          const next = [...prev, notificationId].slice(-100);
          try {
            window.localStorage.setItem(READ_BROADCASTS_KEY, JSON.stringify(next));
          } catch {
            // ignore storage limit
          }
          return next;
        });
        return;
      }
      try {
        await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
      } catch {
        // Ignore non-critical read toggle error
      }
    },
    [notifications],
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    const broadcastIds: string[] = [];
    const personalIds: string[] = [];
    for (const n of unread) {
      if (n.userId === 'ALL' || n.userId === 'VERIFIED') broadcastIds.push(n.id);
      else personalIds.push(n.id);
    }
    if (broadcastIds.length > 0) {
      setReadBroadcastIds((prev) => {
        const next = Array.from(new Set([...prev, ...broadcastIds])).slice(-100);
        try {
          window.localStorage.setItem(READ_BROADCASTS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
    await Promise.allSettled(
      personalIds.map((id) => updateDoc(doc(db, 'notifications', id), { isRead: true })),
    );
  }, [notifications]);

  // Admin operations
  const adminSeedDemoCatalog = useCallback(async () => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      const batch = writeBatch(db);
      for (const cat of DEMO_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          description: cat.description || '',
          imageUrl: cat.imageUrl || '',
          sortOrder: cat.sortOrder,
          isActive: cat.isActive,
        });
      }
      for (const p of DEMO_PRODUCTS) {
        batch.set(doc(db, 'products', p.id), {
          name: p.name,
          description: p.description,
          categoryId: p.categoryId,
          categoryName: p.categoryName,
          imageUrl: p.imageUrl,
          price: p.price,
          discountPrice: p.discountPrice ?? null,
          isVeg: p.isVeg,
          isAvailable: p.isAvailable,
          isFeatured: p.isFeatured,
          isPopular: Boolean(p.isPopular),
          prepTimeMinutes: p.prepTimeMinutes,
          isDemo: true,
          ratingAvg: p.ratingAvg ?? 3.9,
          ratingCount: p.ratingCount ?? 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const c of DEMO_COUPONS) {
        batch.set(doc(db, 'coupons', c.id), {
          code: c.code,
          title: c.title,
          description: c.description || '',
          discountPercent: c.discountPercent,
          maxDiscount: c.maxDiscount ?? null,
          minOrderAmount: c.minOrderAmount,
          expiresAt: c.expiresAt || '',
          isActive: c.isActive,
          createdAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'settings', 'restaurant'), {
        ...DEFAULT_RESTAURANT_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await refreshPublicCatalog();
      notify('Sample catalog & settings initialized in Firestore.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed_catalog');
    }
  }, [isAdmin, refreshPublicCatalog, notify]);

  const adminSaveProduct = useCallback(
    async (
      product: Omit<MenuProduct, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
    ) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const id = existingId || sanitizeId(product.name);
      const path = `products/${id}`;
      try {
        const cleanData: Record<string, unknown> = {
          name: product.name.trim().slice(0, 100),
          description: product.description.trim().slice(0, 500),
          categoryId: product.categoryId,
          categoryName: product.categoryName,
          imageUrl: product.imageUrl.trim().slice(0, 500),
          price: Number(product.price),
          discountPrice:
            product.discountPrice !== null && product.discountPrice !== undefined && product.discountPrice > 0
              ? Number(product.discountPrice)
              : null,
          isVeg: Boolean(product.isVeg),
          isAvailable: Boolean(product.isAvailable),
          isFeatured: Boolean(product.isFeatured),
          isPopular: Boolean(product.isPopular),
          prepTimeMinutes: Math.max(1, Math.min(240, Math.round(Number(product.prepTimeMinutes) || 15))),
          isDemo: false,
          ratingAvg: product.ratingAvg ?? 4.8,
          ratingCount: product.ratingCount ?? 0,
        };
        if (product.videoUrl !== undefined) cleanData.videoUrl = product.videoUrl.trim().slice(0, 500);
        if (product.offerBadge !== undefined) cleanData.offerBadge = product.offerBadge.trim().slice(0, 40);
        if (existingId) {
          await updateDoc(doc(db, path), { ...cleanData, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, path), {
            ...cleanData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refreshPublicCatalog();
        notify(existingId ? 'Product updated.' : 'Product added to menu.', 'success');
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [isAdmin, refreshPublicCatalog, notify],
  );

  const adminDeleteProduct = useCallback(
    async (productId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `products/${productId}`;
      try {
        await deleteDoc(doc(db, path));
        await refreshPublicCatalog();
        notify('Product deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [isAdmin, refreshPublicCatalog, notify],
  );

  const adminSaveCategory = useCallback(
    async (cat: Omit<MenuCategory, 'id'>, existingId?: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const slug = sanitizeId(cat.slug || cat.name);
      const id = existingId || slug;
      const path = `categories/${id}`;
      try {
        await setDoc(doc(db, path), {
          name: cat.name.trim().slice(0, 60),
          slug,
          description: (cat.description || '').trim().slice(0, 240),
          imageUrl: (cat.imageUrl || '').trim().slice(0, 500),
          sortOrder: Math.max(0, Math.round(Number(cat.sortOrder) || 0)),
          isActive: Boolean(cat.isActive),
        });
        await refreshPublicCatalog();
        notify(existingId ? 'Category updated.' : 'Category created.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [isAdmin, refreshPublicCatalog, notify],
  );

  const adminDeleteCategory = useCallback(
    async (categoryId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      try {
        await deleteDoc(doc(db, 'categories', categoryId));
        await refreshPublicCatalog();
        notify('Category deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
      }
    },
    [isAdmin, refreshPublicCatalog, notify],
  );

  const adminUpdateOrderStatus = useCallback(
    async (
      order: CustomerOrder,
      status: OrderStatus,
      paymentStatus?: 'Unpaid' | 'Paid' | 'Refunded',
    ) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `orders/${order.id}`;
      try {
        const patch: Record<string, unknown> = {
          status,
          updatedAt: serverTimestamp(),
        };
        if (paymentStatus) patch.paymentStatus = paymentStatus;
        await updateDoc(doc(db, path), patch);
        await addDoc(collection(db, 'notifications'), {
          userId: order.userId,
          title: `Order ${order.orderNumber}: ${status}`,
          message: `Your order status is now ${status}.`,
          orderId: order.id,
          isRead: false,
          createdAt: serverTimestamp(),
        }).catch(() => undefined);
        notify(`Order ${order.orderNumber} updated to ${status}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [isAdmin, notify],
  );

  const adminSaveCoupon = useCallback(
    async (coupon: Omit<Coupon, 'id' | 'createdAt'>, existingId?: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const code = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9_\-]/g, '');
      const id = existingId || code;
      const path = `coupons/${id}`;
      try {
        const payload = {
          code,
          title: coupon.title.trim().slice(0, 80),
          description: (coupon.description || '').trim().slice(0, 200),
          discountPercent: Math.max(1, Math.min(90, Number(coupon.discountPercent))),
          maxDiscount:
            coupon.maxDiscount !== null && coupon.maxDiscount !== undefined && coupon.maxDiscount > 0
              ? Number(coupon.maxDiscount)
              : null,
          minOrderAmount: Math.max(0, Number(coupon.minOrderAmount) || 0),
          startsAt: (coupon.startsAt || '').trim().slice(0, 40),
          expiresAt: (coupon.expiresAt || '').trim().slice(0, 40),
          isActive: Boolean(coupon.isActive),
        };
        if (existingId) {
          await updateDoc(doc(db, path), payload);
        } else {
          await setDoc(doc(db, path), { ...payload, createdAt: serverTimestamp() });
        }
        await refreshPublicCatalog();
        notify(existingId ? 'Coupon updated.' : 'Coupon created.', 'success');
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [isAdmin, refreshPublicCatalog, notify],
  );

  const adminDeleteCoupon = useCallback(
    async (couponId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      try {
        await deleteDoc(doc(db, 'coupons', couponId));
        await refreshPublicCatalog();
        notify('Coupon deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `coupons/${couponId}`);
      }
    },
    [isAdmin, refreshPublicCatalog, notify],
  );

  const adminSaveSettings = useCallback(
    async (next: RestaurantSettings) => {
      if (!isAdmin) throw new Error('Admin access required.');
      try {
        const payload = {
          name: next.name.trim().slice(0, 80),
          tagline: next.tagline.trim().slice(0, 160),
          phone: next.phone.trim().slice(0, 32),
          whatsappNumber: next.whatsappNumber.replace(/[^\d]/g, '').slice(0, 20),
          email: (next.email || '').trim().slice(0, 160),
          address: next.address.trim().slice(0, 260),
          openingHours: next.openingHours.trim().slice(0, 120),
          deliveryCharge: Math.max(0, Number(next.deliveryCharge) || 0),
          freeDeliveryAbove: Math.max(0, Number(next.freeDeliveryAbove) || 0),
          minOrderAmount: Math.max(0, Number(next.minOrderAmount) || 0),
          taxPercent: Math.max(0, Math.min(30, Number(next.taxPercent) || 0)),
          commissionPercent: Math.max(0, Math.min(50, Number(next.commissionPercent ?? 5))),
          isOpen: Boolean(next.isOpen),
          socialInstagram: (next.socialInstagram || '').trim().slice(0, 300),
          socialFacebook: (next.socialFacebook || '').trim().slice(0, 300),
          socialYoutube: (next.socialYoutube || '').trim().slice(0, 300),
          googleMapsUrl: (next.googleMapsUrl || '').trim().slice(0, 500),
          aboutStory: (next.aboutStory || '').trim().slice(0, 1200),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'settings', 'restaurant'), payload);
        setSettings(payload);
        notify('Restaurant settings saved.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'settings/restaurant');
      }
    },
    [isAdmin, notify],
  );

  // 1. User Management (Verify, Block/Unblock, Edit)
  const adminUpdateUser = useCallback(
    async (
      targetUid: string,
      patch: {
        displayName?: string;
        phone?: string;
        role?: UserRole;
        isVerified?: boolean;
        isBlocked?: boolean;
        blockedReason?: string;
        adminNotes?: string;
      },
    ) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `users/${targetUid}`;
      const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.displayName !== undefined) cleanPatch.displayName = patch.displayName.trim().slice(0, 80);
      if (patch.phone !== undefined) cleanPatch.phone = patch.phone.trim().slice(0, 24);
      if (patch.role !== undefined) cleanPatch.role = patch.role;
      if (patch.isVerified !== undefined) cleanPatch.isVerified = Boolean(patch.isVerified);
      if (patch.isBlocked !== undefined) cleanPatch.isBlocked = Boolean(patch.isBlocked);
      if (patch.blockedReason !== undefined) cleanPatch.blockedReason = patch.blockedReason.trim().slice(0, 240);
      if (patch.adminNotes !== undefined) cleanPatch.adminNotes = patch.adminNotes.trim().slice(0, 300);
      try {
        await updateDoc(doc(db, path), cleanPatch);
        if (targetUid === user?.uid) {
          setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
        }
        notify('User record updated.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [isAdmin, user?.uid, notify],
  );

  // 2. Content Management (Banners & Dynamic Content Blocks)
  const adminSaveBanner = useCallback(
    async (banner: Omit<CmsBanner, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const id = existingId || sanitizeId(`banner-${banner.title}-${Date.now().toString().slice(-4)}`);
      const path = `banners/${id}`;
      try {
        const cleanData: Record<string, unknown> = {
          title: banner.title.trim().slice(0, 100),
          subtitle: (banner.subtitle || '').trim().slice(0, 240),
          badge: (banner.badge || '').trim().slice(0, 40),
          imageUrl: banner.imageUrl.trim().slice(0, 500),
          ctaLabel: (banner.ctaLabel || '').trim().slice(0, 40),
          ctaRoute: (banner.ctaRoute || 'menu').trim().slice(0, 40),
          sortOrder: Math.max(0, Math.min(1000, Math.round(Number(banner.sortOrder) || 0))),
          isActive: Boolean(banner.isActive),
        };
        if (existingId) {
          await updateDoc(doc(db, path), { ...cleanData, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, path), {
            ...cleanData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refreshPublicCatalog();
        notify(existingId ? 'Banner updated live.' : 'Banner published.', 'success');
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [isAdmin, refreshPublicCatalog, notify],
  );

  const adminDeleteBanner = useCallback(
    async (bannerId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `banners/${bannerId}`;
      try {
        await deleteDoc(doc(db, path));
        await refreshPublicCatalog();
        notify('Banner deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [isAdmin, refreshPublicCatalog, notify],
  );

  const adminSaveContentBlock = useCallback(
    async (block: Omit<ContentBlock, 'id' | 'updatedAt'>) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `contentBlocks/${block.key}`;
      try {
        await setDoc(doc(db, path), {
          key: block.key,
          title: block.title.trim().slice(0, 120),
          body: block.body.trim().slice(0, 800),
          ctaLabel: (block.ctaLabel || '').trim().slice(0, 40),
          ctaRoute: (block.ctaRoute || 'menu').trim().slice(0, 40),
          isActive: Boolean(block.isActive),
          updatedAt: serverTimestamp(),
        });
        await refreshPublicCatalog();
        notify('Content block updated live.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [isAdmin, refreshPublicCatalog, notify],
  );

  // 3. Payments, Refunds, Failed Transactions & Commission
  const adminSaveTransaction = useCallback(
    async (
      tx: {
        orderId?: string;
        orderNumber: string;
        userId?: string;
        customerName: string;
        type: TransactionType;
        method: TransactionMethod;
        status: TransactionStatus;
        grossAmount: number;
        taxAmount: number;
        commissionPercent: number;
        referenceId?: string;
        reason?: string;
      },
      existingId?: string,
    ) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const grossAmount = Math.max(0, Math.round((Number(tx.grossAmount) || 0) * 100) / 100);
      const taxAmount = Math.max(0, Math.round((Number(tx.taxAmount) || 0) * 100) / 100);
      const commissionPercent = Math.max(0, Math.min(50, Number(tx.commissionPercent) || 0));
      const commissionAmount =
        tx.type === 'failed'
          ? 0
          : Math.round(((grossAmount * commissionPercent) / 100) * 100) / 100;
      const netPayout =
        tx.type === 'failed'
          ? 0
          : Math.max(0, Math.round((grossAmount - commissionAmount) * 100) / 100);

      const id = existingId || sanitizeId(`txn-${tx.orderNumber}-${Date.now().toString().slice(-6)}`);
      const path = `transactions/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, path), {
            type: tx.type,
            method: tx.method,
            status: tx.status,
            grossAmount,
            taxAmount,
            commissionPercent,
            commissionAmount,
            netPayout,
            referenceId: (tx.referenceId || '').trim().slice(0, 100),
            reason: (tx.reason || '').trim().slice(0, 300),
            updatedAt: serverTimestamp(),
          });
        } else {
          const payload: Record<string, unknown> = {
            orderNumber: tx.orderNumber.trim().slice(0, 32),
            customerName: tx.customerName.trim().slice(0, 80),
            type: tx.type,
            method: tx.method,
            status: tx.status,
            grossAmount,
            taxAmount,
            commissionPercent,
            commissionAmount,
            netPayout,
            referenceId: (tx.referenceId || '').trim().slice(0, 100),
            reason: (tx.reason || '').trim().slice(0, 300),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (tx.orderId) payload.orderId = tx.orderId.slice(0, 128);
          if (tx.userId) payload.userId = tx.userId.slice(0, 128);
          await setDoc(doc(db, path), payload);
        }
        notify(existingId ? 'Transaction updated.' : 'Transaction logged.', 'success');
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [isAdmin, notify],
  );

  const adminUpdateTransactionStatus = useCallback(
    async (
      txId: string,
      status: TransactionStatus,
      extra?: { type?: TransactionType; reason?: string; referenceId?: string },
    ) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `transactions/${txId}`;
      try {
        const patch: Record<string, unknown> = {
          status,
          updatedAt: serverTimestamp(),
        };
        if (extra?.type) patch.type = extra.type;
        if (extra?.reason !== undefined) patch.reason = extra.reason.trim().slice(0, 300);
        if (extra?.referenceId !== undefined) patch.referenceId = extra.referenceId.trim().slice(0, 100);
        await updateDoc(doc(db, path), patch);
        notify(`Transaction marked ${status}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [isAdmin, notify],
  );

  const adminDeleteTransaction = useCallback(
    async (txId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `transactions/${txId}`;
      try {
        await deleteDoc(doc(db, path));
        notify('Transaction record deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [isAdmin, notify],
  );

  // 4. Notifications & Broadcast Offers
  const adminSendNotification = useCallback(
    async (payload: {
      audience: 'ALL' | 'VERIFIED' | 'USER';
      targetUserId?: string;
      title: string;
      message: string;
      category: NotificationCategory;
      targetRoute?: string;
    }) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const recipient =
        payload.audience === 'ALL'
          ? 'ALL'
          : payload.audience === 'VERIFIED'
            ? 'VERIFIED'
            : (payload.targetUserId || '').trim();
      if (!recipient) throw new Error('Please choose a recipient customer.');
      try {
        await addDoc(collection(db, 'notifications'), {
          userId: recipient,
          title: payload.title.trim().slice(0, 100),
          message: payload.message.trim().slice(0, 300),
          category: payload.category,
          targetRoute: (payload.targetRoute || '').trim().slice(0, 40),
          sentBy: (user?.email || 'Admin').slice(0, 120),
          isRead: false,
          createdAt: serverTimestamp(),
        });
        notify(
          recipient === 'ALL'
            ? 'Broadcast sent to all customers.'
            : recipient === 'VERIFIED'
              ? 'Update sent to verified users.'
              : 'Notification sent to customer.',
          'success',
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'notifications');
      }
    },
    [isAdmin, user?.email, notify],
  );

  const adminDeleteNotification = useCallback(
    async (notificationId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `notifications/${notificationId}`;
      try {
        await deleteDoc(doc(db, path));
        notify('Notification deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [isAdmin, notify],
  );

  // 6. Roles & Permissions (Super Admin only writes)
  const adminSaveStaffMember = useCallback(
    async (
      member: Omit<StaffMember, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
    ) => {
      if (!isSuperAdmin) throw new Error('Only the Super Admin can manage team roles.');
      const email = member.email.trim().toLowerCase();
      const id = existingId || sanitizeId(`staff-${email.replace(/[@.]/g, '-')}`);
      const path = `staffRoles/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, path), {
            displayName: member.displayName.trim().slice(0, 80),
            rolePreset: member.rolePreset,
            permissions: member.permissions.slice(0, 16),
            isActive: Boolean(member.isActive),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, path), {
            email: email.slice(0, 160),
            displayName: member.displayName.trim().slice(0, 80),
            rolePreset: member.rolePreset,
            permissions: member.permissions.slice(0, 16),
            isActive: Boolean(member.isActive),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        notify(existingId ? 'Team role updated.' : 'Staff member added.', 'success');
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [isSuperAdmin, notify],
  );

  const adminDeleteStaffMember = useCallback(
    async (staffId: string) => {
      if (!isSuperAdmin) throw new Error('Only the Super Admin can remove team roles.');
      const path = `staffRoles/${staffId}`;
      try {
        await deleteDoc(doc(db, path));
        notify('Team member removed.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [isSuperAdmin, notify],
  );

  // 7. Privacy, Policies, Account Deletions, Support & Immutable Audit Logs
  const adminLogAudit = useCallback(
    async (action: string, targetType: string, targetId: string, summary: string) => {
      if (!isAdmin || !user) return;
      try {
        await addDoc(collection(db, 'auditLogs'), {
          actorUid: user.uid,
          actorRole: isSuperAdmin ? 'Super Admin' : 'Admin',
          action: action.slice(0, 80),
          targetType: targetType.slice(0, 40),
          targetId: targetId.slice(0, 128),
          summary: summary.slice(0, 300),
          createdAt: serverTimestamp(),
        });
      } catch {
        // Do not block primary workflow if audit write fails
      }
    },
    [isAdmin, isSuperAdmin, user],
  );

  const adminSavePolicyPage = useCallback(
    async (docData: { slug: PolicySlug; title: string; summary: string; content: string; lastUpdated: string }) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `policyPages/${docData.slug}`;
      try {
        const clean = {
          slug: docData.slug,
          title: docData.title.trim().slice(0, 120),
          summary: docData.summary.trim().slice(0, 300),
          content: docData.content.trim().slice(0, 20000),
          lastUpdated: docData.lastUpdated.trim().slice(0, 32) || new Date().toISOString().slice(0, 10),
          updatedBy: (user?.email || 'Admin').slice(0, 120),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, path), clean);
        setDbPolicyPages((prev) => ({ ...prev, [docData.slug]: clean }));
        await adminLogAudit('POLICY_UPDATED', 'policyPage', docData.slug, `Updated policy: ${clean.title}`);
        notify(`${clean.title} saved & published.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [isAdmin, user?.email, adminLogAudit, notify],
  );

  const adminUpdateDeletionRequest = useCallback(
    async (reqId: string, status: DeletionRequestStatus, adminNote = '', targetUid?: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `deletionRequests/${reqId}`;
      try {
        await updateDoc(doc(db, path), {
          status,
          adminNote: adminNote.trim().slice(0, 500),
          updatedAt: serverTimestamp(),
          ...(status === 'Completed' || status === 'Rejected' ? { processedAt: serverTimestamp() } : {}),
        });
        if (targetUid) {
          await updateDoc(doc(db, 'users', targetUid), {
            deletionStatus: status,
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
        await adminLogAudit('DELETION_STATUS_CHANGED', 'deletionRequest', reqId, `Status changed to ${status}`);
        notify(`Deletion request marked ${status}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [isAdmin, adminLogAudit, notify],
  );

  const adminCompleteAccountDeletion = useCallback(
    async (req: DeletionRequest, adminNote = '') => {
      if (!isAdmin) throw new Error('Admin access required.');
      const retainedSummary =
        'Saved addresses, wishlist, and profile PII removed/anonymized. Completed order totals and tax invoice records remain anonymized in restricted admin storage per applicable Indian law.';
      try {
        // Delete user's subcollection addresses & wishlist
        const addrSnap = await getDocs(collection(db, 'users', req.userId, 'addresses')).catch(() => null);
        if (addrSnap) {
          await Promise.allSettled(addrSnap.docs.map((d) => deleteDoc(d.ref)));
        }
        const wishSnap = await getDocs(collection(db, 'users', req.userId, 'wishlist')).catch(() => null);
        if (wishSnap) {
          await Promise.allSettled(wishSnap.docs.map((d) => deleteDoc(d.ref)));
        }

        // Anonymize profile document (keeps non-PII marker for audit/tax referential integrity)
        await updateDoc(doc(db, 'users', req.userId), {
          displayName: 'Deleted Customer',
          email: `deleted-${req.userId.slice(0, 8)}@anonymized.local`,
          phone: '',
          marketingOptIn: false,
          analyticsOptIn: false,
          isBlocked: true,
          blockedReason: 'Account deleted per customer request.',
          deletionStatus: 'Completed',
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);

        // Mark request completed with minimal PII
        await updateDoc(doc(db, 'deletionRequests', req.id), {
          status: 'Completed',
          userName: 'Deleted Customer',
          userEmail: `deleted-${req.userId.slice(0, 8)}@anonymized.local`,
          adminNote: adminNote.trim().slice(0, 500) || 'Customer PII deleted/anonymized.',
          retainedSummary,
          processedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await adminLogAudit(
          'ACCOUNT_DELETED_ANONYMIZED',
          'user',
          req.userId,
          `Processed deletion request ${req.id}; PII anonymized & subcollections removed.`,
        );
        notify('Account PII deleted & anonymized cleanly.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `deletionRequests/${req.id}`);
      }
    },
    [isAdmin, adminLogAudit, notify],
  );

  const adminUpdateSupportRequest = useCallback(
    async (reqId: string, status: SupportRequestStatus, adminNote = '') => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `supportRequests/${reqId}`;
      try {
        await updateDoc(doc(db, path), {
          status,
          adminNote: adminNote.trim().slice(0, 600),
          updatedAt: serverTimestamp(),
        });
        await adminLogAudit('SUPPORT_UPDATED', 'supportRequest', reqId, `Support status changed to ${status}`);
        notify(`Support request marked ${status}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [isAdmin, adminLogAudit, notify],
  );

  const adminUpdateReservationStatus = useCallback(
    async (resId: string, status: ReservationStatus) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const path = `reservations/${resId}`;
      try {
        await updateDoc(doc(db, path), {
          status,
          updatedAt: serverTimestamp(),
        });
        await adminLogAudit('RESERVATION_UPDATED', 'reservation', resId, `Reservation marked ${status}`);
        notify(`Reservation marked ${status}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [isAdmin, adminLogAudit, notify],
  );

  // Admin-only load of draft siteConfig & version history backups
  useEffect(() => {
    if (!authReady || !isAdmin) return;
    let active = true;
    void getDoc(doc(db, 'siteConfig', 'draft'))
      .then((snap) => {
        if (active && snap.exists()) {
          setDraftSiteConfig({ ...DEFAULT_SITE_CONFIG, ...(snap.data() as Partial<SiteConfigDoc>) });
        }
      })
      .catch(() => undefined);

    const unsubVersions = onSnapshot(
      query(collection(db, 'contentVersions'), limit(30)),
      (snap) => {
        const toMs = (val: unknown): number => {
          if (!val) return 0;
          if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
            return (val as { toMillis: () => number }).toMillis();
          }
          if (val instanceof Date) return val.getTime();
          return 0;
        };
        setContentVersions(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<ContentVersionDoc, 'id'>) }))
            .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)),
        );
      },
      () => undefined,
    );

    const unsubMedia = onSnapshot(
      query(collection(db, 'mediaLibrary'), limit(100)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SiteMediaItem, 'id'>) }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setDbMediaLibrary(items);
      },
      () => undefined,
    );

    return () => {
      active = false;
      unsubVersions();
      unsubMedia();
    };
  }, [authReady, isAdmin]);

  const adminSaveDraftSiteConfig = useCallback(
    async (config: SiteConfigDoc) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const clean = sanitizeSiteConfigPayload(config);
      try {
        await setDoc(doc(db, 'siteConfig', 'draft'), {
          ...clean,
          updatedBy: (user?.email || 'Admin').slice(0, 120),
          updatedAt: serverTimestamp(),
        });
        setDraftSiteConfig({ ...clean, updatedBy: user?.email || 'Admin' });
        await adminLogAudit('CMS_DRAFT_SAVED', 'siteConfig', 'draft', 'Saved unpublished website draft');
        notify('Draft saved. Use Preview Website to inspect before publishing.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'siteConfig/draft');
      }
    },
    [isAdmin, user?.email, adminLogAudit, notify],
  );

  const adminPublishSiteConfig = useCallback(
    async (config: SiteConfigDoc, label = 'Published Update') => {
      if (!isAdmin) throw new Error('Admin access required.');
      const clean = sanitizeSiteConfigPayload(config);
      const actor = (user?.email || 'Admin').slice(0, 120);
      try {
        // Backup previous live snapshot first (immutable restore point)
        await addDoc(collection(db, 'contentVersions'), {
          label: `Backup before: ${label}`.slice(0, 120),
          snapshot: sanitizeSiteConfigPayload(publishedSiteConfig),
          publishedBy: actor,
          createdAt: serverTimestamp(),
        });
        const batch = writeBatch(db);
        batch.set(doc(db, 'siteConfig', 'published'), {
          ...clean,
          updatedBy: actor,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'siteConfig', 'draft'), {
          ...clean,
          updatedBy: actor,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        setPublishedSiteConfig({ ...clean, updatedBy: actor });
        setDraftSiteConfig({ ...clean, updatedBy: actor });
        setCmsPreviewMode(false);
        await adminLogAudit('CMS_PUBLISHED', 'siteConfig', 'published', `Published live changes: ${label}`);
        notify('Website changes are now LIVE for all visitors!', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'siteConfig/published');
      }
    },
    [isAdmin, user?.email, publishedSiteConfig, adminLogAudit, notify],
  );

  const adminCancelDraftChanges = useCallback(async () => {
    if (!isAdmin) return;
    const clean = sanitizeSiteConfigPayload(publishedSiteConfig);
    try {
      await setDoc(doc(db, 'siteConfig', 'draft'), {
        ...clean,
        updatedBy: (user?.email || 'Admin').slice(0, 120),
        updatedAt: serverTimestamp(),
      });
      setDraftSiteConfig(publishedSiteConfig);
      setCmsPreviewMode(false);
      notify('Draft reset to current live website.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteConfig/draft');
    }
  }, [isAdmin, publishedSiteConfig, user?.email, notify]);

  const adminRestoreContentVersion = useCallback(
    async (version: ContentVersionDoc, publishImmediately = false) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const restored = { ...DEFAULT_SITE_CONFIG, ...version.snapshot };
      if (publishImmediately) {
        await adminPublishSiteConfig(restored, `Restore "${version.label}"`);
      } else {
        await adminSaveDraftSiteConfig(restored);
        notify(`Restored "${version.label}" into Draft. Preview and click Publish when ready.`, 'info');
      }
    },
    [isAdmin, adminPublishSiteConfig, adminSaveDraftSiteConfig, notify],
  );

  const adminSaveMediaItem = useCallback(
    async (item: Omit<SiteMediaItem, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const id = existingId || sanitizeId(`media-${item.title}-${Date.now().toString().slice(-5)}`);
      const path = `mediaLibrary/${id}`;
      try {
        const cleanData: Record<string, unknown> = {
          type: item.type === 'video' ? 'video' : 'photo',
          title: item.title.trim().slice(0, 100),
          caption: (item.caption || '').trim().slice(0, 300),
          tag: item.tag,
          url: item.url.trim().slice(0, 500),
          sortOrder: Math.max(0, Math.min(1000, Math.round(Number(item.sortOrder) || 0))),
          isActive: Boolean(item.isActive),
        };
        if (item.posterUrl !== undefined) cleanData.posterUrl = item.posterUrl.trim().slice(0, 500);
        if (existingId && !existingId.startsWith('default-gallery-')) {
          await updateDoc(doc(db, path), { ...cleanData, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, path), {
            ...cleanData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await adminLogAudit('MEDIA_SAVED', 'mediaLibrary', id, `${existingId ? 'Updated' : 'Added'} ${item.type}: ${item.title}`);
        notify(existingId ? 'Media item updated.' : 'Media added to gallery.', 'success');
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [isAdmin, adminLogAudit, notify],
  );

  const adminDeleteMediaItem = useCallback(
    async (mediaId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      if (mediaId.startsWith('default-gallery-')) {
        notify('Seed or add custom media items to replace the default gallery.', 'info');
        return;
      }
      const path = `mediaLibrary/${mediaId}`;
      try {
        await deleteDoc(doc(db, path));
        await adminLogAudit('MEDIA_DELETED', 'mediaLibrary', mediaId, `Removed media item ${mediaId}`);
        notify('Media item deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [isAdmin, adminLogAudit, notify],
  );

  const adminReorderMediaItems = useCallback(
    async (orderedIds: string[]) => {
      if (!isAdmin) throw new Error('Admin access required.');
      try {
        const batch = writeBatch(db);
        orderedIds.forEach((id, idx) => {
          if (!id.startsWith('default-gallery-')) {
            batch.update(doc(db, 'mediaLibrary', id), {
              sortOrder: idx + 1,
              updatedAt: serverTimestamp(),
            });
          }
        });
        await batch.commit();
        notify('Gallery order updated.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'mediaLibrary');
      }
    },
    [isAdmin, notify],
  );

  const value: RoyalAppContextValue = {
    route,
    routeParam,
    navigate,
    authReady,
    user,
    profile,
    isAdmin,
    isSuperAdmin,
    activeStaffMember,
    hasAdminAccess,
    adminPermissions,
    hasPermission,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    changeUserPassword,
    verifyIdentityForDeletion,
    logout,
    updateUserProfile,
    savePrivacySettings,
    catalogLoading,
    isUsingDemoData,
    settings,
    categories,
    products,
    coupons,
    reviews,
    banners,
    contentBlocks,
    publishedSiteConfig,
    draftSiteConfig,
    effectiveSiteConfig,
    hasDraftChanges,
    cmsPreviewMode,
    setCmsPreviewMode,
    mediaLibrary,
    contentVersions,
    policyPages,
    notifications,
    unreadNotificationCount,
    refreshPublicCatalog,
    cart,
    cartItems,
    cartCount,
    subtotal,
    deliveryCharge,
    taxAmount,
    discountAmount,
    grandTotal,
    appliedCoupon,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    applyCouponCode,
    removeCoupon,
    wishlistIds,
    toggleWishlist,
    addresses,
    saveAddress,
    deleteAddress,
    myOrders,
    myDeletionRequests,
    myReservations,
    placeCodOrder,
    cancelMyOrder,
    submitDeletionRequest,
    submitSupportRequest,
    submitReservation,
    cancelMyReservation,
    exportMyDataJson,
    submitReview,
    markNotificationRead,
    markAllNotificationsRead,
    adminSeedDemoCatalog,
    adminSaveProduct,
    adminDeleteProduct,
    adminSaveCategory,
    adminDeleteCategory,
    adminUpdateOrderStatus,
    adminSaveCoupon,
    adminDeleteCoupon,
    adminSaveSettings,
    adminUpdateUser,
    adminSaveBanner,
    adminDeleteBanner,
    adminSaveContentBlock,
    adminSaveTransaction,
    adminUpdateTransactionStatus,
    adminDeleteTransaction,
    adminSendNotification,
    adminDeleteNotification,
    adminSaveStaffMember,
    adminDeleteStaffMember,
    adminLogAudit,
    adminSavePolicyPage,
    adminUpdateDeletionRequest,
    adminCompleteAccountDeletion,
    adminUpdateSupportRequest,
    adminUpdateReservationStatus,
    adminSaveDraftSiteConfig,
    adminPublishSiteConfig,
    adminCancelDraftChanges,
    adminRestoreContentVersion,
    adminSaveMediaItem,
    adminDeleteMediaItem,
    adminReorderMediaItems,
    toasts,
    notify,
    dismissToast,
  };

  return <RoyalAppContext.Provider value={value}>{children}</RoyalAppContext.Provider>;
}

export function useRoyalApp(): RoyalAppContextValue {
  const ctx = useContext(RoyalAppContext);
  if (!ctx) throw new Error('useRoyalApp must be used within RoyalAppProvider.');
  return ctx;
}
