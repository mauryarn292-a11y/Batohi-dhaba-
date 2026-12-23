import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  MessageCircle,
  Minus,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../lib/api';
import type {
  ApiCoupon,
  ApiOrder,
  OrderServiceType,
  PaymentGatewayStatus,
  PaymentMethod,
} from '../types/platform';

interface CheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
  onOpenInvoice: (order: ApiOrder) => void;
  onOrderPlaced: () => void;
}

const SERVICE_OPTIONS: Array<{ id: OrderServiceType; label: string }> = [
  { id: 'delivery', label: 'Delivery' },
  { id: 'takeout', label: 'Takeout' },
  { id: 'dine_in', label: 'Dine-in' },
  { id: 'drive_through', label: 'Drive-through' },
];

export function CheckoutDrawer({
  isOpen,
  onClose,
  onRequireAuth,
  onOpenInvoice,
  onOrderPlaced,
}: CheckoutDrawerProps) {
  const { user } = useAuth();
  const {
    restaurantId,
    restaurantName,
    restaurantPhone,
    gstRatePercent,
    items,
    pricedSubtotal,
    hasUnpriced,
    addItem,
    decrementItem,
    clearCart,
  } = useCart();

  const [serviceType, setServiceType] = useState<OrderServiceType>('takeout');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PAY_AT_COUNTER');
  const [paymentStatus, setPaymentStatus] = useState<PaymentGatewayStatus>({
    razorpayConfigured: false,
    keyId: null,
    supportedMethods: ['COD', 'PAY_AT_COUNTER'],
  });
  const [publicCoupons, setPublicCoupons] = useState<ApiCoupon[]>([]);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<ApiOrder | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (user?.phone && !customerPhone) setCustomerPhone(user.phone);
    void apiRequest<PaymentGatewayStatus>('/api/payments/status')
      .then(setPaymentStatus)
      .catch(() => undefined);
    if (restaurantId) {
      void apiRequest<{ coupons: ApiCoupon[] }>(
        `/api/coupons/public?restaurantId=${encodeURIComponent(restaurantId)}`,
      )
        .then((res) => setPublicCoupons(res.coupons))
        .catch(() => setPublicCoupons([]));
    }
  }, [isOpen, user, restaurantId, customerPhone]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const entries = Object.values(items);
  const canPlaceOnlineOrder = entries.length > 0 && !hasUnpriced && Boolean(restaurantId);
  const discountAmount = appliedCoupon?.discount ?? 0;
  const taxableAmount = Math.max(0, pricedSubtotal - discountAmount);
  const cgst = Math.round(taxableAmount * (gstRatePercent / 2 / 100) * 100) / 100;
  const sgst = Math.round(taxableAmount * (gstRatePercent / 2 / 100) * 100) / 100;
  const deliveryFee = serviceType === 'delivery' && pricedSubtotal > 0 ? 40 : 0;
  const grandTotal = Math.round(taxableAmount + cgst + sgst + deliveryFee);

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code || !restaurantId) return;
    setCouponError('');
    try {
      const res = await apiRequest<{
        coupon: { code: string };
        discountAmount: number;
      }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({
          code,
          restaurantId,
          subtotal: pricedSubtotal,
        }),
      });
      setAppliedCoupon({ code: res.coupon.code, discount: res.discountAmount });
      setCouponInput(res.coupon.code);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon.');
    }
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!restaurantId) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: ApiOrder }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          restaurantId,
          serviceType,
          paymentMethod,
          deliveryAddress: serviceType === 'delivery' ? deliveryAddress : '',
          customerPhone: customerPhone || user.phone,
          notes,
          couponCode: appliedCoupon?.code || '',
          items: entries.map((e) => ({
            itemId: e.item.id,
            quantity: e.quantity,
          })),
        }),
      });
      setPlacedOrder(res.order);
      setAppliedCoupon(null);
      setCouponInput('');
      clearCart();
      onOrderPlaced();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order could not be placed.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappListUrl = `https://wa.me/${(restaurantPhone || '919936450077').replace(/[^\d]/g, '')}?text=${encodeURIComponent(
    [
      `Namaste ${restaurantName || 'Batohi Dhaba'},`,
      `I would like to inquire for *${serviceType.replace('_', ' ')}*:`,
      '',
      ...entries.map((e) =>
        e.item.price !== null
          ? `• ${e.quantity} × ${e.item.name} (₹${e.item.price * e.quantity})`
          : `• ${e.quantity} × ${e.item.name} (Confirm price)`,
      ),
      pricedSubtotal > 0 ? `\nEstimated total (incl. GST): ₹${grandTotal}` : '',
      notes.trim() ? `\nNote: ${notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  )}`;

  const orderWaHref = placedOrder
    ? `https://wa.me/${(restaurantPhone || '919936450077').replace(/[^\d]/g, '')}?text=${encodeURIComponent(
        `Namaste ${placedOrder.restaurantName},\nOrder *${placedOrder.orderNumber}* (${placedOrder.serviceType.replace('_', ' ')})\nTotal: ₹${placedOrder.grandTotal} (${placedOrder.paymentMethod} - ${placedOrder.paymentStatus})\nCustomer: ${placedOrder.customerName} (${placedOrder.customerPhone})`,
      )}`
    : '#';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-heading"
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md bg-surface h-full flex flex-col border-l border-line-gold">
        <div className="px-6 py-5 border-b border-line flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="checkout-heading"
              className="font-display text-xl font-semibold text-ink truncate"
            >
              {placedOrder ? 'Order Confirmed' : 'Cart & Checkout'}
            </h2>
            {restaurantName && !placedOrder && (
              <p className="text-xs text-gold mt-0.5 truncate">{restaurantName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setPlacedOrder(null);
              onClose();
            }}
            aria-label="Close checkout"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-line-gold text-muted hover:text-gold shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {placedOrder ? (
            <div className="py-6 space-y-5 text-center">
              <CheckCircle2 className="w-14 h-14 text-gold mx-auto" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-display text-2xl font-semibold text-ink">
                  {placedOrder.orderNumber}
                </p>
                <p className="text-xs text-muted tabular-nums">
                  Invoice: {placedOrder.invoiceNumber} · Status: {placedOrder.status.toUpperCase()}
                </p>
                <p className="text-sm text-ink pt-1">
                  Grand Total:{' '}
                  <strong className="text-gold tabular-nums">
                    ₹{placedOrder.grandTotal}
                  </strong>{' '}
                  <span className="text-xs text-muted">
                    ({placedOrder.paymentMethod} · {placedOrder.paymentStatus})
                  </span>
                </p>
              </div>

              <p className="text-xs text-muted leading-relaxed">
                Track real status updates from your Customer Dashboard as the
                restaurant confirms, prepares, and dispatches your order.
              </p>

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenInvoice(placedOrder)}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full cursor-pointer"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  View / Print GST Invoice
                </button>
                <a
                  href={orderWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-ink border border-line-gold bg-canvas hover:border-gold rounded-full"
                >
                  <MessageCircle className="w-4 h-4 text-gold" aria-hidden="true" />
                  Notify Restaurant on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setPlacedOrder(null);
                    onClose();
                  }}
                  className="text-xs text-muted hover:text-gold py-2 cursor-pointer"
                >
                  Close &amp; Continue Browsing
                </button>
              </div>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-display text-lg font-medium text-ink">
                Your cart is empty
              </p>
              <p className="text-sm text-muted max-w-xs mx-auto">
                Tap the gold + button next to any dish from Batohi Dhaba or
                another partner restaurant to build your order.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                {SERVICE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setServiceType(opt.id)}
                    className={`px-3 py-2 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                      serviceType === opt.id
                        ? 'bg-gold text-gold-ink border-gold'
                        : 'bg-canvas text-ink border-line hover:border-line-gold'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <ul className="divide-y divide-line border-y border-line">
                {entries.map(({ item, quantity }) => (
                  <li
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted tabular-nums mt-0.5">
                        {item.price !== null
                          ? `₹${item.price} × ${quantity} = ₹${item.price * quantity}`
                          : 'Price confirmed on menu (WhatsApp inquiry)'}
                      </p>
                    </div>
                    <div className="inline-flex items-center border border-gold/45 rounded-full bg-gold-soft shrink-0">
                      <button
                        type="button"
                        onClick={() => decrementItem(item.id)}
                        aria-label={`Remove one ${item.name}`}
                        className="px-2 py-1.5 text-gold hover:bg-gold/15 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="px-2 text-xs font-semibold text-ink tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          addItem(
                            {
                              id: restaurantId!,
                              name: restaurantName,
                              whatsapp: restaurantPhone,
                              gstRatePercent,
                            } as never,
                            item,
                          )
                        }
                        aria-label={`Add one more ${item.name}`}
                        className="px-2 py-1.5 text-gold hover:bg-gold/15 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {hasUnpriced && (
                <div className="p-3.5 rounded-xl bg-gold-soft border border-gold/40 text-xs text-ink/90 leading-relaxed">
                  Some items in your cart do not have a fixed printed rate yet.
                  Send this list directly on WhatsApp to confirm pricing, or
                  remove unpriced items to complete online checkout.
                </div>
              )}

              {canPlaceOnlineOrder && (
                <>
                  <div className="space-y-2">
                    <label
                      htmlFor="coupon-input"
                      className="text-xs font-medium text-muted flex items-center gap-1.5"
                    >
                      <Tag className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                      Apply Coupon Code
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="coupon-input"
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code"
                        className="flex-1 h-10 px-3.5 rounded-full border border-line-gold bg-canvas text-xs text-ink focus:border-gold focus:outline-none uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => void handleApplyCoupon()}
                        className="px-4 h-10 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-xs text-red-600">{couponError}</p>
                    )}
                    {appliedCoupon && (
                      <p className="text-xs text-gold">
                        Applied {appliedCoupon.code} (-₹{appliedCoupon.discount})
                      </p>
                    )}
                    {publicCoupons.length > 0 && !appliedCoupon && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {publicCoupons.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => void handleApplyCoupon(c.code)}
                            className="text-[11px] px-2.5 py-1 rounded-full border border-line-gold text-gold hover:bg-gold-soft cursor-pointer"
                          >
                            {c.code} · {c.type === 'percentage' ? `${c.value}% off` : `₹${c.value} off`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label htmlFor="co-phone" className="block text-xs font-medium text-muted">
                        Contact Phone
                      </label>
                      <input
                        id="co-phone"
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-xs text-ink focus:border-gold focus:outline-none tabular-nums"
                      />
                    </div>

                    {serviceType === 'delivery' && (
                      <div className="space-y-1">
                        <label htmlFor="co-address" className="block text-xs font-medium text-muted">
                          Delivery Address
                        </label>
                        <textarea
                          id="co-address"
                          rows={2}
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Full street address, landmark, pincode"
                          className="w-full px-3.5 py-2 rounded-xl border border-line-gold bg-canvas text-xs text-ink focus:border-gold focus:outline-none resize-none"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                        Payment Method
                      </p>
                      <div className="space-y-2">
                        <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-line-gold bg-canvas text-xs cursor-pointer">
                          <input
                            type="radio"
                            name="pay-method"
                            checked={paymentMethod === 'PAY_AT_COUNTER'}
                            onChange={() => setPaymentMethod('PAY_AT_COUNTER')}
                            className="accent-gold"
                          />
                          <span>Pay at Restaurant / Pickup</span>
                        </label>
                        <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-line-gold bg-canvas text-xs cursor-pointer">
                          <input
                            type="radio"
                            name="pay-method"
                            checked={paymentMethod === 'COD'}
                            onChange={() => setPaymentMethod('COD')}
                            className="accent-gold"
                          />
                          <span>Cash on Delivery</span>
                        </label>
                        <label
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs ${
                            paymentStatus.razorpayConfigured
                              ? 'border-line-gold bg-canvas cursor-pointer'
                              : 'border-line bg-canvas/50 opacity-65 cursor-not-allowed'
                          }`}
                        >
                          <input
                            type="radio"
                            name="pay-method"
                            disabled={!paymentStatus.razorpayConfigured}
                            checked={paymentMethod === 'RAZORPAY'}
                            onChange={() => setPaymentMethod('RAZORPAY')}
                            className="accent-gold mt-0.5"
                          />
                          <div>
                            <p className="font-medium text-ink">Online Payment (Razorpay)</p>
                            {!paymentStatus.razorpayConfigured && (
                              <p className="text-[11px] text-muted mt-0.5">
                                Gateway credentials not configured yet — select COD or Pay at Restaurant.
                              </p>
                            )}
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label htmlFor="co-note" className="block text-xs font-medium text-muted">
                  Notes (optional)
                </label>
                <input
                  id="co-note"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Less spicy, arrival time, packaging request"
                  className="w-full h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-xs text-ink focus:border-gold focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    setAppliedCoupon(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-gold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Clear cart
                </button>
              </div>
            </>
          )}
        </div>

        {!placedOrder && entries.length > 0 && (
          <div className="p-6 border-t border-line bg-canvas space-y-3">
            {pricedSubtotal > 0 && (
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₹{pricedSubtotal}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-gold">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span className="tabular-nums">-₹{discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted">
                  <span>CGST ({gstRatePercent / 2}%) + SGST ({gstRatePercent / 2}%)</span>
                  <span className="tabular-nums">₹{(cgst + sgst).toFixed(2)}</span>
                </div>
                {deliveryFee > 0 && (
                  <div className="flex justify-between text-muted">
                    <span>Delivery Fee</span>
                    <span className="tabular-nums">₹{deliveryFee}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-line text-base font-display font-semibold text-ink">
                  <span>Grand Total</span>
                  <span className="text-gold tabular-nums">₹{grandTotal}</span>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {error}
              </p>
            )}

            {canPlaceOnlineOrder && user ? (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handlePlaceOrder()}
                  className="w-full py-3.5 text-sm font-semibold text-gold-ink bg-gold hover:bg-gold-hover disabled:opacity-60 rounded-full transition-colors cursor-pointer"
                >
                  {submitting ? 'Placing Order...' : `Place Order · ₹${grandTotal}`}
                </button>
                <a
                  href={whatsappListUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 text-xs font-semibold text-ink border border-line-gold bg-surface hover:border-gold rounded-full transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-gold" aria-hidden="true" />
                  Send Order List on WhatsApp
                </a>
              </>
            ) : (
              <a
                href={whatsappListUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 text-sm font-bold uppercase tracking-[0.04em] text-gold-ink bg-gold hover:bg-gold-hover rounded-full transition-colors tabular-nums"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                {canPlaceOnlineOrder
                  ? `Order on WhatsApp · ₹${grandTotal}`
                  : 'Send Order List on WhatsApp'}
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
