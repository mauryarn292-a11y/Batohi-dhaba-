export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  isVerified?: boolean;
  isBlocked?: boolean;
  blockedReason?: string;
  adminNotes?: string;
  privacyConsentAt?: unknown;
  marketingOptIn?: boolean;
  analyticsOptIn?: boolean;
  deletionStatus?: DeletionRequestStatus | 'None';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
  createdAt?: unknown;
}

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuProduct {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  videoUrl?: string;
  offerBadge?: string;
  price: number;
  discountPrice?: number | null;
  isVeg: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  isPopular?: boolean;
  prepTimeMinutes: number;
  isDemo?: boolean;
  ratingAvg?: number;
  ratingCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type OrderStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Preparing'
  | 'Ready'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'Pending',
  'Accepted',
  'Preparing',
  'Ready',
  'Out for Delivery',
  'Delivered',
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Accepted',
  'Rejected',
  'Preparing',
  'Ready',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export interface OrderLineItem {
  productId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  isVeg: boolean;
  lineTotal: number;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  address: string;
  city: string;
  postalCode: string;
  instructions?: string;
  paymentMethod: 'COD' | 'ONLINE_PENDING';
  paymentStatus: 'Unpaid' | 'Paid' | 'Refunded';
  status: OrderStatus;
  items: OrderLineItem[];
  subtotal: number;
  deliveryCharge: number;
  taxAmount: number;
  couponCode?: string;
  discountAmount: number;
  grandTotal: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description?: string;
  discountPercent: number;
  maxDiscount?: number | null;
  minOrderAmount: number;
  startsAt?: string;
  expiresAt?: string;
  isActive: boolean;
  createdAt?: unknown;
}

export interface GuestReview {
  id: string;
  userId: string;
  userName: string;
  productId?: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface RestaurantSettings {
  name: string;
  tagline: string;
  phone: string;
  whatsappNumber: string;
  email?: string;
  address: string;
  openingHours: string;
  deliveryCharge: number;
  freeDeliveryAbove: number;
  minOrderAmount: number;
  taxPercent: number;
  commissionPercent?: number;
  isOpen: boolean;
  socialInstagram?: string;
  socialFacebook?: string;
  socialYoutube?: string;
  googleMapsUrl?: string;
  aboutStory?: string;
  updatedAt?: unknown;
}

export type NotificationCategory = 'order' | 'update' | 'offer' | 'announcement';

export interface AppNotification {
  id: string;
  userId: string; // specific uid, 'ALL', or 'VERIFIED'
  title: string;
  message: string;
  orderId?: string;
  category?: NotificationCategory;
  targetRoute?: string;
  sentBy?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface CmsBanner {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  imageUrl: string;
  ctaLabel?: string;
  ctaRoute?: AppRoute;
  sortOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ContentBlockKey =
  | 'announcement_bar'
  | 'home_promo_strip'
  | 'about_story'
  | 'offers_headline'
  | 'footer_notice';

export interface ContentBlock {
  id: string;
  key: ContentBlockKey;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaRoute?: AppRoute;
  isActive: boolean;
  updatedAt?: unknown;
}

export type TransactionType = 'payment' | 'refund' | 'failed';
export type TransactionMethod = 'COD' | 'UPI' | 'CARD' | 'ONLINE';
export type TransactionStatus =
  | 'Paid'
  | 'Pending'
  | 'Failed'
  | 'Refund Requested'
  | 'Refunded';

export interface TransactionRecord {
  id: string;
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
  commissionAmount: number;
  netPayout: number;
  referenceId?: string;
  reason?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AdminPermission =
  | 'overview'
  | 'orders'
  | 'website-editor'
  | 'foods'
  | 'categories'
  | 'media'
  | 'content'
  | 'customers'
  | 'payments'
  | 'notifications'
  | 'coupons'
  | 'reports'
  | 'privacy'
  | 'roles'
  | 'settings';

export const ALL_ADMIN_PERMISSIONS: { id: AdminPermission; label: string; group: string }[] = [
  { id: 'overview', label: 'Overview KPIs & Analytics', group: 'Core' },
  { id: 'orders', label: 'Order & Booking Management', group: 'Operations' },
  { id: 'website-editor', label: 'Website Editor (Draft & Publish)', group: 'Website CMS' },
  { id: 'foods', label: 'Food Menu Listings', group: 'Website CMS' },
  { id: 'categories', label: 'Menu Categories', group: 'Website CMS' },
  { id: 'media', label: 'Gallery & Video Ads', group: 'Website CMS' },
  { id: 'content', label: 'Banners & Text Blocks', group: 'Website CMS' },
  { id: 'customers', label: 'Customer Management', group: 'Users' },
  { id: 'payments', label: 'Payments, Refunds & Commission', group: 'Finance' },
  { id: 'notifications', label: 'Send Notifications & Offers', group: 'Engagement' },
  { id: 'coupons', label: 'Offers & Coupons', group: 'Engagement' },
  { id: 'reports', label: 'Business Reports & Exports', group: 'Finance' },
  { id: 'privacy', label: 'Policies, Deletions, Bookings & Audit Logs', group: 'Security' },
  { id: 'roles', label: 'Staff Roles & Permissions', group: 'Security' },
  { id: 'settings', label: 'Restaurant & Social Settings', group: 'Security' },
];

export type StaffRolePreset =
  | 'Super Admin'
  | 'Manager'
  | 'Finance'
  | 'Content Editor'
  | 'Kitchen Staff'
  | 'Support';

export const STAFF_ROLE_PRESETS: Record<StaffRolePreset, AdminPermission[]> = {
  'Super Admin': ALL_ADMIN_PERMISSIONS.map((p) => p.id),
  Manager: ['overview', 'orders', 'website-editor', 'foods', 'categories', 'media', 'content', 'customers', 'notifications', 'coupons', 'reports', 'privacy'],
  Finance: ['overview', 'orders', 'payments', 'reports'],
  'Content Editor': ['overview', 'website-editor', 'foods', 'categories', 'media', 'content', 'coupons', 'notifications'],
  'Kitchen Staff': ['overview', 'orders'],
  Support: ['overview', 'orders', 'customers', 'notifications', 'privacy'],
};

export interface StaffMember {
  id: string;
  email: string;
  displayName: string;
  rolePreset: StaffRolePreset;
  permissions: AdminPermission[];
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PolicyPageDoc {
  slug: string;
  title: string;
  summary: string;
  content: string;
  lastUpdated: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export type DeletionRequestStatus = 'Pending' | 'Approved' | 'Processing' | 'Completed' | 'Rejected';

export interface DeletionRequest {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  reason?: string;
  verifiedMethod: 'password' | 'google';
  status: DeletionRequestStatus;
  adminNote?: string;
  retainedSummary?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  processedAt?: unknown;
}

export type SupportRequestCategory = 'general' | 'refund' | 'complaint' | 'deletion' | 'privacy';
export type SupportRequestStatus = 'Open' | 'In Review' | 'Resolved' | 'Closed';

export interface SupportRequest {
  id: string;
  userId?: string;
  name: string;
  phone: string;
  email?: string;
  category: SupportRequestCategory;
  orderNumber?: string;
  message: string;
  consentAccepted: boolean;
  status: SupportRequestStatus;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ReservationStatus = 'Requested' | 'Confirmed' | 'Cancelled';

export interface TableReservation {
  id: string;
  userId: string;
  guestName: string;
  guestPhone: string;
  guests: string;
  seating: string;
  dayLabel: string;
  timeSlot: string;
  status: ReservationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface SiteCustomSection {
  id: string;
  heading: string;
  eyebrow?: string;
  body: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaRoute?: AppRoute;
  ctaHref?: string;
  style?: 'crimson' | 'dark' | 'cream';
  isActive: boolean;
}

export interface SiteConfigDoc {
  heroEyebrow: string;
  heroHeading: string;
  heroDescription: string;
  heroBgImageUrl: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaRoute: AppRoute;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaRoute: AppRoute;
  bannerEyebrow: string;
  bannerHeading: string;
  bannerBody: string;
  bannerImageUrl: string;
  bannerCtaLabel: string;
  bannerCtaHref: string;
  announcementText: string;
  announcementActive: boolean;
  marqueeItems: string[];
  aboutHeading: string;
  aboutBody: string;
  customSections: SiteCustomSection[];
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface ContentVersionDoc {
  id: string;
  label: string;
  snapshot: SiteConfigDoc;
  publishedBy: string;
  createdAt?: unknown;
}

export type SiteMediaType = 'photo' | 'video';
export type SiteMediaTag = 'Exterior' | 'Dining Hall' | 'Live Kitchen' | 'Food & Sweets' | 'Video Ads';

export interface SiteMediaItem {
  id: string;
  type: SiteMediaType;
  title: string;
  caption: string;
  tag: SiteMediaTag;
  url: string;
  posterUrl?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartEntry {
  product: MenuProduct;
  quantity: number;
}

export type AppRoute =
  | 'home'
  | 'menu'
  | 'categories'
  | 'food-detail'
  | 'cart'
  | 'checkout'
  | 'login'
  | 'register'
  | 'profile'
  | 'orders'
  | 'track-order'
  | 'wishlist'
  | 'offers'
  | 'about'
  | 'contact'
  | 'faq'
  | 'privacy'
  | 'terms'
  | 'refund-policy'
  | 'cancellation-policy'
  | 'shipping-policy'
  | 'return-policy'
  | 'payment-policy'
  | 'cookie-policy'
  | 'allergy-disclaimer'
  | 'account-deletion-policy'
  | 'data-protection-policy'
  | 'grievance-policy'
  | 'admin';
