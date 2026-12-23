import { useMemo, useState } from 'react';
import { Check, Plus, ShoppingCart, Trash2, UtensilsCrossed } from 'lucide-react';
import { useRoyalApp } from '../../context/RoyalAppContext';
import type { MenuCategory, MenuProduct } from '../../types/royal';

interface SetYourOwnTableProps {
  products: MenuProduct[];
  categories: MenuCategory[];
}

export function SetYourOwnTable({ products, categories }: SetYourOwnTableProps) {
  const { addToCart, notify, navigate, settings } = useRoyalApp();

  const selectableCategories = useMemo(
    () =>
      categories.filter((c) =>
        products.some((p) => p.categoryId === c.id && p.price > 0 && p.isAvailable),
      ),
    [categories, products],
  );

  const [activeCatId, setActiveCatId] = useState<string>(
    selectableCategories[0]?.id || 'cat-snacks',
  );
  // Pre-seat 2 iconic Batohi Dhaba dishes so the table feels inviting immediately
  const [tableItems, setTableItems] = useState<MenuProduct[]>(() => {
    const starter = ['batohi-thali-1', 'batohi-bev-2']
      .map((id) => products.find((p) => p.id === id && p.price > 0))
      .filter((p): p is MenuProduct => Boolean(p));
    return starter;
  });
  const [addedToCart, setAddedToCart] = useState(false);

  const visibleDishes = useMemo(
    () =>
      products
        .filter((p) => p.categoryId === activeCatId && p.price > 0 && p.isAvailable)
        .slice(0, 8),
    [products, activeCatId],
  );

  const toggleDishOnTable = (dish: MenuProduct) => {
    setAddedToCart(false);
    setTableItems((prev) => {
      const exists = prev.some((item) => item.id === dish.id);
      if (exists) return prev.filter((item) => item.id !== dish.id);
      if (prev.length >= 6) {
        notify('Your table holds up to 6 dishes at a time. Remove one to swap.', 'info');
        return prev;
      }
      return [...prev, dish];
    });
  };

  const subtotal = tableItems.reduce((sum, item) => sum + item.price, 0);
  const taxPercent = settings.taxPercent || 5;
  const gstAmount = Math.round((subtotal * taxPercent) / 100);
  const total = subtotal + gstAmount;

  const handleAddTableToCart = () => {
    if (tableItems.length === 0) return;
    tableItems.forEach((dish) => addToCart(dish));
    setAddedToCart(true);
    notify(`Added ${tableItems.length} table dishes to your cart!`, 'success');
  };

  // Fixed attractive plate slots around the circular wooden table
  const PLATE_SLOTS = [
    { top: '26%', left: '34%' },
    { top: '26%', left: '66%' },
    { top: '52%', left: '22%' },
    { top: '52%', left: '50%' },
    { top: '52%', left: '78%' },
    { top: '76%', left: '50%' },
  ];

  return (
    <section id="set-your-table" className="bg-[#FAF3E6] text-[#1D0F0E] py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8 sm:space-y-10">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1D0F0E]/12 pb-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#8B0D22]">
              Interactive Table Builder · 100% Pure Veg
            </p>
            <h2 className="font-poster font-extrabold uppercase tracking-tight text-4xl sm:text-5xl lg:text-[56px] leading-[0.95] text-[#1D0F0E]">
              Set Your Own Table
            </h2>
          </div>
          <p className="text-sm text-[#4A3530] max-w-md leading-relaxed">
            Tap dishes from Batohi Dhaba&apos;s exact menu to place them on your table. Add the entire feast to your cart in one click.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {selectableCategories.map((cat) => {
            const active = activeCatId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCatId(cat.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#8B0D22] text-[#FAF3E6]'
                    : 'bg-[#EFE2CA] text-[#3A2420] hover:bg-[#E4D1B1]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Dish Picker Column */}
          <div className="lg:col-span-4 grid grid-cols-2 sm:grid-cols-2 gap-3 order-2 lg:order-1">
            {visibleDishes.map((dish) => {
              const selected = tableItems.some((item) => item.id === dish.id);
              return (
                <button
                  key={dish.id}
                  type="button"
                  onClick={() => toggleDishOnTable(dish)}
                  className={`group text-left rounded-xl p-2.5 border transition-all cursor-pointer flex flex-col gap-2 ${
                    selected
                      ? 'bg-[#8B0D22] text-[#FAF3E6] border-[#8B0D22] shadow-md'
                      : 'bg-white text-[#1D0F0E] border-[#1D0F0E]/12 hover:border-[#8B0D22]'
                  }`}
                >
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#EFE2CA]">
                    <img
                      src={dish.imageUrl}
                      alt={dish.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span
                      className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full inline-flex items-center justify-center ${
                        selected
                          ? 'bg-[#F5B700] text-[#1D0F0E]'
                          : 'bg-[#1D0F0E]/75 text-[#FAF3E6]'
                      }`}
                    >
                      {selected ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  <div className="space-y-0.5 px-0.5">
                    <p className="text-xs font-bold leading-snug line-clamp-2">{dish.name}</p>
                    <p
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        selected ? 'text-[#F5B700]' : 'text-[#8B0D22]'
                      }`}
                    >
                      ₹{dish.price}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Center Wooden Table Platter */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center gap-4 order-1 lg:order-2">
            <div className="relative w-[290px] h-[290px] sm:w-[340px] sm:h-[340px] rounded-full wood-platter flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full border border-[#FAF3E6]/18"
              />
              {tableItems.length === 0 ? (
                <div className="text-center px-6 text-[#FAF3E6]/80 space-y-2">
                  <UtensilsCrossed className="w-8 h-8 mx-auto text-[#F5B700]" aria-hidden="true" />
                  <p className="text-sm font-semibold">Tap dishes to set your table</p>
                </div>
              ) : (
                tableItems.map((dish, idx) => {
                  const slot = PLATE_SLOTS[idx % PLATE_SLOTS.length];
                  return (
                    <button
                      key={dish.id}
                      type="button"
                      onClick={() => toggleDishOnTable(dish)}
                      title={`Remove ${dish.name}`}
                      style={{
                        top: slot.top,
                        left: slot.left,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className="absolute w-[74px] h-[74px] sm:w-[88px] sm:h-[88px] rounded-full overflow-hidden ring-4 ring-[#FAF3E6] shadow-[0_12px_26px_rgba(0,0,0,0.55)] plate-pop-in hover:scale-105 transition-transform cursor-pointer"
                    >
                      <img
                        src={dish.imageUrl}
                        alt={dish.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })
              )}
            </div>
            <p className="text-xs text-[#5A423C] text-center">
              {tableItems.length} of 6 plates placed · Tap a plate to remove
            </p>
          </div>

          {/* Right Crimson "YOUR TABLE" Ticket */}
          <div className="lg:col-span-4 order-3">
            <div className="rounded-2xl bg-[#8B0D22] text-[#FAF3E6] p-5 sm:p-6 shadow-[0_22px_50px_-14px_rgba(82,8,20,0.55)] space-y-5">
              <div className="flex items-center justify-between border-b border-[#FAF3E6]/20 pb-3.5">
                <div>
                  <h3 className="font-poster text-2xl sm:text-3xl font-extrabold uppercase tracking-wide leading-none">
                    Your Table
                  </h3>
                  <p className="text-[11px] text-[#FAF3E6]/75 mt-1">
                    {tableItems.length} {tableItems.length === 1 ? 'dish' : 'dishes'} selected
                  </p>
                </div>
                {tableItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setTableItems([]);
                      setAddedToCart(false);
                    }}
                    className="text-xs text-[#F5B700] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {tableItems.length === 0 ? (
                  <p className="text-sm text-[#FAF3E6]/70 py-6 text-center">
                    No dishes added yet. Pick any dish from the left to build your order.
                  </p>
                ) : (
                  tableItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2 border-b border-[#FAF3E6]/12"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold truncate">{item.name}</p>
                        <p className="text-[11px] text-[#FAF3E6]/70">{item.categoryName}</p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-sm font-bold text-[#F5B700] tabular-nums">
                          ₹{item.price}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleDishOnTable(item)}
                          aria-label={`Remove ${item.name}`}
                          className="w-7 h-7 rounded-md bg-[#520814] hover:bg-[#FAF3E6]/20 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#FAF3E6]/20 text-sm">
                <div className="flex justify-between text-[#FAF3E6]/80">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-[#FAF3E6]/80">
                  <span>GST ({taxPercent}%)</span>
                  <span className="font-mono tabular-nums">₹{gstAmount}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-[#FAF3E6]/20">
                  <span>Estimated Total</span>
                  <span className="font-mono text-[#F5B700] tabular-nums">₹{total}</span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={tableItems.length === 0}
                  onClick={handleAddTableToCart}
                  className="w-full h-12 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] disabled:opacity-45 disabled:cursor-not-allowed text-[#1D0F0E] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  <span>Add Table to Cart</span>
                </button>
                {addedToCart && (
                  <button
                    type="button"
                    onClick={() => navigate('cart')}
                    className="w-full h-10 rounded-xl border border-[#FAF3E6]/40 hover:border-[#F5B700] text-[#FAF3E6] text-xs font-semibold cursor-pointer"
                  >
                    Go to Cart &amp; Checkout →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
