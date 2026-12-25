import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Flame,
  Leaf,
  MapPin,
  Quote,
  Snowflake,
  Star,
  Utensils,
} from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import {
  BATOHI_VERIFIED_INFO,
  DEMO_TESTIMONIALS,
  ROYAL_IMAGES,
} from '../data/royalSeed';
import { RotatingPlatterHero } from '../components/home/RotatingPlatterHero';
import { Reveal } from '../components/Reveal';
import { SetYourOwnTable } from '../components/home/SetYourOwnTable';
import { DiningAccordionGallery } from '../components/home/DiningAccordionGallery';
import { MenuFlipBook } from '../components/home/MenuFlipBook';
import { BookATableSection } from '../components/home/BookATableSection';
import { BeveragesShowcase } from '../components/home/BeveragesShowcase';
import { FireFreshnessSlider } from '../components/home/FireFreshnessSlider';

const MOOD_MOMENTS = [
  {
    title: 'Morning Chai Stop',
    time: '6:00 AM – 10:00 AM',
    desc: 'Steaming kulhad masala chai, samosa & hot khasta with dum aloo.',
    image: ROYAL_IMAGES.realChaiSamosa,
    icon: Coffee,
  },
  {
    title: 'Family AC Lunch',
    time: '12:00 PM – 4:00 PM',
    desc: 'Spacious cooled dining booths, Batohi Veg Thali & crisp butter masala dosa.',
    image: ROYAL_IMAGES.realBoothDining,
    icon: Snowflake,
  },
  {
    title: 'Live Jalebi Evening',
    time: '4:30 PM – 8:00 PM',
    desc: 'Golden saffron jalebis fried live in desi ghee alongside pav bhaji & chaat.',
    image: ROYAL_IMAGES.realJalebiLive,
    icon: Flame,
  },
  {
    title: '24/7 Highway Dinner',
    time: '8:00 PM – 5:30 AM',
    desc: 'Round-the-clock illuminated NH-30 service with paneer tikka, dal makhani & hot rotis.',
    image: ROYAL_IMAGES.realExteriorNight,
    icon: Clock,
  },
];

