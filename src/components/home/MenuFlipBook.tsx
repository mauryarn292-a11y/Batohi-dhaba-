import { useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useRoyalApp } from '../../context/RoyalAppContext';
import { BATOHI_VERIFIED_INFO } from '../../data/royalSeed';
import type { MenuCategory, MenuProduct } from '../../types/royal';

interface MenuFlipBookProps {
  products: MenuProduct[];
  categories: MenuCategory[];
}

interface BookChapter {
  id: string;
  label: string;
  subtitle: string;
  items: MenuProduct[];
  imageUrl?: string;
}

export function MenuFlipBook({ products, categories }: MenuFlipBookProps) {
  const { addToCart, cart, navigate } = useRoyalApp();

  const chapters = useMemo<BookChapter[]>(() => {
    const built = categories
      .map((cat) => ({
        id: cat.id,
        label: cat.name,
        subtitle: cat.description || '100% Pure Vegetarian · Prepared Fresh',
        items: products.filter((p) => p.categoryId === cat.id),
        imageUrl: cat.imageUrl,
      }))
      .filter((ch) => ch.items.length > 0);
    return built;
  }, [categories, products]);

  // Page 0 = Cover Spread, Pages 1..N = Chapter spreads (pairs split across left & right pages)
  const [spreadIdx, setSpreadIdx] = useState(0);
  const [flipDir, setFlipDir] = useState<'next' | 'prev'>('next');

  const totalSpreads = chapters.length;
  const safeSpread = Math.min(spreadIdx, Math.max(0, totalSpreads - 1));
  const chapter = chapters[safeSpread];

  const goSpread = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(totalSpreads - 1, nextIdx));
    if (clamped === safeSpread) return;
    setFlipDir(clamped > safeSpread ? 'next' : 'prev');
    setSpreadIdx(clamped);
  };

  if (!chapter) return null;

  const midpoint = Math.ceil(chapter.items.length / 2);
  const leftItems = chapter.items.slice(0, midpoint);
  const rightItems = chapter.items.slice(midpoint);

  const renderMenuLine = (dish: MenuProduct) => {
    const qty = cart[dish.id]?.quantity ?? 0;
    const isMrp = dish.price === 0 && dish.name.toLowerCase().includes('mrp');

    return (
      <div
        key={dish.id}
        className="flex items-start justify-between gap-3 py-2.5 border-b border-[#8B0D22]/15 last:border-b-0"
      >
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => navigate('food-detail', dish.id)}
            className="text-left text-sm font-bold text-[#1D0F0E] hover:text-[#8B0D22] leading-snug cursor-pointer"
          >
            {dish.name}
          </button>
          <p className="text-[11px] text-[#5C443E] line-clamp-2 leading-snug mt-0.5">
            {dish.description}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 pt-0.5">
          <span className="font-mono text-sm font-bold text-[#8B0D22] tabular-nums whitespace-nowrap">
            {dish.price > 0 ? `₹${dish.price}` : isMrp ? 'MRP' : 'Ask'}
          </span>
          {dish.price > 0 && dish.isAvailable && (
            <button
              type="button"
              onClick={() => addToCart(dish)}
              aria-label={`Add ${dish.name} to cart`}
              className={`h-7 px-2 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                qty > 0
                  ? 'bg-[#8B0D22] text-[#FAF3E6]'
                  : 'bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E]'
              }`}
            >
              <Plus className="w-3 h-3" aria-hidden="true" />
              <span>{qty > 0 ? qty : 'Add'}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <section id="menu-book" className="bg-[#520814] text-[#FAF3E6] py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-7">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5B700]">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              Official Printed Menu Cards
            </p>
            <h2 className="font-poster font-extrabold uppercase tracking-tight text-4xl sm:text-5xl lg:text-[56px] leading-[0.95]">
              Open The Book
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#FAF3E6]/78 max-w-md leading-relaxed">
            Flip through every chapter of Batohi Dhaba&apos;s authentic pure vegetarian menu card and add dishes directly to your order.
          </p>
        </div>

        {/* Chapter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {chapters.map((ch, idx) => {
            const active = idx === safeSpread;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => goSpread(idx)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F5B700] text-[#1D0F0E]'
                    : 'bg-[#36050D] text-[#FAF3E6]/85 hover:bg-[#8B0D22]'
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </div>

        {/* 3D Open Two-Page Book */}
        <div className="book-stage">
          <div
            key={chapter.id}
            className={`relative rounded-2xl overflow-hidden bg-[#FAF3E6] text-[#1D0F0E] border-[6px] border-[#8B0D22] shadow-[0_32px_70px_-14px_rgba(0,0,0,0.7)] ${
              flipDir === 'next' ? 'book-flip-next' : 'book-flip-prev'
            }`}
          >
            {/* Center book spine shadow on desktop */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 book-spine-shadow z-10"
            />

            <div className="grid grid-cols-1 lg:grid-cols-2">
              {/* Left Page */}
              <div className="p-5 sm:p-8 lg:p-10 space-y-4 border-b lg:border-b-0 lg:border-r border-[#8B0D22]/15">
                <div className="flex items-center justify-between border-b-2 border-[#8B0D22] pb-3">
                  <div>
                    <p className="text-[11px] font-bold text-[#8B0D22] font-mono tabular-nums">
                      Page {String(safeSpread * 2 + 1).padStart(2, '0')}
                    </p>
                    <h3 className="font-poster text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#8B0D22] leading-none mt-1">
                      {chapter.label}
                    </h3>
                  </div>
                  <span className="font-script text-2xl text-[#8B0D22]">Batohi Dhaba</span>
                </div>
                <p className="text-xs text-[#5C443E]">{chapter.subtitle}</p>
                <div className="divide-y divide-[#8B0D22]/10">
                  {leftItems.map(renderMenuLine)}
                </div>
              </div>

              {/* Right Page */}
              <div className="p-5 sm:p-8 lg:p-10 bg-[#F4E9D4] flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#8B0D22]/25 pb-2.5">
                    <span className="text-[11px] font-semibold text-[#5C443E]">
                      100% Pure Vegetarian
                    </span>
                    <span className="text-[11px] font-bold text-[#8B0D22] font-mono tabular-nums">
                      Page {String(safeSpread * 2 + 2).padStart(2, '0')}
                    </span>
                  </div>

                  {rightItems.length > 0 ? (
                    <div className="divide-y divide-[#8B0D22]/10">
                      {rightItems.map(renderMenuLine)}
                    </div>
                  ) : (
                    chapter.imageUrl && (
                      <div className="space-y-3 pt-2">
                        <div className="aspect-[4/3] rounded-xl overflow-hidden border-2 border-[#8B0D22]/25">
                          <img
                            src={chapter.imageUrl}
                            alt={chapter.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="text-xs text-[#5C443E] italic">
                          Freshly prepared to order at Sawaiya Hasan, Lucknow–Prayagraj Hwy.
                        </p>
                      </div>
                    )
                  )}
                </div>

                {/* Printed Card Footer Notes */}
                <div className="pt-4 border-t border-[#8B0D22]/25 space-y-1.5 text-[11px] text-[#4A3530]">
                  <p className="inline-block px-3 py-1 rounded bg-[#8B0D22] text-[#FAF3E6] font-bold text-[10px]">
                    {BATOHI_VERIFIED_INFO.gstNote}
                  </p>
                  <p>{BATOHI_VERIFIED_INFO.prepNote} · {BATOHI_VERIFIED_INFO.outsideFoodNote}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Flip Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => goSpread(safeSpread - 1)}
            disabled={safeSpread === 0}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#36050D] hover:bg-[#8B0D22] disabled:opacity-40 disabled:cursor-not-allowed text-[#FAF3E6] text-xs font-bold transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Previous Page</span>
          </button>

          <span className="font-mono text-xs text-[#FAF3E6]/80 tabular-nums">
            Chapter {String(safeSpread + 1).padStart(2, '0')} /{' '}
            {String(totalSpreads).padStart(2, '0')} — {chapter.label}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goSpread(safeSpread + 1)}
              disabled={safeSpread >= totalSpreads - 1}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] disabled:opacity-40 disabled:cursor-not-allowed text-[#1D0F0E] text-xs font-bold transition-colors cursor-pointer"
            >
              <span>Next Page</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate('menu')}
              className="hidden sm:inline-flex items-center h-11 px-4 rounded-lg border border-[#FAF3E6]/35 hover:border-[#F5B700] text-[#FAF3E6] text-xs font-semibold cursor-pointer"
            >
              Full Menu Grid
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
