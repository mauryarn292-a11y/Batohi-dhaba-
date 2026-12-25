import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Leaf,
  MapPin,
  Plus,
  Star,
} from 'lucide-react';
import { useRoyalApp } from '../../context/RoyalAppContext';
import { BATOHI_VERIFIED_INFO } from '../../data/royalSeed';
import type { MenuProduct } from '../../types/royal';

const BACKDROP_TONES = [
  'from-[#8B0D22] via-[#650A19] to-[#2B060D]',
  'from-[#7E2C12] via-[#5A1D0B] to-[#260B04]',
  'from-[#6E0D26] via-[#4D091A] to-[#22040B]',
  'from-[#8B1A12] via-[#5E110C] to-[#250705]',
  'from-[#5C0A18] via-[#3F0711] to-[#1A0408]',
  'from-[#7A2014] via-[#52150D] to-[#210704]',
];

const MARQUEE_ITEMS = [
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
];

interface RotatingPlatterHeroProps {
  products: MenuProduct[];
}

export function RotatingPlatterHero({ products }: RotatingPlatterHeroProps) {
  const { navigate, addToCart, cart, effectiveSiteConfig } = useRoyalApp();

  // Select 6 signature Batohi Dhaba pure veg dishes with verified printed prices
  const platterDishes = useMemo(() => {
    const preferredIds = [
      'batohi-dosa-8', // Batohi Special Dosa ₹250
      'batohi-snk-13', // Paneer Tikka ₹280
      'batohi-thali-1', // Batohi Special Veg Thali ₹219
      'batohi-chi-6', // Honey Chilli Potato ₹180
      'batohi-snk-12', // Pav Bhaji (Amul Butter) ₹140
      'batohi-swt-1', // Hot Desi Ghee Jalebi ₹60
    ];
    const picked = preferredIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is MenuProduct => Boolean(p && p.price > 0));
    if (picked.length >= 4) return picked.slice(0, 6);
    return products.filter((p) => p.price > 0).slice(0, 6);
  }, [products]);

  const [activeIdx, setActiveIdx] = useState(0);
  const count = platterDishes.length || 1;
  const safeIdx = activeIdx % count;
  const activeDish = platterDishes[safeIdx];
  const stepAngle = 360 / count;
  // Rotate turntable so the selected dish rests at the spotlight position (-90deg / top-left)
  const turntableRotation = -safeIdx * stepAngle;

  const toneClass = BACKDROP_TONES[safeIdx % BACKDROP_TONES.length];

  const handlePrev = () => setActiveIdx((prev) => (prev - 1 + count) % count);
  const handleNext = () => setActiveIdx((prev) => (prev + 1) % count);

  // 3D parallax tilt: platter leans toward the pointer, layers at
  // different translateZ depths move at different rates.
  const sceneRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 6, y: 0 });
  const handleSceneMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = sceneRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: 6 - py * 14, y: px * 18 });
  }, []);
  const handleSceneLeave = useCallback(() => setTilt({ x: 6, y: 0 }), []);

  if (!activeDish) return null;

  const qtyInCart = cart[activeDish.id]?.quantity ?? 0;

  const activeMarquee =
    effectiveSiteConfig.marqueeItems && effectiveSiteConfig.marqueeItems.length > 0
      ? effectiveSiteConfig.marqueeItems
      : MARQUEE_ITEMS;

  return (
    <section
      className={`relative overflow-hidden bg-gradient-to-br ${toneClass} text-[#FAF3E6] transition-colors duration-700`}
    >
      {effectiveSiteConfig.heroBgImageUrl && (
        <>
          <img
            src={effectiveSiteConfig.heroBgImageUrl}
            alt="Batohi Dhaba hero background"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-22"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#2B060D]/80 via-[#4A0813]/72 to-[#160508]/88" />
        </>
      )}
      {/* Subtle warm radial glow behind the platter */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-[520px] h-[520px] rounded-full bg-[#F5B700]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 -left-24 w-[380px] h-[380px] rounded-full bg-[#F5B700]/8 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 space-y-4 sm:space-y-5 z-10 text-center lg:text-left">
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2.5 gap-y-1 text-[11px] font-medium text-[#FAF3E6]/85">
            <span className="inline-flex items-center gap-1.5 text-[#7AE5A8]">
              <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
              100% Pure Veg
            </span>
            <span aria-hidden="true" className="text-[#F5B700]/50">·</span>
            <span>Open 24 Hours</span>
            <span aria-hidden="true" className="text-[#F5B700]/50">·</span>
            <span className="inline-flex items-center gap-1 text-[#F5B700] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#F5B700]" aria-hidden="true" />
              {BATOHI_VERIFIED_INFO.googleRating} ({BATOHI_VERIFIED_INFO.reviewCountLabel})
            </span>
          </div>

          <p className="font-script text-2xl sm:text-3xl text-[#F5B700]">
            {effectiveSiteConfig.heroEyebrow || 'Batohi Dhaba · Sawaiya Hasan'}
          </p>

          <h1
            key={activeDish.id}
            className="font-poster font-extrabold uppercase tracking-tight leading-[0.94] text-[44px] sm:text-6xl lg:text-[74px] text-[#FAF3E6] text-balance"
          >
            {effectiveSiteConfig.heroHeading.trim()
              ? effectiveSiteConfig.heroHeading
              : activeDish.name.replace(/\s*\(Chef's Special\)/i, '')}
          </h1>

          <p className="text-sm sm:text-base text-[#FAF3E6]/82 max-w-lg mx-auto lg:mx-0 leading-relaxed">
            {effectiveSiteConfig.heroDescription.trim()
              ? effectiveSiteConfig.heroDescription
              : activeDish.description}
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-1">
            <div className="flex items-baseline gap-2">
              <span className="font-poster text-4xl sm:text-5xl font-bold text-[#F5B700] tabular-nums leading-none">
                ₹{activeDish.price}
              </span>
              <span className="text-[11px] text-[#FAF3E6]/70">
                + 5% GST · {activeDish.categoryName}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
            <button
              type="button"
              onClick={() => addToCart(activeDish)}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 sm:px-7 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_12px_28px_rgba(245,183,0,0.28)]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>
                {qtyInCart > 0
                  ? `Add Another (${qtyInCart})`
                  : effectiveSiteConfig.heroPrimaryCtaLabel || 'Add to Cart'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                effectiveSiteConfig.heroSecondaryCtaRoute &&
                effectiveSiteConfig.heroSecondaryCtaRoute !== 'menu'
                  ? navigate(effectiveSiteConfig.heroSecondaryCtaRoute)
                  : navigate('food-detail', activeDish.id)
              }
              className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg border border-[#FAF3E6]/40 hover:border-[#F5B700] hover:text-[#F5B700] text-[#FAF3E6] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{effectiveSiteConfig.heroSecondaryCtaLabel || 'Dish Details'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <a
              href={BATOHI_VERIFIED_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-12 px-4 rounded-lg text-[#FAF3E6]/85 hover:text-[#F5B700] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <MapPin className="w-4 h-4 text-[#F5B700]" aria-hidden="true" />
              <span>Directions</span>
            </a>
          </div>

          {/* Platter controls */}
          <div className="flex items-center justify-center lg:justify-start gap-3 pt-3">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Rotate platter to previous dish"
              className="w-10 h-10 rounded-full border border-[#FAF3E6]/35 hover:border-[#F5B700] hover:bg-[#F5B700] text-[#FAF3E6] hover:text-[#1D0F0E] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-1.5">
              {platterDishes.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  aria-label={`Select ${d.name}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    i === safeIdx
                      ? 'w-7 bg-[#F5B700]'
                      : 'w-2 bg-[#FAF3E6]/35 hover:bg-[#FAF3E6]/65'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Rotate platter to next dish"
              className="w-10 h-10 rounded-full border border-[#FAF3E6]/35 hover:border-[#F5B700] hover:bg-[#F5B700] text-[#FAF3E6] hover:text-[#1D0F0E] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="font-mono text-xs text-[#FAF3E6]/70 tabular-nums pl-1">
              {String(safeIdx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Right Interactive Rotating Wooden Platter */}
        <div className="lg:col-span-6 flex items-center justify-center scene-3d">
          <div
            ref={sceneRef}
            onPointerMove={handleSceneMove}
            onPointerLeave={handleSceneLeave}
            className="platter-tilt relative w-[300px] h-[300px] sm:w-[410px] sm:h-[410px] lg:w-[470px] lg:h-[470px] select-none"
            style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
          >
            <div aria-hidden="true" className="platter-shadow" />
            {/* Rising steam above the centre dish */}
            <div aria-hidden="true" className="steam left-[42%] top-[16%]" />
            <div aria-hidden="true" className="steam left-[52%] top-[13%]" style={{ animationDelay: '1.2s' }} />
            <div aria-hidden="true" className="steam left-[47%] top-[10%]" style={{ animationDelay: '2.3s' }} />
            {/* Outer brass rim accent */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full border-2 border-[#F5B700]/35 layer-back"
            />
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-full border border-dashed border-[#F5B700]/20 orbit-ring layer-back"
            />

            {/* Rotating wooden turntable disc */}
            <div
              className="relative w-full h-full rounded-full wood-platter preserve-3d transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ transform: `rotate(${turntableRotation}deg)` }}
            >
              {/* Wood grain concentric rings */}
              <div
                aria-hidden="true"
                className="absolute inset-6 sm:inset-8 rounded-full border border-[#FAF3E6]/10"
              />
              <div
                aria-hidden="true"
                className="absolute inset-16 sm:inset-20 rounded-full border border-[#F5B700]/18"
              />

              {/* Rim dish plates */}
              {platterDishes.map((dish, idx) => {
                const angleDeg = idx * stepAngle;
                const rad = ((angleDeg - 90) * Math.PI) / 180;
                const radiusPct = 36; // percent from center
                const leftPct = 50 + radiusPct * Math.cos(rad);
                const topPct = 50 + radiusPct * Math.sin(rad);
                const isActive = idx === safeIdx;

                return (
                  <button
                    key={dish.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-label={`Focus on ${dish.name} (₹${dish.price})`}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      transform: `translate(-50%, -50%) translateZ(${isActive ? 60 : 30}px) rotate(${-turntableRotation}deg) scale(${
                        isActive ? 1.18 : 0.88
                      })`,
                    }}
                    className={`absolute w-[78px] h-[78px] sm:w-[104px] sm:h-[104px] lg:w-[116px] lg:h-[116px] rounded-full overflow-hidden transition-all duration-500 cursor-pointer ${
                      isActive
                        ? 'ring-4 ring-[#F5B700] shadow-[0_14px_34px_rgba(0,0,0,0.75)] z-20'
                        : 'ring-2 ring-[#FAF3E6]/70 shadow-[0_8px_22px_rgba(0,0,0,0.6)] opacity-85 hover:opacity-100 z-10'
                    }`}
                  >
                    <img
                      src={dish.imageUrl}
                      alt={dish.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>

            {/* Center spotlight dish medallion */}
            <div className="pointer-events-none absolute left-1/2 top-1/2 w-[108px] h-[108px] sm:w-[146px] sm:h-[146px] rounded-full bg-[#160508] border-[3px] border-[#F5B700] shadow-[0_18px_40px_rgba(0,0,0,0.72)] overflow-hidden flex items-center justify-center"
              style={{ transform: 'translate(-50%, -50%) translateZ(80px)' }}>
              <img
                key={activeDish.imageUrl}
                src={activeDish.imageUrl}
                alt={activeDish.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover plate-pop-in"
              />
            </div>

            {/* Floating price stamp at bottom-right of platter */}
            <div className="absolute -bottom-2 right-2 sm:bottom-2 sm:right-4 px-3.5 py-2 rounded-xl bg-[#FAF3E6] layer-pop float-subtle text-[#1D0F0E] shadow-[0_12px_28px_rgba(0,0,0,0.5)] border border-[#F5B700]/60 pointer-events-none">
              <p className="text-[10px] font-semibold text-[#8B0D22] leading-none">Tap any dish</p>
              <p className="font-poster text-xl font-bold leading-tight tabular-nums">
                ₹{activeDish.price}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Amber Infinite Marquee Strip */}
      <div className="bg-[#F5B700] text-[#1D0F0E] border-y border-[#1D0F0E]/15 py-2.5 overflow-hidden">
        <div className="marquee-track flex items-center gap-8 font-poster text-base sm:text-lg font-bold uppercase tracking-wider whitespace-nowrap">
          {[...activeMarquee, ...activeMarquee].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-8">
              <span>{item}</span>
              <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#8B0D22]" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
