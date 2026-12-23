import { useState, type FormEvent } from 'react';
import { Clock, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import { POLICY_FOOTER_LINKS } from '../data/policyDefaults';
import { RoyalBrandMark } from './RoyalBrandMark';

export function RoyalFooter() {
  const { navigate, settings, notify, contentBlocks } = useRoyalApp();
  const [email, setEmail] = useState('');
  const footerNotice = contentBlocks.footer_notice;

  const waDigits = (settings.whatsappNumber || '').replace(/[^\d]/g, '');
  const hasWhatsapp = waDigits.length >= 10;
  const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Hello ${settings.name}, I would like to enquire about your menu and orders.`,
  )}`;

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    notify(`Thank you! ${email.trim()} noted for ${settings.name} offers.`, 'success');
    setEmail('');
  };

  return (
    <footer className="bg-[#8B0D22] text-[#FAF3E6]">
      {/* Bold Editorial Hero Callout */}
      <div className="border-b border-[#FAF3E6]/18">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#F5B700]">
              Sawaiya Hasan · Lucknow–Prayagraj Hwy · Open 24 Hours
            </p>
            <h2 className="font-poster font-extrabold uppercase tracking-tight text-5xl sm:text-6xl lg:text-[76px] leading-[0.92]">
              Let&apos;s Feast Together.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('menu')}
              className="h-12 px-6 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-sm font-bold cursor-pointer"
            >
              Order Full Menu
            </button>
            {hasWhatsapp && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-12 px-5 rounded-xl border border-[#FAF3E6]/40 hover:border-[#F5B700] text-[#FAF3E6] text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4 text-[#F5B700]" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="lg:col-span-3 space-y-4">
          <RoyalBrandMark inverted />
          <p className="text-xs text-[#FAF3E6]/82 leading-relaxed max-w-xs">
            {settings.tagline}. Serving families, yatris, and highway travelers with fresh pure vegetarian food day and night.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {hasWhatsapp && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-9 h-9 rounded-full border border-[#F5B700]/50 inline-flex items-center justify-center text-[#F5B700] hover:bg-[#F5B700] hover:text-[#1D0F0E] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            )}
            {settings.socialInstagram && /^https?:\/\//i.test(settings.socialInstagram) ? (
              <a
                href={settings.socialInstagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full border border-[#F5B700]/50 inline-flex items-center justify-center text-[#F5B700] hover:bg-[#F5B700] hover:text-[#1D0F0E] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => navigate('contact')}
                aria-label="Instagram & Social"
                className="w-9 h-9 rounded-full border border-[#F5B700]/50 inline-flex items-center justify-center text-[#F5B700] hover:bg-[#F5B700] hover:text-[#1D0F0E] transition-colors cursor-pointer"
              >
                <Instagram className="w-4 h-4" />
              </button>
            )}
            {settings.socialFacebook && /^https?:\/\//i.test(settings.socialFacebook) && (
              <a
                href={settings.socialFacebook}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 h-9 rounded-full border border-[#F5B700]/50 inline-flex items-center text-[10px] font-bold text-[#F5B700] hover:bg-[#F5B700] hover:text-[#1D0F0E] transition-colors"
              >
                FB
              </a>
            )}
            {settings.socialYoutube && /^https?:\/\//i.test(settings.socialYoutube) && (
              <a
                href={settings.socialYoutube}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 h-9 rounded-full border border-[#F5B700]/50 inline-flex items-center text-[10px] font-bold text-[#F5B700] hover:bg-[#F5B700] hover:text-[#1D0F0E] transition-colors"
              >
                YT
              </a>
            )}
          </div>
        </div>

        {/* Customer Support */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5B700]">
            Customer Support
          </h3>
          <ul className="space-y-2 text-xs text-[#FAF3E6]/85">
            <li><button type="button" onClick={() => navigate('contact')} className="hover:text-[#F5B700] cursor-pointer">Contact Us</button></li>
            <li><button type="button" onClick={() => navigate('faq')} className="hover:text-[#F5B700] cursor-pointer">FAQ</button></li>
            <li><button type="button" onClick={() => navigate('profile')} className="hover:text-[#F5B700] cursor-pointer">My Account</button></li>
            <li><button type="button" onClick={() => navigate('orders')} className="hover:text-[#F5B700] cursor-pointer">Track Order</button></li>
            <li><button type="button" onClick={() => navigate('wishlist')} className="hover:text-[#F5B700] cursor-pointer">Saved Wishlist</button></li>
            <li>
              <a
                href={
                  settings.googleMapsUrl && /^https?:\/\//i.test(settings.googleMapsUrl)
                    ? settings.googleMapsUrl
                    : 'https://www.google.com/maps/search/?api=1&query=Batohi+Dhaba+Sawaiya+Hasan+Lucknow+Prayagraj+Hwy+Unchahar+Raebareli+229404'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F5B700]"
              >
                Google Maps
              </a>
            </li>
          </ul>
        </div>

        {/* Legal & Policies (All 12 pages) */}
        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5B700]">
            Legal &amp; Policies
          </h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#FAF3E6]/85">
            {POLICY_FOOTER_LINKS.map((item) => (
              <li key={item.route}>
                <button
                  type="button"
                  onClick={() => navigate(item.route)}
                  className="text-left hover:text-[#F5B700] cursor-pointer leading-snug"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact Us */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5B700]">Visit Us</h3>
          <ul className="space-y-2.5 text-xs text-[#FAF3E6]/85">
            <li className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#F5B700] mt-0.5 shrink-0" />
              <span className="leading-relaxed">{settings.address}</span>
            </li>
            <li className="flex items-center gap-2 tabular-nums">
              <Phone className="w-3.5 h-3.5 text-[#F5B700] shrink-0" />
              <span>{settings.phone}</span>
            </li>
            {settings.email && (
              <li className="flex items-center gap-2 break-all">
                <Mail className="w-3.5 h-3.5 text-[#F5B700] shrink-0" />
                <span>{settings.email}</span>
              </li>
            )}
            <li className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#F5B700] shrink-0" />
              <span>{settings.openingHours}</span>
            </li>
          </ul>
        </div>

        {/* Updates */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5B700]">Updates</h3>
          <p className="text-xs text-[#FAF3E6]/80 leading-relaxed">
            Optional festive offers &amp; menu updates.
          </p>
          <form onSubmit={handleSubscribe} className="space-y-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="w-full h-9 px-3 rounded-lg bg-[#520814] border border-[#FAF3E6]/25 text-xs text-[#FAF3E6] placeholder:text-[#FAF3E6]/50 focus:outline-none focus:border-[#F5B700]"
            />
            <button
              type="submit"
              className="w-full h-9 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold transition-colors cursor-pointer"
            >
              Subscribe
            </button>
          </form>
        </div>
      </div>

      {footerNotice?.isActive && (
        <div className="border-t border-[#FAF3E6]/18 bg-[#520814]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <p className="text-[#FAF3E6]/90">
              <strong className="text-[#F5B700]">{footerNotice.title}</strong>
              {footerNotice.body ? (
                <span className="text-[#FAF3E6]/78"> — {footerNotice.body}</span>
              ) : null}
            </p>
            {footerNotice.ctaLabel && footerNotice.ctaRoute && (
              <button
                type="button"
                onClick={() => navigate(footerNotice.ctaRoute!)}
                className="text-[#F5B700] hover:underline font-semibold whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                {footerNotice.ctaLabel} →
              </button>
            )}
          </div>
        </div>
      )}

      <div className="border-t border-[#FAF3E6]/18 bg-[#520814]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#FAF3E6]/75">
          <p>© {new Date().getFullYear()} {settings.name}. All Rights Reserved.</p>
          <p className="text-[#FAF3E6]/75">
            Cash on Delivery · UPI at Counter · 5% GST Applicable
          </p>
        </div>
      </div>
    </footer>
  );
}
