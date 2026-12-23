import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Clock,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import { ProductCard } from '../components/ProductCard';
import { toDateLabel } from '../lib/firebase';

export function FoodDetailPage({ productId }: { productId: string | null }) {
  const {
    products,
    reviews,
    settings,
    user,
    wishlistIds,
    navigate,
    addToCart,
    toggleWishlist,
    submitReview,
    notify,
  } = useRoyalApp();

  const product = products.find((p) => p.id === productId) ?? products[0];
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl text-[#D6AD60]">Dish Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('menu')}
          className="px-6 h-11 border border-[#D6AD60] text-[#D6AD60] text-xs uppercase tracking-widest cursor-pointer"
        >
          Back to Menu
        </button>
      </div>
    );
  }

  const isSaved = wishlistIds.includes(product.id);
  const hasVerifiedPrice = product.price > 0;
  const displayPrice = product.discountPrice ?? product.price;
  const hasDiscount =
    hasVerifiedPrice &&
    typeof product.discountPrice === 'number' &&
    product.discountPrice < product.price;
  const dishReviews = reviews.filter((r) => !r.productId || r.productId === product.id);
  const related = products
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 3);

  const waHref = `https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
    hasVerifiedPrice
      ? `Hello ${settings.name}, I would like to enquire about "${product.name}" (₹${displayPrice}).`
      : `Hello ${settings.name}, please share today's rate and availability for "${product.name}".`,
  )}`;

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify('Please sign in to post a review.', 'info');
      navigate('login');
      return;
    }
    if (comment.trim().length < 4) {
      notify('Please share a brief comment about the dish.', 'error');
      return;
    }
    setPosting(true);
    try {
      await submitReview(rating, comment, product.id);
      setComment('');
      setRating(5);
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 space-y-16">
      <button
        type="button"
        onClick={() => navigate('menu')}
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#A89F91] hover:text-[#D6AD60] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Menu
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-6 gold-frame depth-shadow-gold overflow-hidden p-2 perspective-stage">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full aspect-[4/3] object-cover"
          />
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#A89F91]">
            <span className="inline-flex items-center gap-1.5 text-[#D6AD60]">
              <span className="w-2 h-2 rounded-full bg-[#2AA362]" />
              100% Pure Vegetarian
            </span>
            <span>·</span>
            <span>{product.categoryName}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#D6AD60]" /> {product.prepTimeMinutes} min
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-[0.06em] uppercase text-[#F5EFE4] leading-tight">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-baseline gap-3 font-mono tabular-nums">
            {hasVerifiedPrice ? (
              <>
                <span className="text-3xl font-semibold text-[#D6AD60]">₹{displayPrice}</span>
                {hasDiscount && (
                  <span className="text-lg text-[#A89F91] line-through">₹{product.price}</span>
                )}
                <span className="text-xs font-sans uppercase tracking-widest text-[#A89F91]">
                  Official Menu Rate · +5% GST
                </span>
              </>
            ) : (
              <span className="text-base sm:text-lg font-sans uppercase tracking-[0.14em] text-[#D6AD60]">
                {product.name.toLowerCase().includes('mrp')
                  ? 'Billed at Printed MRP'
                  : 'Price Confirmed at Counter / WhatsApp'}
              </span>
            )}
          </div>

          <p className="text-sm text-[#F5EFE4]/80 leading-relaxed max-w-xl">
            {product.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {hasVerifiedPrice ? (
              <>
                <div className="inline-flex items-center border border-[#D6AD60]/50 bg-[#120F0C]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-4 h-12 text-[#D6AD60] hover:bg-[#1C1813] cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 font-mono text-sm font-semibold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(20, q + 1))}
                    className="px-4 h-12 text-[#D6AD60] hover:bg-[#1C1813] cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!product.isAvailable}
                  onClick={() => addToCart(product, qty)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-8 h-12 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-[0.18em] disabled:opacity-50 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{product.isAvailable ? 'Add to Cart' : 'Unavailable'}</span>
                </button>
              </>
            ) : (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-8 h-12 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-[0.18em]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Ask Price on WhatsApp</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => void toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="w-12 h-12 border border-[#D6AD60]/40 hover:border-[#D6AD60] inline-flex items-center justify-center text-[#D6AD60] cursor-pointer"
            >
              <Heart className={`w-5 h-5 ${isSaved ? 'fill-[#D6AD60]' : ''}`} />
            </button>
          </div>

          <div className="pt-4 border-t border-[#D6AD60]/18">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs text-[#D6AD60] hover:underline"
            >
              <MessageCircle className="w-4 h-4" /> Call / WhatsApp {settings.phone}
            </a>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-[#D6AD60]/20 pt-12">
        <div className="lg:col-span-5 gold-frame p-6 space-y-4 self-start">
          <h2 className="font-display text-xl tracking-[0.1em] uppercase text-[#D6AD60]">
            Write a Review
          </h2>
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="cursor-pointer"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= rating ? 'fill-[#D6AD60] text-[#D6AD60]' : 'text-[#A89F91]/40'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your honest experience..."
              className="w-full p-3 bg-[#080706] border border-[#D6AD60]/30 text-sm text-[#F5EFE4] placeholder:text-[#A89F91]/60 focus:outline-none focus:border-[#D6AD60]"
            />
            <button
              type="submit"
              disabled={posting}
              className="px-6 h-10 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer disabled:opacity-60"
            >
              {posting ? 'Posting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl tracking-[0.1em] uppercase text-[#F5EFE4]">
            Guest Reviews ({dishReviews.length})
          </h2>
          {dishReviews.length === 0 ? (
            <p className="text-sm text-[#A89F91]">
              Be the first guest to post a website review for this dish.
            </p>
          ) : (
            <div className="space-y-3">
              {dishReviews.slice(0, 6).map((rev) => (
                <div key={rev.id} className="gold-frame p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-[#D6AD60]">{rev.userName}</p>
                    <span className="text-[11px] text-[#A89F91]">{toDateLabel(rev.createdAt)}</span>
                  </div>
                  <div className="flex gap-1">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-[#D6AD60] text-[#D6AD60]" />
                    ))}
                  </div>
                  <p className="text-xs text-[#F5EFE4]/80 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <div className="space-y-6 border-t border-[#D6AD60]/20 pt-12">
          <h2 className="font-display text-2xl tracking-[0.12em] uppercase text-[#D6AD60]">
            More in {product.categoryName}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
