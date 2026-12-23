export type UserRole =
  | 'super_admin'
  | 'restaurant_owner'
  | 'customer'
  | 'delivery_partner';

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

export interface ApiMenuItem {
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

export interface ApiRestaurant {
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
  platformRating: number | null;
  platformReviewCount: number;
  distanceKm: number | null;
  menuCount: number;
  status: RestaurantStatus;
  isFlagship?: boolean;
  createdAt: string;
  menu: ApiMenuItem[];
}

export type CouponType = 'percentage' | 'flat';

export interface ApiCoupon {
  id: string;
  code: string;
  title: string;
  description: string;
  type: CouponType;
  value: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  restaurantId: string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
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

export interface ApiOrderItem {
  itemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface ApiOrder {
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
  items: ApiOrderItem[];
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
  timeline: Array<{
    status: OrderStatus;
    timestamp: string;
    note: string;
    updatedBy: string;
  }>;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export interface ApiReservation {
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

export interface ApiReview {
  id: string;
  restaurantId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type RefundStatus =
  | 'requested'
  | 'approved'
  | 'processed'
  | 'rejected';

export interface ApiRefund {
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

export interface ApiSettlement {
  id: string;
  settlementCode: string;
  restaurantId: string;
  restaurantName: string;
  orderIds: string[];
  orderCount: number;
  grossOrderAmount: number;
  commissionAmount: number;
  netPayoutAmount: number;
  status: 'pending' | 'paid';
  payoutReference?: string;
  paidAt?: string;
  createdAt: string;
}

export interface PaymentGatewayStatus {
  razorpayConfigured: boolean;
  keyId: string | null;
  supportedMethods: PaymentMethod[];
}
