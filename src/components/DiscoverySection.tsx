import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  LocateFixed,
  MapPin,
  Plus,
  Search,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { ApiCoupon, ApiRestaurant } from '../types/platform';
import { ResilientImage } from './ResilientImage';

interface DiscoverySectionProps {
  restaurants: ApiRestaurant[];
  selectedRestaurantId: string;
  onSelectRestaurant: (restaurant: ApiRestaurant) => void;
  onReloadRestaurants: (params?: {
    search?: string;
    city?: string;
    pureVeg?: boolean;
    lat?: number;
    lng?: number;
  }) => Promise<void>;
  onRegisterRestaurant: () => void;
  onReserveForRestaurant: (restaurant: ApiRestaurant) => void;
}

export function DiscoverySection({
  restaurants,
  selectedRestaurantId,
  onSelectRestaurant,
  onReloadRestaurants,
  onRegisterRestaurant,
  onReserveForRestaurant,
}: DiscoverySectionProps) {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [pureVegOnly, setPureVegOnly] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState('');
  const [coupons, setCoupons] = useState<ApiCoupon[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    void apiRequest<{ coupons: ApiCoupon[] }>('/api/coupons/public')
      .then((res) => setCoupons(res.coupons))
      .catch(() => setCoupons([]));
  }, []);

  const cities = useMemo(() => {
    const set = new Set<string>();
    for (const r of restaurants) {
      if (r.city) set.add(r.city);
    }
    return Array.from(set).sort();
  }, [restaurants]);

  const handleApplyFilters = (next?: {
    search?: string;
    city?: string;
    pureVeg?: boolean;
    lat?: number;
    lng?: number;
  }) => {
    void onReloadRestaurants({
      search: next?.search ?? search,
      city: next?.city ?? city,
      pureVeg: next?.pureVeg ?? pureVegOnly,
      lat: next?.lat ?? coords?.lat,
      lng: next?.lng ?? coords?.lng,
    });
  };

  const handleNearMe = () => {
    if (!navigator.geolocation) {
      setLocationNote('Location services are not available in this browser.');
      return;
    }
    setLocating(true);
    setLocationNote('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCoords(nextCoords);
        setLocating(false);
        setLocationNote('Sorted by nearest distance from your current location.');
        handleApplyFilters({ lat: nextCoords.lat, lng: nextCoords.lng });
      },
      () => {
        setLocating(false);
        setLocationNote(
          'Location permission denied. You can still search by restaurant name or city.',
        );
      },
      { timeout: 8000 },
    );
  };

  const handleCopyCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      setCopiedCode(null);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setCity('');
    setPureVegOnly(false);
    setCoords(null);
    setLocationNote('');
    void onReloadRestaurants({});
  };

  const hasFilters = Boolean(search.trim() || city || pureVegOnly || coords);

  return (
    <section
      id="discover"
      aria-labelledby="discover-heading"
      className="bg-canvas border-t border-line py-14 sm:py-20 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-3 text-xs font-medium tracking-[0.18em] text-gold">
              <span>MULTI-RESTAURANT PLATFORM</span>
              <span className="w-8 h-px bg-gold/60" aria-hidden="true" />
            </div>
            <h2
              id="discover-heading"
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink"
              style={{ textWrap: 'balance' }}
            >
              Discover <span className="text-gold">Kitchens &amp; Menus</span>
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Browse verified partner restaurants, compare live menus with GST billing,
              or register your own restaurant on the platform.
            </p>
          </div>

          <button
            type="button"
            onClick={onRegisterRestaurant}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.3]" aria-hidden="true" />
            Register Your Restaurant
          </button>
        </div>

        {/* Search & Location Filter Bar */}
        <div className="bg-surface border border-line-gold rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                handleApplyFilters({ search: e.target.value });
              }}
              placeholder="Search restaurant, dish, locality, or highway..."
              aria-label="Search restaurants"
              className="w-full h-11 pl-10 pr-9 rounded-full border border-line-gold bg-canvas text-sm text-ink placeholder:text-muted/70 focus:border-gold focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  handleApplyFilters({ search: '' });
                }}
                aria-label="Clear restaurant search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-gold cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {cities.length > 0 && (
              <select
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  handleApplyFilters({ city: e.target.value });
                }}
                aria-label="Filter by city"
                className="h-11 px-4 rounded-full border border-line-gold bg-canvas text-sm text-ink focus:border-gold focus:outline-none"
              >
                <option value="">All cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => {
                const next = !pureVegOnly;
                setPureVegOnly(next);
                handleApplyFilters({ pureVeg: next });
              }}
              className={`h-11 px-4 rounded-full text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pureVegOnly
                  ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
                  : 'bg-canvas border-line-gold text-muted hover:text-ink'
              }`}
            >
              Pure Veg
            </button>

            <button
              type="button"
              onClick={handleNearMe}
              disabled={locating}
              className="h-11 px-4 rounded-full text-sm font-medium border border-line-gold bg-canvas text-gold hover:border-gold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <LocateFixed className="w-4 h-4" aria-hidden="true" />
              {locating ? 'Locating...' : 'Near Me'}
            </button>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-11 px-3.5 text-xs font-medium text-muted hover:text-gold cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {locationNote && (
          <p className="text-xs text-muted -mt-4">{locationNote}</p>
        )}

        {/* Active Public Coupons */}
        {coupons.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-gold">
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>LIVE OFFERS &amp; COUPONS</span>
            </div>
            <div className="flex flex-wrap gap-3">
              {coupons.map((coupon) => (
                <button
                  key={coupon.id}
                  type="button"
                  onClick={() => void handleCopyCoupon(coupon.code)}
                  className="group bg-surface border border-dashed border-gold/50 hover:border-gold rounded-xl px-4 py-3 text-left transition-colors flex items-center gap-3 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-gold tracking-wide">
                        {coupon.code}
                      </span>
                      <span className="text-xs text-ink font-medium">
                        {coupon.type === 'percentage'
                          ? `${coupon.value}% OFF`
                          : `₹${coupon.value} OFF`}
                      </span>
                    </div>
                    <p className="text-xs text-muted mt-0.5">
                      {coupon.title}
                      {coupon.minOrderAmount > 0
                        ? ` · Min ₹${coupon.minOrderAmount}`
                        : ''}
                    </p>
                  </div>
                  <span className="text-gold shrink-0">
                    {copiedCode === coupon.code ? (
                      <Check className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 opacity-75 group-hover:opacity-100" aria-hidden="true" />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Restaurant Cards */}
        {restaurants.length === 0 ? (
          <div className="bg-surface border border-line-gold rounded-2xl p-10 text-center space-y-3">
            <p className="font-display text-xl font-semibold text-ink">
              No matching restaurants found
            </p>
            <p className="text-sm text-muted">
              Try clearing your search filters or register a new restaurant on the platform.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 px-5 py-2.5 text-sm font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full cursor-pointer"
            >
              Show all restaurants
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {restaurants.map((rest) => {
              const isSelected = rest.id === selectedRestaurantId;
              const rating = rest.platformRating ?? rest.externalRating;
              const reviewCount =
                rest.platformReviewCount > 0
                  ? rest.platformReviewCount
                  : rest.externalReviewCount;

              return (
                <article
                  key={rest.id}
                  className={`bg-surface rounded-2xl overflow-hidden border transition-colors flex flex-col ${
                    isSelected
                      ? 'border-gold ring-1 ring-gold/30'
                      : 'border-line hover:border-line-gold'
                  }`}
                >
                  <div className="relative aspect-[16/10] bg-surface-elevated overflow-hidden">
                    <ResilientImage
                      src={rest.heroImage}
                      alt={rest.name}
                      fallbackTitle={rest.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0a08]/90 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                      {rest.isPureVeg && (
                        <span className="px-2.5 py-1 text-[11px] font-semibold bg-[#0b0a08]/85 border border-emerald-500/50 text-emerald-300 rounded-full">
                          Pure Veg
                        </span>
                      )}
                      {rest.isFlagship && (
                        <span className="px-2.5 py-1 text-[11px] font-semibold bg-gold text-gold-ink rounded-full">
                          Flagship
                        </span>
                      )}
                    </div>
                    {rating !== null && (
                      <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0b0a08]/90 border border-line-gold text-xs text-ink tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-gold text-gold" aria-hidden="true" />
                        <span className="font-semibold">{rating.toFixed(1)}</span>
                        {reviewCount ? (
                          <span className="text-muted">
                            ({reviewCount.toLocaleString('en-IN')})
                          </span>
                        ) : null}
                      </div>
                    )}
                    {rest.distanceKm !== null && (
                      <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#0b0a08]/90 border border-line-gold text-[11px] font-medium text-gold tabular-nums">
                        {rest.distanceKm} km away
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col gap-3">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-ink">
                        {rest.name}
                      </h3>
                      <p className="text-xs text-gold mt-0.5 line-clamp-1">
                        {rest.cuisineSummary}
                      </p>
                    </div>

                    <div className="space-y-1.5 text-xs text-muted">
                      <p className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-gold shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="line-clamp-2">
                          {rest.locality ? `${rest.locality}, ` : ''}
                          {rest.city}
                          {rest.state ? `, ${rest.state}` : ''}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
                        <span>
                          {rest.openingHours} · {rest.avgCost} for one
                        </span>
                      </p>
                    </div>

                    <div className="pt-3 mt-auto border-t border-line/70 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectRestaurant(rest)}
                        className={`flex-1 h-10 px-4 text-xs sm:text-sm font-semibold rounded-full transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-gold-soft border border-gold text-gold'
                            : 'bg-gold hover:bg-gold-hover text-gold-ink'
                        }`}
                      >
                        {isSelected ? 'Viewing Menu' : `View Menu (${rest.menuCount})`}
                      </button>
                      <button
                        type="button"
                        onClick={() => onReserveForRestaurant(rest)}
                        className="h-10 px-4 text-xs sm:text-sm font-medium text-ink border border-line-gold bg-canvas hover:border-gold hover:text-gold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Book Table
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
