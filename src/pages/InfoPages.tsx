import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  HelpCircle,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import { FAQ_ITEMS, ROYAL_HERO_IMAGE, ROYAL_IMAGES } from '../data/royalSeed';
import type { SupportRequestCategory } from '../types/royal';

export function OffersPage() {
  const { coupons, applyCouponCode, navigate, notify, contentBlocks } = useRoyalApp();
  const activeCoupons = coupons.filter((c) => c.isActive);
  const offersHead = contentBlocks.offers_headline;

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      notify(`Coupon code ${code} copied.`, 'success');
    } catch {
      notify(`Copy code manually: ${code}`, 'info');
    }
  };

  const handleApply = (code: string) => {
    const res = applyCouponCode(code);
    if (!res.ok) notify(res.message, 'info');
    else navigate('cart');
  };

  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-10">
      <div className="text-center border-b border-[#F5B700]/20 pb-8 space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B700]">Exclusive Privileges</p>
        <h1 className="font-poster text-4xl sm:text-5xl font-extrabold uppercase text-[#FAF3E6]">
          {offersHead?.isActive ? offersHead.title : 'Offers & Coupons'}
        </h1>
        {offersHead?.isActive && offersHead.body && (
          <p className="text-xs sm:text-sm text-[#FAF3E6]/72 max-w-xl mx-auto pt-1">{offersHead.body}</p>
        )}
      </div>

      {activeCoupons.length === 0 ? (
        <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-12 text-center space-y-3">
          <Tag className="w-8 h-8 mx-auto text-[#F5B700]" />
          <h2 className="font-poster text-2xl font-bold uppercase text-[#FAF3E6]">No Active Offers Right Now</h2>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeCoupons.map((coupon) => (
            <div key={coupon.id} className="rounded-2xl border border-[#F5B700]/25 bg-[#2C0B12] p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#F5B700]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{coupon.discountPercent}% Off</span>
                </div>
                <h2 className="font-poster text-2xl font-bold uppercase text-[#FAF3E6]">
                  {coupon.title}
                </h2>
                <p className="text-xs text-[#FAF3E6]/72 leading-relaxed">{coupon.description}</p>
                <div className="text-[11px] text-[#FAF3E6]/70 space-y-0.5">
                  <p>Minimum Order: ₹{coupon.minOrderAmount}</p>
                  {coupon.maxDiscount && <p>Maximum Discount: ₹{coupon.maxDiscount}</p>}
                  {coupon.expiresAt && <p>Valid Until: {coupon.expiresAt}</p>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#FAF3E6]/15">
                <span className="px-3.5 py-2 rounded-lg border border-dashed border-[#F5B700] font-mono text-sm font-semibold tracking-wider text-[#F5B700]">
                  {coupon.code}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(coupon.code)}
                  className="px-3.5 py-2 rounded-lg border border-[#FAF3E6]/25 text-xs text-[#FAF3E6] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
                <button
                  type="button"
                  onClick={() => handleApply(coupon.code)}
                  className="ml-auto px-4 py-2 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function AboutPage() {
  const { navigate, settings, contentBlocks } = useRoyalApp();
  const aboutBlock = contentBlocks.about_story;
  return (
    <div className="bg-[#160508] text-[#FAF3E6]">
      <section className="relative overflow-hidden border-b border-[#F5B700]/20">
        <img
          src={ROYAL_HERO_IMAGE}
          alt={settings.name}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#160508] via-[#160508]/85 to-transparent" />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-24 space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B700]">Our Heritage</p>
          <h1 className="font-poster text-4xl sm:text-6xl font-extrabold uppercase max-w-2xl leading-tight">
            About {settings.name}
          </h1>
          <p className="text-sm text-[#FAF3E6]/78 max-w-xl leading-relaxed">
            {aboutBlock?.isActive && aboutBlock.body
              ? aboutBlock.body
              : `${settings.name} serves families, yatris, and Lucknow–Prayagraj highway travelers with 100% pure vegetarian South Indian, Chinese, snacks & chaat, beverages, and North Indian meals — open 24 hours a day.`}
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-6 space-y-5">
          <h2 className="font-poster text-3xl font-bold uppercase text-[#F5B700]">
            {aboutBlock?.isActive && aboutBlock.title ? aboutBlock.title : '24 Hours. Pure Vegetarian.'}
          </h2>
          <p className="text-sm text-[#FAF3E6]/78 leading-relaxed">
            Located at {settings.address}, guests appreciate our air-conditioned family dining hall, clean washrooms, generous portions, and round-the-clock hospitality.
          </p>
          <button
            type="button"
            onClick={() => navigate((aboutBlock?.isActive && aboutBlock.ctaRoute) || 'menu')}
            className="px-7 h-12 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
          >
            {(aboutBlock?.isActive && aboutBlock.ctaLabel) || 'Explore Menu'}
          </button>
        </div>
        <div className="md:col-span-6 grid grid-cols-2 gap-4">
          <img src={ROYAL_IMAGES.realDiningModern} alt="AC Family Dining Hall" className="w-full aspect-[4/5] object-cover rounded-2xl border border-[#F5B700]/25" />
          <img src={ROYAL_IMAGES.realJalebiLive} alt="Live Jalebi Station" className="w-full aspect-[4/5] object-cover rounded-2xl border border-[#F5B700]/25 mt-8" />
        </div>
      </section>
    </div>
  );
}

const SUPPORT_CATEGORIES: { value: SupportRequestCategory; label: string }[] = [
  { value: 'general', label: 'General Inquiry' },
  { value: 'complaint', label: 'Order Complaint Assistance' },
  { value: 'refund', label: 'Refund Request Assistance' },
  { value: 'deletion', label: 'Account Deletion Assistance' },
  { value: 'privacy', label: 'Privacy / Data Correction Request' },
];

export function ContactPage() {
  const { settings, user, profile, submitSupportRequest, navigate } = useRoyalApp();
  const [name, setName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [category, setCategory] = useState<SupportRequestCategory>('general');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false); // Unticked by default for DPDP compliance
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const waDigits = (settings.whatsappNumber || '').replace(/[^\d]/g, '');
  const hasWhatsapp = waDigits.length >= 10;
  const hasEmail = Boolean(settings.email && settings.email.includes('@'));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSent(false);
    if (!consent) {
      setError('Please tick the privacy consent checkbox before submitting your request.');
      return;
    }
    setBusy(true);
    try {
      await submitSupportRequest({
        name,
        phone,
        email,
        category,
        orderNumber,
        message,
        consentAccepted: consent,
      });
      setMessage('');
      setOrderNumber('');
      setConsent(false);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-10">
      <div className="text-center border-b border-[#F5B700]/20 pb-8 space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B700]">Customer Support Desk</p>
        <h1 className="font-poster text-4xl sm:text-5xl font-extrabold uppercase text-[#FAF3E6]">
          Contact &amp; Support
        </h1>
        <p className="text-xs sm:text-sm text-[#FAF3E6]/72 max-w-xl mx-auto">
          Order complaints, refund review requests, account deletion assistance, and privacy/data correction queries.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-7 space-y-5 text-xs">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#F5B700] mt-0.5 shrink-0" />
              <div>
                <p className="font-bold uppercase tracking-wider text-[#F5B700]">Address</p>
                <p className="text-[#FAF3E6]/85 mt-1 leading-relaxed">{settings.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#F5B700] mt-0.5 shrink-0" />
              <div>
                <p className="font-bold uppercase tracking-wider text-[#F5B700]">Phone Support</p>
                <p className="text-[#FAF3E6]/85 mt-1">{settings.phone}</p>
              </div>
            </div>
            {hasEmail && (
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#F5B700] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold uppercase tracking-wider text-[#F5B700]">Email Support</p>
                  <a href={`mailto:${settings.email}`} className="text-[#FAF3E6]/85 hover:text-[#F5B700] mt-1 inline-block">
                    {settings.email}
                  </a>
                </div>
              </div>
            )}
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#F5B700] mt-0.5 shrink-0" />
              <div>
                <p className="font-bold uppercase tracking-wider text-[#F5B700]">Opening Hours</p>
                <p className="text-[#FAF3E6]/85 mt-1">{settings.openingHours}</p>
              </div>
            </div>

            {hasWhatsapp && (
              <a
                href={`https://wa.me/${waDigits}?text=${encodeURIComponent(`Hello ${settings.name}, I need customer support assistance.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 rounded-xl bg-[#25D366] hover:bg-[#20BA5A] text-[#082B15] text-xs font-bold inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp Support
              </a>
            )}
          </div>

          <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-3 text-xs">
            <p className="font-bold uppercase tracking-wider text-[#F5B700] inline-flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" /> Quick Legal &amp; Account Links
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => navigate('grievance-policy')} className="px-3 py-1.5 rounded-lg bg-[#160508] border border-[#FAF3E6]/20 hover:border-[#F5B700] cursor-pointer">
                Grievance Officer
              </button>
              <button type="button" onClick={() => navigate('refund-policy')} className="px-3 py-1.5 rounded-lg bg-[#160508] border border-[#FAF3E6]/20 hover:border-[#F5B700] cursor-pointer">
                Refund Policy
              </button>
              <button type="button" onClick={() => navigate('account-deletion-policy')} className="px-3 py-1.5 rounded-lg bg-[#160508] border border-[#FAF3E6]/20 hover:border-[#F5B700] cursor-pointer">
                Account Deletion Help
              </button>
              <button type="button" onClick={() => navigate('profile')} className="px-3 py-1.5 rounded-lg bg-[#160508] border border-[#FAF3E6]/20 hover:border-[#F5B700] cursor-pointer">
                My Account
              </button>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-7 space-y-4">
          <h2 className="font-poster text-2xl font-bold uppercase text-[#F5B700]">
            Submit Support / Complaint / Refund Request
          </h2>

          {sent && (
            <div className="p-4 rounded-xl border border-[#2AA362]/50 bg-[#103828]/50 text-xs text-[#9CEBC6] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Your support request has been recorded securely. Our team will respond as soon as possible.</span>
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-xl border border-[#F87171]/55 bg-[#3B1018] text-xs text-[#FECACA]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className="h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]" />
            <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number" className="h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address (optional)" className="h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]" />
            <input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="Order Number (optional)" className="h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]" />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-[#FAF3E6]/70">Request Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportRequestCategory)}
              className="w-full h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]"
            >
              {SUPPORT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your order issue, refund question, account deletion help, or privacy request..."
            className="w-full rounded-xl p-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]"
          />

          {/* Unticked DPDP consent checkbox */}
          <label className="flex items-start gap-2.5 text-[11px] text-[#FAF3E6]/82 leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-[#F5B700] shrink-0"
            />
            <span>
              I consent to Batohi Dhaba using the details submitted above solely to review and respond to this support/grievance request, as explained in the{' '}
              <button
                type="button"
                onClick={() => navigate('privacy')}
                className="text-[#F5B700] underline cursor-pointer"
              >
                Privacy Policy
              </button>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={busy || !consent}
            className="px-7 h-12 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> {busy ? 'Submitting...' : 'Submit Support Request'}
          </button>
        </form>
      </div>
    </section>
  );
}

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div className="text-center border-b border-[#F5B700]/20 pb-6 space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B700]">Guest Support</p>
        <h1 className="font-poster text-4xl font-extrabold uppercase text-[#FAF3E6]">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] divide-y divide-[#FAF3E6]/12">
        {FAQ_ITEMS.map((item, idx) => {
          const open = openIndex === idx;
          return (
            <div key={item.question}>
              <button
                type="button"
                onClick={() => setOpenIndex(open ? null : idx)}
                className="w-full py-5 px-6 flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="font-semibold text-sm text-[#FAF3E6]">{item.question}</span>
                <ChevronDown className={`w-4 h-4 text-[#F5B700] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && <div className="px-6 pb-5 text-xs text-[#FAF3E6]/75 leading-relaxed">{item.answer}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
