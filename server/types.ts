export type UserRole =
  | 'super_admin'
  | 'restaurant_owner'
  | 'customer'
  | 'delivery_partner';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  passwordSalt: string;
  passwordHash: string;
  restaurantId?: string;
  isActive: boolean;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  restaurantId?: string;
  isActive: boolean;
  createdAt: string;
}

export interface MenuItemRecord {
  id: string;
  category: string;
  categoryTitle: string;
  categoryNumber: string;
  subcategory: string;
  subcategoryNote?: string;
  name: string;
  price: number | null;
  note?: string;
  isChefsSpecial?: boolean;
  isSeasonal?: boolean;
  isDesiGhee?: boolean;
  isSpicy?: boolean;
  isVeg: boolean;
  isAvailable: boolean;
}

export type RestaurantStatus = 'approved' | 'pending' | 'suspended';

export interface RestaurantRecord {
  id: string;
  slug: string;
  ownerId: string | null;
  name: string;
  tagline: string;
  description: string;
  cuisineSummary: string;
  address: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  whatsapp: string;
  openingHours: string;
  avgCost: string;
  isPureVeg: boolean;
  hasVeganOptions: boolean;
  services: string[];
  features: string[];
  gstNumber?: string;
  gstRatePercent: number;
  commissionPercent: number;
  heroImage: string;
  galleryImages: string[];
  videoUrl?: string;
  lat: number | null;
  lng: number | null;
  googleMapsUrl?: string;
  googleDirectionsUrl?: string;
  externalRating: number | null;
  externalReviewCount: number | null;
  status: RestaurantStatus;
  isFlagship?: boolean;
  createdAt: string;
  menu: MenuItemRecord[];
}

export type CouponType = 'percentage' | 'flat';

export interface CouponRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  type: CouponType;
  value: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  restaurantId: string | null; // null = platform-wide coupon
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
  createdBy: string;
  createdAt: string;
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type OrderServiceType =
  | 'delivery'
  | 'takeout'
  | 'dine_in'
  | 'drive_through';

export type PaymentMethod = 'COD' | 'PAY_AT_COUNTER' | 'RAZORPAY';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface OrderItemRecord {
  itemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
  updatedBy: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  invoiceNumber: string;
  restaurantId: string;
  restaurantName: string;
  restaurantPhone: string;
  restaurantAddress: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  serviceType: OrderServiceType;
  deliveryAddress: string;
  notes: string;
  items: OrderItemRecord[];
  subtotal: number;
  couponCode: string | null;
  discountAmount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  gstAmount: number;
  deliveryFee: number;
  grandTotal: number;
  commissionPercent: number;
  commissionAmount: number;
  restaurantNetPayout: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: OrderStatus;
  assignedDeliveryPartnerId: string | null;
  assignedDeliveryPartnerName: string | null;
  settlementId: string | null;
  timeline: OrderTimelineEvent[];
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export interface ReservationRecord {
  id: string;
  bookingCode: string;
  restaurantId: string;
  restaurantName: string;
  restaurantPhone: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  date: string;
  timeSlot: string;
  guests: number;
  seatingPreference: string;
  notes: string;
  status: ReservationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: string;
  restaurantId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  orderId?: string;
  createdAt: string;
}

export type RefundStatus =
  | 'requested'
  | 'approved'
  | 'processed'
  | 'rejected';

export interface RefundRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  restaurantId: string;
  customerId: string;
  customerName: string;
  amount: number;
  reason: string;
  status: RefundStatus;
  adminNote?: string;
  refundReference?: string;
  createdAt: string;
  updatedAt: string;
}

export type SettlementStatus = 'pending' | 'paid';

export interface SettlementRecord {
  id: string;
  settlementCode: string;
  restaurantId: string;
  restaurantName: string;
  orderIds: string[];
  orderCount: number;
  grossOrderAmount: number;
  commissionAmount: number;
  netPayoutAmount: number;
  status: SettlementStatus;
  payoutReference?: string;
  paidAt?: string;
  createdAt: string;
}

export interface PlatformDatabase {
  version: number;
  users: UserRecord[];
  restaurants: RestaurantRecord[];
  coupons: CouponRecord[];
  orders: OrderRecord[];
  reservations: ReservationRecord[];
  reviews: ReviewRecord[];
  refunds: RefundRecord[];
  settlements: SettlementRecord[];
  counters: {
    order: number;
    invoice: number;
    reservation: number;
    settlement: number;
  };
}
