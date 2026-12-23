import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import type { CustomerOrder } from '../types/royal';

export function CartPage() {
  const {
    cartItems,
    subtotal,
    deliveryCharge,
    taxAmount,
    discountAmount,
    grandTotal,
    appliedCoupon,
    coupons,
    settings,
    updateCartQty,
    removeFromCart,
    applyCouponCode,
    removeCoupon,
    navigate,
  } = useRoyalApp();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleApply = (e: FormEvent) => {
    e.preventDefault();
    const res = applyCouponCode(couponInput);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
  };

  if (cartItems.length === 0) {
    return (
      <section className="max-w-xl mx-auto px-5 py-24 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-full border border-[#D6AD60]/40 bg-[#120F0C] flex items-center justify-center text-[#D6AD60]">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="font-display text-3xl uppercase tracking-[0.1em] text-[#F5EFE4]">
          Your Cart is Empty
        </h1>
        <p className="text-sm text-[#A89F91]">
          Explore {settings.name} dishes and add your favorites to begin ordering.
        </p>
        <button
          type="button"
          onClick={() => navigate('menu')}
          className="px-7 h-12 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-[0.18em] cursor-pointer"
        >
          Browse Menu
        </button>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div className="border-b border-[#D6AD60]/20 pb-5">
        <p className="font-script text-3xl text-[#D6AD60]">Ready to Feast?</p>
        <h1 className="font-display text-3xl sm:text-4xl tracking-[0.1em] uppercase text-[#F5EFE4]">
          Your Order Bag
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {cartItems.map(({ product, quantity }) => {
            const unit = product.discountPrice ?? product.price;
            return (
              <div
                key={product.id}
                className="gold-frame p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full sm:w-28 h-24 object-cover border border-[#D6AD60]/25 shrink-0"
                />
                <div className="flex-1 space-y-1">
                  <button
                    type="button"
                    onClick={() => navigate('food-detail', product.id)}
                    className="font-display text-base uppercase tracking-wider text-[#F5EFE4] hover:text-[#D6AD60] text-left cursor-pointer"
                  >
                    {product.name}
                  </button>
                  <p className="text-xs text-[#A89F91]">{product.categoryName}</p>
                  <p className="font-mono text-sm text-[#D6AD60]">₹{unit} each</p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="inline-flex items-center border border-[#D6AD60]/50 bg-[#080706]">
                    <button
                      type="button"
                      onClick={() => updateCartQty(product.id, quantity - 1)}
                      className="px-3 py-2 text-[#D6AD60] hover:bg-[#1C1813] cursor-pointer"
                      aria-label={`Decrease quantity of ${product.name}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 font-mono text-xs font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(product.id, quantity + 1)}
                      className="px-3 py-2 text-[#D6AD60] hover:bg-[#1C1813] cursor-pointer"
                      aria-label={`Increase quantity of ${product.name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="font-mono text-base font-semibold text-[#F5EFE4] tabular-nums min-w-[68px] text-right">
                    ₹{Math.round(unit * quantity * 100) / 100}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromCart(product.id)}
                    className="text-[#A89F91] hover:text-[#C94A4A] cursor-pointer"
                    aria-label={`Remove ${product.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4 gold-frame p-6 space-y-5">
          <h2 className="font-display text-lg uppercase tracking-[0.12em] text-[#D6AD60]">
            Order Summary
          </h2>

          <form onSubmit={handleApply} className="space-y-2">
            <div className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Coupon code"
                className="flex-1 h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs font-mono text-[#F5EFE4] placeholder:text-[#A89F91]/60 focus:outline-none focus:border-[#D6AD60]"
              />
              <button
                type="submit"
                className="px-4 h-10 border border-[#D6AD60] text-[#D6AD60] hover:bg-[#D6AD60] hover:text-[#080706] text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponMsg && (
              <p className={`text-[11px] ${couponMsg.ok ? 'text-[#2AA362]' : 'text-[#E06C6C]'}`}>
                {couponMsg.text}
              </p>
            )}
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs px-3 py-2 bg-[#D6AD60]/12 border border-[#D6AD60]/35">
                <span className="inline-flex items-center gap-1.5 text-[#D6AD60] font-mono">
                  <Tag className="w-3.5 h-3.5" /> {appliedCoupon.code}
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-[11px] text-[#A89F91] hover:text-white cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}
            {!appliedCoupon && coupons.filter((c) => c.isActive).length > 0 && (
              <p className="text-[11px] text-[#A89F91]">
                Available: {coupons.filter((c) => c.isActive).map((c) => c.code).join(', ')}
              </p>
            )}
          </form>

          <div className="space-y-2.5 text-sm border-t border-[#D6AD60]/20 pt-4">
            <div className="flex justify-between text-[#A89F91]">
              <span>Subtotal</span>
              <span className="font-mono text-[#F5EFE4] tabular-nums">₹{subtotal}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#2AA362]">
                <span>Coupon Discount</span>
                <span className="font-mono tabular-nums">-₹{discountAmount}</span>
              </div>
            )}
            <div className="flex justify-between text-[#A89F91]">
              <span>Delivery</span>
              <span className="font-mono text-[#F5EFE4] tabular-nums">
                {deliveryCharge === 0 ? 'Free' : `₹${deliveryCharge}`}
              </span>
            </div>
            <div className="flex justify-between text-[#A89F91]">
              <span>Tax ({settings.taxPercent}%)</span>
              <span className="font-mono text-[#F5EFE4] tabular-nums">₹{taxAmount}</span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-3 border-t border-[#D6AD60]/25">
              <span className="font-display uppercase tracking-wider text-[#F5EFE4]">Total</span>
              <span className="font-mono text-[#D6AD60] tabular-nums">₹{grandTotal}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('checkout')}
            className="w-full h-12 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </section>
  );
}

export function CheckoutPage() {
  const {
    user,
    profile,
    addresses,
    cartItems,
    subtotal,
    deliveryCharge,
    taxAmount,
    discountAmount,
    grandTotal,
    appliedCoupon,
    settings,
    placeCodOrder,
    navigate,
  } = useRoyalApp();

  const [customerName, setCustomerName] = useState(
    profile?.displayName || user?.displayName || '',
  );
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Unchahar');
  const [postalCode, setPostalCode] = useState('229404');
  const [instructions, setInstructions] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<CustomerOrder | null>(null);

  if (confirmed) {
    return (
      <section className="max-w-xl mx-auto px-5 py-20 text-center space-y-5">
        <div className="gold-frame p-10 space-y-5">
          <CheckCircle2 className="w-12 h-12 mx-auto text-[#D6AD60]" />
          <p className="font-script text-3xl text-[#D6AD60]">Order Confirmed</p>
          <h1 className="font-display text-2xl uppercase tracking-[0.1em] text-[#F5EFE4]">
            Order <span className="font-mono text-[#D6AD60]">{confirmed.orderNumber}</span>
          </h1>
          <p className="text-sm text-[#A89F91] leading-relaxed">
            Your Cash on Delivery order of{' '}
            <strong className="text-[#F5EFE4]">₹{confirmed.grandTotal}</strong> has been saved. Our
            kitchen will confirm it shortly.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('track-order', confirmed.id)}
              className="px-6 h-11 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-widest cursor-pointer"
            >
              Track Order Live
            </button>
            <button
              type="button"
              onClick={() => navigate('menu')}
              className="px-6 h-11 border border-[#D6AD60]/40 text-[#F5EFE4] text-xs uppercase tracking-widest cursor-pointer"
            >
              Order More
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-xl mx-auto px-5 py-24 text-center space-y-5">
        <h1 className="font-display text-3xl uppercase tracking-[0.1em] text-[#D6AD60]">
          Sign In to Checkout
        </h1>
        <p className="text-sm text-[#A89F91]">
          Please sign in so we can save your genuine order and send live kitchen tracking updates.
        </p>
        <button
          type="button"
          onClick={() => navigate('login')}
          className="px-7 h-12 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-[0.18em] cursor-pointer"
        >
          Sign In / Register
        </button>
      </section>
    );
  }

  if (profile?.isBlocked) {
    return (
      <section className="max-w-xl mx-auto px-5 py-24 text-center">
        <div className="gold-frame p-10 space-y-4 border-[#C94A4A]/60">
          <h1 className="font-display text-3xl uppercase tracking-[0.08em] text-[#F2B5B5]">
            Account Restricted
          </h1>
          <p className="text-sm text-[#A89F91] leading-relaxed">
            {profile.blockedReason
              ? `Ordering is currently disabled for your account: ${profile.blockedReason}`
              : 'Your account has been restricted by our administrator. Please contact us for help.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="px-6 h-11 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-widest cursor-pointer"
          >
            Contact Support
          </button>
        </div>
      </section>
    );
  }

  if (cartItems.length === 0) {
    return (
      <section className="max-w-xl mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl text-[#D6AD60]">Your cart is empty</h1>
        <button
          type="button"
          onClick={() => navigate('menu')}
          className="px-6 h-11 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-widest cursor-pointer"
        >
          Explore Menu
        </button>
      </section>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const order = await placeCodOrder({
        customerName,
        customerPhone,
        customerEmail,
        address,
        city,
        postalCode,
        instructions,
      });
      setConfirmed(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div className="border-b border-[#D6AD60]/20 pb-5">
        <p className="font-script text-3xl text-[#D6AD60]">Complete Your Order</p>
        <h1 className="font-display text-3xl sm:text-4xl tracking-[0.1em] uppercase text-[#F5EFE4]">
          Checkout
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 gold-frame p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-lg uppercase tracking-[0.12em] text-[#D6AD60]">
            Delivery Details
          </h2>

          {addresses.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {addresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => {
                    setCustomerName(addr.recipientName);
                    setCustomerPhone(addr.phone);
                    setAddress(addr.street);
                    setCity(addr.city);
                    setPostalCode(addr.postalCode);
                  }}
                  className="px-3 py-1.5 text-xs border border-[#D6AD60]/40 bg-[#080706] text-[#D6AD60] hover:bg-[#D6AD60] hover:text-[#080706] cursor-pointer"
                >
                  Use {addr.label}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div className="p-3.5 border border-[#C94A4A]/50 bg-[#2A1414] text-xs text-[#F2B5B5]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="Full Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="h-11 px-3.5 bg-[#080706] border border-[#D6AD60]/30 text-sm text-[#F5EFE4] focus:outline-none focus:border-[#D6AD60]"
            />
            <input
              required
              type="tel"
              placeholder="Mobile Number"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="h-11 px-3.5 bg-[#080706] border border-[#D6AD60]/30 text-sm text-[#F5EFE4] focus:outline-none focus:border-[#D6AD60]"
            />
          </div>

          <input
            type="email"
            placeholder="Email (optional)"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            className="w-full h-11 px-3.5 bg-[#080706] border border-[#D6AD60]/30 text-sm text-[#F5EFE4] focus:outline-none focus:border-[#D6AD60]"
          />

          <input
            required
            placeholder="Full Delivery Address & Landmark"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full h-11 px-3.5 bg-[#080706] border border-[#D6AD60]/30 text-sm text-[#F5EFE4] focus:outline-none focus:border-[#D6AD60]"
          />

          <div className="grid grid-cols-2 gap-4">
            <input
              required
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-11 px-3.5 bg-[#080706] border border-[#D6AD60]/30 text-sm text-[#F5EFE4] focus:outline-none focus:border-[#D6AD60]"
            />
            <input
              required
              placeholder="Postal Code"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="h-11 px-3.5 bg-[#080706] border border-[#D6AD60]/30 text-sm text-[#F5EFE4] focus:outline-none focus:border-[#D6AD60]"
            />
          </div>

          <textarea
            rows={2}
            placeholder="Cooking or delivery instructions (optional)"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="w-full p-3.5 bg-[#080706] border border-[#D6AD60]/30 text-sm text-[#F5EFE4] focus:outline-none focus:border-[#D6AD60]"
          />

          <div className="space-y-3 pt-2">
            <h3 className="font-display text-sm uppercase tracking-[0.14em] text-[#D6AD60]">
              Payment Method
            </h3>
            <div className="p-4 border border-[#D6AD60] bg-[#D6AD60]/10 flex items-center gap-3">
              <Banknote className="w-5 h-5 text-[#D6AD60]" />
              <div>
                <p className="text-sm font-semibold text-[#F5EFE4]">Cash on Delivery (COD)</p>
                <p className="text-xs text-[#A89F91]">Pay in cash or UPI upon delivery.</p>
              </div>
            </div>
            <div className="p-4 border border-[#D6AD60]/20 bg-[#0D0B09] opacity-60 flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-[#A89F91]" />
              <div>
                <p className="text-sm font-medium text-[#F5EFE4]">
                  Online Payment (Coming Soon)
                </p>
                <p className="text-xs text-[#A89F91]">
                  Cards &amp; live gateway integration planned for an upcoming release.
                </p>
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 gold-frame p-6 space-y-4">
          <h2 className="font-display text-lg uppercase tracking-[0.12em] text-[#D6AD60]">
            Final Summary
          </h2>
          <div className="divide-y divide-[#D6AD60]/15 text-xs">
            {cartItems.map(({ product, quantity }) => (
              <div key={product.id} className="py-2.5 flex justify-between gap-2">
                <span className="text-[#F5EFE4]/85">
                  {quantity}× {product.name}
                </span>
                <span className="font-mono text-[#D6AD60]">
                  ₹{Math.round((product.discountPrice ?? product.price) * quantity * 100) / 100}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-[#D6AD60]/20 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#A89F91]">
              <span>Subtotal</span>
              <span className="font-mono text-[#F5EFE4]">₹{subtotal}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#2AA362]">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span className="font-mono">-₹{discountAmount}</span>
              </div>
            )}
            <div className="flex justify-between text-[#A89F91]">
              <span>Delivery</span>
              <span className="font-mono text-[#F5EFE4]">
                {deliveryCharge === 0 ? 'Free' : `₹${deliveryCharge}`}
              </span>
            </div>
            <div className="flex justify-between text-[#A89F91]">
              <span>Tax ({settings.taxPercent}%)</span>
              <span className="font-mono text-[#F5EFE4]">₹{taxAmount}</span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-3 border-t border-[#D6AD60]/25">
              <span className="font-display uppercase text-[#F5EFE4]">Grand Total</span>
              <span className="font-mono text-[#D6AD60]">₹{grandTotal}</span>
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full h-12 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-[0.18em] cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Placing Order...' : `Place COD Order · ₹${grandTotal}`}
          </button>
        </aside>
      </form>
    </section>
  );
}
