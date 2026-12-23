import { MessageCircle, Plus } from 'lucide-react';
import { useRoyalApp } from '../../context/RoyalAppContext';
import type { MenuProduct } from '../../types/royal';

interface BeveragesShowcaseProps {
  products: MenuProduct[];
}

export function BeveragesShowcase({ products }: BeveragesShowcaseProps) {
  const { addToCart, cart, settings } = useRoyalApp();
  const drinks = products.filter((p) => p.categoryId === 'cat-beverages');

  if (drinks.length === 0) return null;

  const waBase = settings.whatsappNumber.replace(/[^\d]/g, '');

  return (
    <section id="beverages" className="bg-[#FAF3E6] text-[#1D0F0E] overflow-hidden">
      {/* Top Crimson Marquee Band */}
      <div className="bg-[#8B0D22] text-[#F5B700] py-2.5 overflow-hidden">
        <div className="marquee-track flex items-center gap-8 font-poster text-base sm:text-lg font-bold uppercase tracking-wider whitespace-nowrap">
          {[
            'Kulhad Chai ₹25',
            'Special Masala Chai ₹40',
            'Cold Coffee ₹120',
            'Sweet Lassi ₹80',
            'Chhaas ₹80',
            'Badam Milk ₹80',
            'Fresh Lime Soda ₹45',
            'Fresh Lime Water ₹35',
            'Kulhad Chai ₹25',
            'Special Masala Chai ₹40',
            'Cold Coffee ₹120',
            'Sweet Lassi ₹80',
            'Chhaas ₹80',
            'Badam Milk ₹80',
            'Fresh Lime Soda ₹45',
            'Fresh Lime Water ₹35',
          ].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-8">
              <span>{item}</span>
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#FAF3E6]" />
            </span>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1D0F0E]/12 pb-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#8B0D22]">
              Official Beverages Menu · Served 24 Hours
            </p>
            <h2 className="font-poster font-extrabold uppercase tracking-tight text-4xl sm:text-5xl lg:text-[56px] leading-[0.95] text-[#8B0D22]">
              Freshly Brewed. Ice Cold.
            </h2>
          </div>
          <p className="text-sm text-[#4A3530] max-w-md leading-relaxed">
            From steaming masala chai for midnight drives to chilled sweet lassi and nimbu pani on sunny highway afternoons.
          </p>
        </div>

        {/* Numbered Beverage Cards (Video 00:38–00:44) */}
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
          {drinks.map((drink, idx) => {
            const qty = cart[drink.id]?.quantity ?? 0;
            const isMrp = drink.price === 0 && drink.name.toLowerCase().includes('mrp');
            const waHref = `https://wa.me/${waBase}?text=${encodeURIComponent(
              `Hello ${settings.name}, please confirm availability of "${drink.name}".`,
            )}`;

            return (
              <article
                key={drink.id}
                className="w-[74vw] max-w-[280px] sm:w-auto sm:max-w-none shrink-0 rounded-2xl bg-white border border-[#8B0D22]/15 overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1 shadow-[0_10px_28px_-14px_rgba(82,8,20,0.22)]"
              >
                <div className="relative aspect-[4/3] bg-[#EFE2CA] overflow-hidden">
                  <img
                    src={drink.imageUrl}
                    alt={drink.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 font-poster text-2xl font-extrabold text-[#FAF3E6] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#1D0F0E] leading-snug">
                      {drink.name}
                    </h3>
                    <p className="text-xs text-[#5C443E] line-clamp-2 leading-relaxed">
                      {drink.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1D0F0E]/10">
                    <span className="font-poster text-2xl font-extrabold text-[#8B0D22] tabular-nums">
                      {drink.price > 0 ? `₹${drink.price}` : isMrp ? 'MRP' : 'Ask'}
                    </span>
                    {drink.price > 0 ? (
                      <button
                        type="button"
                        onClick={() => addToCart(drink)}
                        className={`inline-flex items-center gap-1 h-9 px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          qty > 0
                            ? 'bg-[#8B0D22] text-[#FAF3E6]'
                            : 'bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E]'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{qty > 0 ? `Added (${qty})` : 'Add'}</span>
                      </button>
                    ) : (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg border border-[#8B0D22]/35 text-[#8B0D22] hover:bg-[#8B0D22] hover:text-[#FAF3E6] text-xs font-bold transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ask</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
