import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import { ProductCard } from '../components/ProductCard';

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'rating';
type QuickMode = 'all' | 'popular' | 'quick';

export function MenuPage() {
  const { products, categories, routeParam, catalogLoading, isUsingDemoData } = useRoyalApp();
  const [selectedCategory, setSelectedCategory] = useState(routeParam || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickMode>('all');
  const [sortBy, setSortBy] = useState<SortMode>('featured');

  useEffect(() => {
    setSelectedCategory(routeParam || 'all');
  }, [routeParam]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
        if (quickFilter === 'popular' && !p.isPopular && !p.isFeatured) return false;
        if (quickFilter === 'quick' && p.prepTimeMinutes > 12) return false;
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.description.toLowerCase().includes(q) &&
          !p.categoryName.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const pa = a.discountPrice ?? a.price;
        const pb = b.discountPrice ?? b.price;
        if (sortBy === 'price-asc') return (pa || 99999) - (pb || 99999);
        if (sortBy === 'price-desc') return pb - pa;
        if (sortBy === 'rating') return (b.ratingAvg ?? 4.2) - (a.ratingAvg ?? 4.2);
        return Number(b.isFeatured) - Number(a.isFeatured);
      });
  }, [products, selectedCategory, searchQuery, quickFilter, sortBy]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-6 sm:space-y-8">
      <div className="text-center space-y-2 border-b border-[#D6AD60]/20 pb-6 sm:pb-8">
        <p className="font-script text-3xl text-[#D6AD60]">100% Pure Vegetarian</p>
        <h1 className="font-display text-2xl sm:text-5xl tracking-[0.12em] uppercase text-[#F5EFE4]">
          Our Complete Menu
        </h1>
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#A89F91]">
          {filtered.length} {filtered.length === 1 ? 'Dish' : 'Dishes'} · Official Menu Card Prices · 5% GST Extra
          {isUsingDemoData ? '' : ''}
        </p>
      </div>

      {/* Category Pill Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap border transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
              : 'bg-[#120F0C] text-[#F5EFE4]/80 border-[#D6AD60]/25 hover:border-[#D6AD60]'
          }`}
        >
          All Dishes
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap border transition-colors cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
                : 'bg-[#120F0C] text-[#F5EFE4]/80 border-[#D6AD60]/25 hover:border-[#D6AD60]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Search + Quick Filter + Sort Controls */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#D6AD60] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search paneer, dosa, thali, samosa..."
            className="w-full h-11 pl-10 pr-9 bg-[#120F0C] border border-[#D6AD60]/30 text-sm text-[#F5EFE4] placeholder:text-[#A89F91]/70 focus:outline-none focus:border-[#D6AD60]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A89F91] hover:text-[#D6AD60] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'popular', 'quick'] as QuickMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setQuickFilter(mode)}
              className={`px-3.5 h-10 text-[11px] font-medium border uppercase tracking-wider cursor-pointer ${
                quickFilter === mode
                  ? 'border-[#D6AD60] bg-[#D6AD60]/15 text-[#D6AD60]'
                  : 'border-[#D6AD60]/25 bg-[#120F0C] text-[#A89F91] hover:text-[#F5EFE4]'
              }`}
            >
              {mode === 'all' ? 'All Veg' : mode === 'popular' ? 'Bestsellers' : 'Quick ≤12m'}
            </button>
          ))}

          <div className="inline-flex items-center gap-2 h-10 px-3 border border-[#D6AD60]/25 bg-[#120F0C]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D6AD60]" />
            <select
              aria-label="Sort menu"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="bg-transparent text-xs text-[#F5EFE4] focus:outline-none cursor-pointer"
            >
              <option value="featured" className="bg-[#120F0C]">Featured</option>
              <option value="price-asc" className="bg-[#120F0C]">Price: Low to High</option>
              <option value="price-desc" className="bg-[#120F0C]">Price: High to Low</option>
              <option value="rating" className="bg-[#120F0C]">Highest Rated</option>
            </select>
          </div>
        </div>
      </div>

      {catalogLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {[...Array(8)].map((_, idx) => (
            <div key={idx} className="h-64 sm:h-80 bg-[#120F0C] border border-[#D6AD60]/15 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="gold-frame p-12 text-center space-y-4">
          <h2 className="font-display text-2xl text-[#D6AD60]">No Matching Dishes</h2>
          <p className="text-sm text-[#A89F91]">
            Try clearing your search or choosing another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
              setQuickFilter('all');
            }}
            className="px-6 h-10 border border-[#D6AD60] text-[#D6AD60] text-xs uppercase tracking-widest cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              highlightBadge={product.isFeatured ? 'Signature' : undefined}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function CategoriesPage() {
  const { categories, products, navigate } = useRoyalApp();

  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 space-y-10">
      <div className="text-center space-y-2 border-b border-[#D6AD60]/20 pb-8">
        <p className="font-script text-3xl text-[#D6AD60]">Crafted Collections</p>
        <h1 className="font-display text-3xl sm:text-5xl tracking-[0.12em] uppercase text-[#F5EFE4]">
          Food Specialties
        </h1>
        <p className="text-xs uppercase tracking-[0.22em] text-[#A89F91]">
          Explore all 10 pure vegetarian Batohi Dhaba menu categories
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => {
          const count = products.filter((p) => p.categoryId === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate('menu', cat.id)}
              className="group gold-frame text-left overflow-hidden flex flex-col cursor-pointer hover:border-[#D6AD60]/80 transition-all"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#080706]">
                {cat.imageUrl && (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0C0A08] via-transparent to-transparent" />
              </div>
              <div className="p-6 space-y-2 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl tracking-[0.08em] uppercase text-[#D6AD60]">
                    {cat.name}
                  </h2>
                  <span className="font-mono text-xs text-[#A89F91]">{count} dishes</span>
                </div>
                <p className="text-xs text-[#A89F91] leading-relaxed">{cat.description}</p>
                <span className="mt-auto pt-3 inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.18em] text-[#F5EFE4] group-hover:text-[#D6AD60]">
                  Explore <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
