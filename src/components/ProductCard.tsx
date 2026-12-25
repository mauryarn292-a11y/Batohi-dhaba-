import { ChevronRight, Heart, MessageCircle, Minus, Plus } from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import type { MenuProduct } from '../types/royal';
import { TiltCard3D } from './TiltCard3D';

interface ProductCardProps {
  product: MenuProduct;
  highlightBadge?: string;
}

export function ProductCard({ product, highlightBadge }: ProductCardProps) {
  const { navigate, cart, addToCart, updateCartQty, wishlistIds, toggleWishlist, settings } =
    useRoyalApp();
  const cartQty = cart[product.id]?.quantity ?? 0;
  const isSaved = wishlistIds.includes(product.id);
  const hasVerifiedPrice = product.price > 0;
  const displayPrice = product.discountPrice ?? product.price;
  const hasDiscount =
    hasVerifiedPrice &&
    typeof product.discountPrice === 'number' &&
    product.discountPrice < product.price;
  const isMrpItem = !hasVerifiedPrice && product.name.toLowerCase().includes('mrp');

  const waHref = `https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
    `Hello ${settings.name}, please confirm today's price and availability for "${product.name}".`,
  )}`;

  return (
    <TiltCard3D maxTilt={6} className="h-full">
      <article className="group card-depth card-shine h-full rounded-2xl overflow-hidden bg-[#2C0B12] border border-[#F5B700]/22 hover:border-[#F5B700]/75 flex flex-col transition-all duration-300 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#160508]">
          <button
            type="button"
            onClick={() => navigate('food-detail', product.id)}
            className="w-full h-full block cursor-pointer"
            aria-label={`View details for ${product.name}`}
          >
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.opacity = '0';
              }}
              className={`depth-img w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.06] ${
                !product.isAvailable ? 'grayscale opacity-50' : ''
              }`}
            />
          </button>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#2C0B12] to-transparent" />

          {highlightBadge && (
            <span className="depth-badge absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-[#F5B700] text-[#1D0F0E] text-[10px] font-bold rounded-md">
              {highlightBadge}
            </span>
          )}

          <button
            type="button"
            onClick={() => void toggleWishlist(product.id)}
            aria-label={
              isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
            }
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#160508]/80 border border-[#F5B700]/35 hover:border-[#F5B700] text-[#FAF3E6] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Heart
              className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#F5B700] text-[#F5B700]' : ''}`}
              aria-hidden="true"
            />
          </button>

          {!product.isAvailable && (
            <div className="absolute inset-0 bg-[#160508]/70 flex items-center justify-center pointer-events-none">
              <span className="text-xs font-bold text-[#F5B700]">Sold Out</span>
            </div>
          )}
        </div>

        <div className="p-3.5 sm:p-5 flex-1 flex flex-col items-center text-center gap-2">
          <div className="text-[11px] text-[#F5B700]/90 font-medium">
            Pure Veg · {product.categoryName}
          </div>

          <button
            type="button"
            onClick={() => navigate('food-detail', product.id)}
            className="space-y-1 cursor-pointer"
          >
            <h3 className="font-poster text-lg sm:text-xl font-bold uppercase tracking-wide text-[#FAF3E6] group-hover:text-[#F5B700] transition-colors leading-tight line-clamp-2">
              {product.name}
            </h3>
            <div className="flex items-baseline justify-center gap-2 font-mono tabular-nums">
              {hasVerifiedPrice ? (
                <>
                  <span className="text-base font-bold text-[#F5B700]">₹{displayPrice}</span>
                  {hasDiscount && (
                    <span className="text-xs text-[#FAF3E6]/55 line-through">₹{product.price}</span>
                  )}
                </>
              ) : (
                <span className="text-xs text-[#F5B700] font-semibold">
                  {isMrpItem ? 'MRP Rate' : 'Counter Rate'}
                </span>
              )}
            </div>
            <p className="text-xs text-[#FAF3E6]/74 leading-relaxed line-clamp-2 max-w-[260px]">
              {product.description}
            </p>
          </button>

          <div className="depth-cta mt-auto pt-2.5 w-full flex justify-center">
            {!product.isAvailable ? (
              <span className="px-4 py-2 text-xs text-[#FAF3E6]/55 border border-[#FAF3E6]/15 rounded-lg">
                Unavailable
              </span>
            ) : !hasVerifiedPrice ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#F5B700]/50 hover:bg-[#F5B700] text-[#F5B700] hover:text-[#1D0F0E] text-xs font-bold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isMrpItem ? 'Confirm' : 'Ask Price'}</span>
              </a>
            ) : cartQty === 0 ? (
              <button
                type="button"
                onClick={() => addToCart(product)}
                className="inline-flex items-center gap-1 px-5 py-2 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold transition-colors cursor-pointer"
              >
                <span>Add</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <div className="inline-flex items-center rounded-lg overflow-hidden bg-[#F5B700] text-[#1D0F0E]">
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${product.name}`}
                  onClick={() => updateCartQty(product.id, cartQty - 1)}
                  className="px-3 py-1.5 hover:bg-[#E0A800] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="px-2.5 text-xs font-mono font-bold tabular-nums">{cartQty}</span>
                <button
                  type="button"
                  aria-label={`Increase quantity of ${product.name}`}
                  onClick={() => updateCartQty(product.id, cartQty + 1)}
                  className="px-3 py-1.5 hover:bg-[#E0A800] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    </TiltCard3D>
  );
}