export function HomePage() {
  const {
    products,
    categories,
    reviews,
    banners,
    contentBlocks,
    effectiveSiteConfig,
    navigate,
    addToCart,
    cart,
  } = useRoyalApp();

  const homePromo = contentBlocks.home_promo_strip;

  // Featured combos / signature dishes
  const signatureDishes = useMemo(() => {
    const preferred = [
      'batohi-dosa-2',
      'batohi-snk-13',
      'batohi-thali-2',
      'batohi-ni-1',
    ];
    const picked = preferred
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is (typeof products)[number] => Boolean(p));
    return picked.length >= 4
      ? picked
      : products.filter((p) => p.isFeatured && p.price > 0).slice(0, 4);
  }, [products]);

  // Special banner carousel (CMS banners + fallback Batohi Dhaba specials)
  const specialSlides = useMemo(() => {
    if (banners.length > 0) return banners;
    return [
      {
        id: 'sp-1',
        badge: 'Printed Menu Special',
        title: "Batohi Special Dosa — ₹250",
        subtitle: "Served hot with sambar & chutneys · 100% Pure Vegetarian · +5% GST",
        imageUrl: ROYAL_IMAGES.southIndianDosa,
        ctaLabel: 'Explore South Indian',
        ctaRoute: 'menu' as const,
      },
      {
        id: 'sp-2',
        badge: 'Highway Favorite',
        title: 'Save 10% With Code BATOHI10',
        subtitle: 'Flat 10% off online orders above ₹299. Open 24 hours on NH-30.',
        imageUrl: ROYAL_IMAGES.realExteriorNight,
        ctaLabel: 'View Offers',
        ctaRoute: 'offers' as const,
      },
    ];
  }, [banners]);

  const [bannerIdx, setBannerIdx] = useState(0);
  const safeBannerIdx = bannerIdx % specialSlides.length;
  const activeBanner = specialSlides[safeBannerIdx];

  // Reviews
  const testimonialList = useMemo(() => {
    if (reviews.length >= 2) {
      return [
        ...reviews.slice(0, 3).map((r) => ({
          id: r.id,
          userName: r.userName,
          role: 'Website Guest Review',
          rating: r.rating,
          comment: r.comment,
        })),
        ...DEMO_TESTIMONIALS,
      ];
    }
    return DEMO_TESTIMONIALS;
  }, [reviews]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const activeReview = testimonialList[reviewIdx % testimonialList.length];

  return (
    <div className="bg-[#160508] text-[#FAF3E6]">
      {effectiveSiteConfig.announcementActive && effectiveSiteConfig.announcementText && (
        <div className="bg-[#F5B700] text-[#1D0F0E] px-4 py-2 text-center text-xs font-bold tracking-wide">
          {effectiveSiteConfig.announcementText}
        </div>
      )}

      {/* 1. Interactive Rotating Circular Dish Platter Hero + Amber Marquee */}
      <RotatingPlatterHero products={products} />

      {/* 2. Interactive "Set Your Own Table" Builder (Cream Section) */}
      <Reveal><SetYourOwnTable products={products} categories={categories} /></Reveal>

      {/* 3. Category Strip + Dark Kitchen Feature + Signature Combos */}
      <section className="bg-[#160508] text-[#FAF3E6] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-12">
          {/* Quick Category Buttons */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-poster text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-[#F5B700]">
                Browse By Category
              </h2>
              <button
                type="button"
                onClick={() => navigate('categories')}
                className="text-xs font-semibold text-[#FAF3E6]/80 hover:text-[#F5B700] cursor-pointer whitespace-nowrap"
              >
                View All {categories.length} →
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate('menu', cat.id)}
                  className="group flex items-center gap-3 pr-4 pl-1.5 py-1.5 rounded-full bg-[#2C0B12] hover:bg-[#8B0D22] border border-[#F5B700]/25 hover:border-[#F5B700] shrink-0 transition-colors cursor-pointer"
                >
                  {cat.imageUrl && (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-[#F5B700]/40"
                    />
                  )}
                  <span className="text-xs sm:text-sm font-semibold text-[#FAF3E6] whitespace-nowrap">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Live CMS Promo Notice Strip */}
          {homePromo?.isActive && (
            <div className="rounded-2xl bg-[#8B0D22] border border-[#F5B700]/40 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-poster text-xl uppercase tracking-wide text-[#F5B700]">
                  {homePromo.title}
                </p>
                {homePromo.body && (
                  <p className="text-xs sm:text-sm text-[#FAF3E6]/85">{homePromo.body}</p>
                )}
              </div>
              {homePromo.ctaLabel && homePromo.ctaRoute && (
                <button
                  type="button"
                  onClick={() => navigate(homePromo.ctaRoute!)}
                  className="h-10 px-5 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
                >
                  {homePromo.ctaLabel}
                </button>
              )}
            </div>
          )}

          {/* Dark Kitchen Atmospheric Banner + Signature Combo Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 relative rounded-3xl overflow-hidden border border-[#F5B700]/30 min-h-[280px] flex items-end">
              <img
                src={effectiveSiteConfig.bannerImageUrl || ROYAL_IMAGES.realExteriorNight}
                alt={effectiveSiteConfig.bannerHeading || 'Batohi Dhaba illuminated NH-30 highway building'}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#160508] via-[#160508]/55 to-transparent" />
              <div className="relative p-6 sm:p-8 space-y-3">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7AE5A8]">
                  <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
                  {effectiveSiteConfig.bannerEyebrow || 'Sawaiya Hasan · NH-30 Landmark'}
                </p>
                <h3 className="font-poster text-4xl sm:text-5xl font-extrabold uppercase leading-[0.95]">
                  {effectiveSiteConfig.bannerHeading || 'Open 24 Hours. Every Day.'}
                </h3>
                <p className="text-xs sm:text-sm text-[#FAF3E6]/82 leading-relaxed">
                  {effectiveSiteConfig.bannerBody ||
                    'Clean AC dining hall, free car & bus parking, spotless washrooms, and fresh pure vegetarian food round the clock.'}
                </p>
                <a
                  href={
                    effectiveSiteConfig.bannerCtaHref && /^https?:\/\//i.test(effectiveSiteConfig.bannerCtaHref)
                      ? effectiveSiteConfig.bannerCtaHref
                      : BATOHI_VERIFIED_INFO.googleMapsUrl
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#F5B700] hover:underline pt-1"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>{effectiveSiteConfig.bannerCtaLabel || 'Open on Google Maps'}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 gap-3.5 sm:gap-4">
              {signatureDishes.map((dish) => {
                const qty = cart[dish.id]?.quantity ?? 0;
                return (
                  <article
                    key={dish.id}
                    className="rounded-2xl bg-[#2C0B12] border border-[#F5B700]/22 overflow-hidden flex flex-col justify-between group hover:border-[#F5B700]/65 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => navigate('food-detail', dish.id)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-[#160508] block cursor-pointer"
                    >
                      <img
                        src={dish.imageUrl}
                        alt={dish.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {dish.offerBadge && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#F5B700] text-[#1D0F0E] text-[10px] font-bold uppercase tracking-wide">
                          {dish.offerBadge}
                        </span>
                      )}
                    </button>
                    <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <p className="text-[10px] font-semibold text-[#F5B700]">
                          {dish.categoryName}
                        </p>
                        <h4 className="text-sm sm:text-base font-bold text-[#FAF3E6] line-clamp-1 mt-0.5">
                          {dish.name}
                        </h4>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#FAF3E6]/12">
                        <span className="font-poster text-xl sm:text-2xl font-extrabold text-[#F5B700] tabular-nums">
                          ₹{dish.price}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(dish)}
                          className="h-8 px-3.5 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {qty > 0 ? `Added (${qty})` : 'Add'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive Vertical Expanding Gallery ("Dining at Batohi Dhaba") */}
      <Reveal><DiningAccordionGallery /></Reveal>

      {/* 5. Interactive 3D Flip-Book Menu ("OPEN THE BOOK") */}
      <Reveal><MenuFlipBook products={products} categories={categories} /></Reveal>

      {/* 6. Interactive "Book a Table" Section */}
      <Reveal><BookATableSection /></Reveal>

      {/* 7. Numbered Beverages Showcase Carousel ("FRESHLY BREWED. ICE COLD.") */}
      <Reveal><BeveragesShowcase products={products} /></Reveal>

      {/* 8. Today's Special Full-Width Rotating Banner Carousel (Live CMS Banners) */}
      {activeBanner && (
        <section className="bg-[#8B0D22] text-[#FAF3E6] border-y border-[#F5B700]/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
            <div className="relative rounded-3xl overflow-hidden bg-[#520814] border border-[#F5B700]/35 grid grid-cols-1 md:grid-cols-12 min-h-[260px]">
              <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center gap-3 z-10">
                {activeBanner.badge && (
                  <p className="text-xs font-bold text-[#F5B700]">{activeBanner.badge}</p>
                )}
                <h2 className="font-poster text-4xl sm:text-5xl font-extrabold uppercase leading-[0.95] text-balance">
                  {activeBanner.title}
                </h2>
                {activeBanner.subtitle && (
                  <p className="text-sm text-[#FAF3E6]/82 max-w-lg leading-relaxed">
                    {activeBanner.subtitle}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate(activeBanner.ctaRoute || 'menu')}
                    className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold cursor-pointer"
                  >
                    <span>{activeBanner.ctaLabel || 'Order Now'}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {specialSlides.length > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setBannerIdx((prev) => (prev - 1 + specialSlides.length) % specialSlides.length)
                        }
                        aria-label="Previous special"
                        className="w-9 h-9 rounded-full border border-[#FAF3E6]/35 hover:border-[#F5B700] inline-flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setBannerIdx((prev) => (prev + 1) % specialSlides.length)}
                        aria-label="Next special"
                        className="w-9 h-9 rounded-full border border-[#FAF3E6]/35 hover:border-[#F5B700] inline-flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="md:col-span-5 relative min-h-[200px]">
                <img
                  src={activeBanner.imageUrl}
                  alt={activeBanner.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="hidden md:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#520814] to-transparent" />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 9. "Every Hour Has a Mood" Strip + Honest Guest Reviews */}
      <section className="bg-[#160508] text-[#FAF3E6] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#F5B700]">
                Day to Night · Lucknow–Prayagraj Highway
              </p>
              <h2 className="font-poster font-extrabold uppercase tracking-tight text-4xl sm:text-5xl lg:text-[56px] leading-[0.95]">
                Every Hour Has A Mood
              </h2>
            </div>
            <p className="text-sm text-[#FAF3E6]/78 max-w-md leading-relaxed">
              Whether it is a 6 AM chai stop or a midnight family thali, Batohi Dhaba is lit up and serving hot.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {MOOD_MOMENTS.map((m) => {
              const Icon = m.icon;
              return (
                <article
                  key={m.title}
                  className="rounded-2xl overflow-hidden bg-[#2C0B12] border border-[#F5B700]/22 flex flex-col"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img
                      src={m.image}
                      alt={m.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#2C0B12] via-transparent to-transparent" />
                  </div>
                  <div className="p-4 space-y-1.5 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#F5B700]">
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="tabular-nums">{m.time}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#FAF3E6]">{m.title}</h3>
                    <p className="text-xs text-[#FAF3E6]/78 leading-relaxed">{m.desc}</p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Honest Guest Reviews (3.9★ / 17,126+ Google Reviews) */}
          <div className="rounded-3xl bg-[#2C0B12] border border-[#F5B700]/28 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-4 space-y-2 border-b lg:border-b-0 lg:border-r border-[#FAF3E6]/15 pb-6 lg:pb-0 lg:pr-8">
              <div className="inline-flex items-center gap-1.5 text-[#F5B700]">
                <Star className="w-5 h-5 fill-[#F5B700]" aria-hidden="true" />
                <span className="font-poster text-4xl font-extrabold tabular-nums leading-none">
                  {BATOHI_VERIFIED_INFO.googleRating} / 5
                </span>
              </div>
              <p className="text-sm font-semibold text-[#FAF3E6]">
                {BATOHI_VERIFIED_INFO.reviewCountLabel} Google Reviews
              </p>
              <p className="text-xs text-[#FAF3E6]/75 leading-relaxed">
                Guests love our AC dining hall, clean restrooms, and generous pure veg portions. Peak evening rushes may take a few extra minutes.
              </p>
            </div>

            <div className="lg:col-span-8 flex flex-col gap-5">
              <div className="flex items-start gap-4">
                <Quote className="w-8 h-8 text-[#F5B700]/60 shrink-0" aria-hidden="true" />
                <div className="space-y-2">
                  <p className="font-serif italic text-lg sm:text-xl text-[#FAF3E6] leading-relaxed">
                    “{activeReview.comment}”
                  </p>
                  <p className="text-xs text-[#F5B700] font-semibold">
                    {activeReview.userName}{' '}
                    <span className="text-[#FAF3E6]/65 font-normal">· {activeReview.role}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-2">
                  {testimonialList.map((t, i) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setReviewIdx(i)}
                      aria-label={`View review ${i + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        i === reviewIdx % testimonialList.length
                          ? 'w-7 bg-[#F5B700]'
                          : 'w-2 bg-[#FAF3E6]/30 hover:bg-[#FAF3E6]/60'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => navigate('menu')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5B700] hover:underline cursor-pointer"
                >
                  <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Browse All {products.length} Dishes</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Owner-Added Custom CMS Sections */}
      {effectiveSiteConfig.customSections
        .filter((s) => s.isActive && s.heading.trim())
        .map((sec) => {
          const surfaceClass =
            sec.style === 'crimson'
              ? 'bg-[#8B0D22] text-[#FAF3E6]'
              : sec.style === 'cream'
                ? 'bg-[#FAF3E6] text-[#1D0F0E]'
                : 'bg-[#160508] text-[#FAF3E6]';
          const bodyClass = sec.style === 'cream' ? 'text-[#5C443E]' : 'text-[#FAF3E6]/82';
          const eyebrowClass = sec.style === 'cream' ? 'text-[#8B0D22]' : 'text-[#F5B700]';
          const safeHref =
            sec.ctaHref && /^(https?:\/\/|\/)/i.test(sec.ctaHref) ? sec.ctaHref : '';
          return (
            <section key={sec.id} className={`${surfaceClass} py-14 sm:py-20 border-t border-[#F5B700]/20`}>
              <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className={`${sec.imageUrl ? 'lg:col-span-7' : 'lg:col-span-12 max-w-3xl'} space-y-3`}>
                  {sec.eyebrow && (
                    <p className={`text-xs font-bold uppercase tracking-wider ${eyebrowClass}`}>
                      {sec.eyebrow}
                    </p>
                  )}
                  <h2 className="font-poster text-4xl sm:text-5xl font-extrabold uppercase leading-[0.95]">
                    {sec.heading}
                  </h2>
                  {sec.body && <p className={`text-sm sm:text-base leading-relaxed ${bodyClass}`}>{sec.body}</p>}
                  {sec.ctaLabel && (
                    <div className="pt-2">
                      {safeHref ? (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold"
                        >
                          <span>{sec.ctaLabel}</span>
                          <ArrowRight className="w-4 h-4" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigate(sec.ctaRoute || 'menu')}
                          className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold cursor-pointer"
                        >
                          <span>{sec.ctaLabel}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {sec.imageUrl && (
                  <div className="lg:col-span-5">
                    <div className="rounded-3xl overflow-hidden border border-[#F5B700]/30 aspect-[4/3]">
                      <img
                        src={sec.imageUrl}
                        alt={sec.heading}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}

      {/* 10. Split Before/After "Fire & Freshness" Kitchen Slider */}
      <Reveal><FireFreshnessSlider /></Reveal>
    </div>
  );
}
