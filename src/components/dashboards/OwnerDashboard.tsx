import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  Plus,
  RefreshCw,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type {
  ApiCoupon,
  ApiOrder,
  ApiReservation,
  ApiRestaurant,
  ApiSettlement,
  OrderStatus,
  PublicUser,
} from '../../types/platform';
import { OrderTrackingView } from '../OrderTrackingView';

interface OwnerDashboardProps {
  onOpenInvoice: (order: ApiOrder) => void;
  onRestaurantsUpdated: () => Promise<void>;
}

interface OwnerKpis {
  restaurantsCount: number;
  totalOrders: number;
  activeOrders: number;
  pendingReservations: number;
  revenue: number;
  netEarned: number;
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'placed',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export function OwnerDashboard({
  onOpenInvoice,
  onRestaurantsUpdated,
}: OwnerDashboardProps) {
  const [tab, setTab] = useState<
    'restaurants' | 'menu' | 'orders' | 'reservations' | 'coupons' | 'settlements'
  >('restaurants');
  const [kpis, setKpis] = useState<OwnerKpis>({
    restaurantsCount: 0,
    totalOrders: 0,
    activeOrders: 0,
    pendingReservations: 0,
    revenue: 0,
    netEarned: 0,
  });
  const [restaurants, setRestaurants] = useState<ApiRestaurant[]>([]);
  const [selectedRestId, setSelectedRestId] = useState<string>('');
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [reservations, setReservations] = useState<ApiReservation[]>([]);
  const [coupons, setCoupons] = useState<ApiCoupon[]>([]);
  const [settlements, setSettlements] = useState<ApiSettlement[]>([]);
  const [partners, setPartners] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Register restaurant form
  const [newRest, setNewRest] = useState({
    name: '',
    tagline: '',
    cuisineSummary: '',
    locality: '',
    city: '',
    address: '',
    phone: '',
    openingHours: 'Mon – Sun, 9:00 AM – 11:00 PM',
    avgCost: '₹200 – ₹400',
    gstNumber: '',
    isPureVeg: true,
  });

  // Add menu item form
  const [newDish, setNewDish] = useState({
    categoryTitle: 'Signature Dishes',
    subcategory: 'Specials',
    name: '',
    price: '',
    note: '',
    isChefsSpecial: false,
    isVeg: true,
  });

  // Coupon form
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    title: '',
    description: '',
    type: 'percentage' as 'percentage' | 'flat',
    value: '10',
    minOrderAmount: '300',
    maxDiscount: '150',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, ordRes, resvRes, cpnRes, setRes, prtRes] = await Promise.all([
        apiRequest<{ kpis: OwnerKpis; restaurants: ApiRestaurant[] }>('/api/owner/overview'),
        apiRequest<{ orders: ApiOrder[] }>('/api/orders'),
        apiRequest<{ reservations: ApiReservation[] }>('/api/reservations'),
        apiRequest<{ coupons: ApiCoupon[] }>('/api/coupons'),
        apiRequest<{ settlements: ApiSettlement[] }>('/api/settlements'),
        apiRequest<{ partners: PublicUser[] }>('/api/delivery/partners'),
      ]);
      setKpis(ovRes.kpis);
      setRestaurants(ovRes.restaurants);
      setSelectedRestId((prev) =>
        prev && ovRes.restaurants.some((r) => r.id === prev)
          ? prev
          : ovRes.restaurants[0]?.id ?? '',
      );
      setOrders(ordRes.orders);
      setReservations(resvRes.reservations);
      setCoupons(cpnRes.coupons);
      setSettlements(setRes.settlements);
      setPartners(prtRes.partners);
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load owner dashboard.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const activeRest = restaurants.find((r) => r.id === selectedRestId) ?? restaurants[0] ?? null;

  const handleRegisterRestaurant = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiRequest('/api/restaurants', {
        method: 'POST',
        body: JSON.stringify(newRest),
      });
      setNewRest({
        name: '',
        tagline: '',
        cuisineSummary: '',
        locality: '',
        city: '',
        address: '',
        phone: '',
        openingHours: 'Mon – Sun, 9:00 AM – 11:00 PM',
        avgCost: '₹200 – ₹400',
        gstNumber: '',
        isPureVeg: true,
      });
      setMsg({
        type: 'ok',
        text: 'Restaurant submitted! It will appear on the public listing once approved by Super Admin.',
      });
      await loadAll();
      await onRestaurantsUpdated();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to register restaurant.',
      });
    }
  };

  const handleAddDish = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeRest) return;
    setMsg(null);
    try {
      await apiRequest(`/api/restaurants/${encodeURIComponent(activeRest.id)}/menu`, {
        method: 'POST',
        body: JSON.stringify({
          ...newDish,
          price: newDish.price === '' ? null : Number(newDish.price),
        }),
      });
      setNewDish({
        categoryTitle: newDish.categoryTitle,
        subcategory: newDish.subcategory,
        name: '',
        price: '',
        note: '',
        isChefsSpecial: false,
        isVeg: true,
      });
      setMsg({ type: 'ok', text: 'Dish added to menu.' });
      await loadAll();
      await onRestaurantsUpdated();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to add dish.',
      });
    }
  };

  const handleToggleDish = async (restId: string, itemId: string, isAvailable: boolean) => {
    try {
      await apiRequest(
        `/api/restaurants/${encodeURIComponent(restId)}/menu/${encodeURIComponent(itemId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isAvailable: !isAvailable }),
        },
      );
      await loadAll();
      await onRestaurantsUpdated();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to update dish.' });
    }
  };

  const handleDeleteDish = async (restId: string, itemId: string) => {
    try {
      await apiRequest(
        `/api/restaurants/${encodeURIComponent(restId)}/menu/${encodeURIComponent(itemId)}`,
        { method: 'DELETE' },
      );
      setMsg({ type: 'ok', text: 'Dish deleted.' });
      await loadAll();
      await onRestaurantsUpdated();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to delete dish.' });
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMsg({ type: 'ok', text: `Order moved to ${status.replace(/_/g, ' ')}.` });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to update order.' });
    }
  };

  const handleAssignDelivery = async (orderId: string, deliveryPartnerId: string) => {
    if (!deliveryPartnerId) return;
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/assign-delivery`, {
        method: 'PATCH',
        body: JSON.stringify({ deliveryPartnerId }),
      });
      setMsg({ type: 'ok', text: 'Delivery partner assigned.' });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to assign partner.' });
    }
  };

  const handleMarkPaid = async (orderId: string) => {
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus: 'PAID' }),
      });
      setMsg({ type: 'ok', text: 'Order payment marked PAID.' });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to mark paid.' });
    }
  };

  const handleReservationStatus = async (id: string, status: 'confirmed' | 'completed' | 'cancelled') => {
    try {
      await apiRequest(`/api/reservations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMsg({ type: 'ok', text: `Reservation ${status}.` });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to update reservation.' });
    }
  };

  const handleCreateCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeRest) return;
    setMsg(null);
    try {
      await apiRequest('/api/coupons', {
        method: 'POST',
        body: JSON.stringify({
          ...newCoupon,
          restaurantId: activeRest.id,
          value: Number(newCoupon.value),
          minOrderAmount: Number(newCoupon.minOrderAmount) || 0,
          maxDiscount: newCoupon.maxDiscount ? Number(newCoupon.maxDiscount) : null,
        }),
      });
      setNewCoupon({
        code: '',
        title: '',
        description: '',
        type: 'percentage',
        value: '10',
        minOrderAmount: '300',
        maxDiscount: '150',
      });
      setMsg({ type: 'ok', text: 'Coupon created.' });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to create coupon.' });
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await apiRequest(`/api/coupons/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to delete coupon.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Restaurants</p>
          <p className="font-display text-2xl font-semibold text-gold mt-1 tabular-nums">
            {kpis.restaurantsCount}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Orders</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
            {kpis.totalOrders}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Active</p>
          <p className="font-display text-2xl font-semibold text-gold mt-1 tabular-nums">
            {kpis.activeOrders}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Pending Tables</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
            {kpis.pendingReservations}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Taxable Sales</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
            ₹{kpis.revenue}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Net Earned</p>
          <p className="font-display text-2xl font-semibold text-emerald-300 mt-1 tabular-nums">
            ₹{kpis.netEarned}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-surface border border-line">
          {(
            [
              { id: 'restaurants', label: 'Restaurants', icon: Store },
              { id: 'menu', label: 'Menu CRUD', icon: UtensilsCrossed },
              { id: 'orders', label: 'Orders', icon: ShoppingBag },
              { id: 'reservations', label: 'Tables', icon: CalendarDays },
              { id: 'coupons', label: 'Coupons', icon: Tag },
              { id: 'settlements', label: 'Settlements', icon: Wallet },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full cursor-pointer whitespace-nowrap ${
                  tab === t.id ? 'bg-gold text-gold-ink' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink border border-line-gold bg-surface hover:border-gold rounded-full cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium ${
            msg.type === 'ok'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-red-950/40 border-red-500/40 text-red-300'
          }`}
        >
          {msg.text}
        </div>
      )}

      {loading ? (
        <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-muted">
          Loading owner portal...
        </div>
      ) : tab === 'restaurants' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-surface border border-line-gold rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-ink">
              Register a New Restaurant
            </h2>
            <form onSubmit={handleRegisterRestaurant} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Restaurant Name *"
                value={newRest.name}
                onChange={(e) => setNewRest((p) => ({ ...p, name: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
              />
              <input
                type="text"
                placeholder="Tagline (e.g., Authentic Highway Kitchen)"
                value={newRest.tagline}
                onChange={(e) => setNewRest((p) => ({ ...p, tagline: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
              />
              <input
                type="text"
                placeholder="Cuisines (e.g., North Indian · South Indian · Chaat)"
                value={newRest.cuisineSummary}
                onChange={(e) => setNewRest((p) => ({ ...p, cuisineSummary: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Locality"
                  value={newRest.locality}
                  onChange={(e) => setNewRest((p) => ({ ...p, locality: e.target.value }))}
                  className="h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
                />
                <input
                  type="text"
                  required
                  placeholder="City *"
                  value={newRest.city}
                  onChange={(e) => setNewRest((p) => ({ ...p, city: e.target.value }))}
                  className="h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Full Address *"
                value={newRest.address}
                onChange={(e) => setNewRest((p) => ({ ...p, address: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="tel"
                  required
                  placeholder="Phone / WhatsApp *"
                  value={newRest.phone}
                  onChange={(e) => setNewRest((p) => ({ ...p, phone: e.target.value }))}
                  className="h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
                />
                <input
                  type="text"
                  placeholder="GSTIN (optional)"
                  value={newRest.gstNumber}
                  onChange={(e) => setNewRest((p) => ({ ...p, gstNumber: e.target.value }))}
                  className="h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Opening Hours"
                  value={newRest.openingHours}
                  onChange={(e) => setNewRest((p) => ({ ...p, openingHours: e.target.value }))}
                  className="h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
                />
                <input
                  type="text"
                  placeholder="Avg Cost (e.g., ₹200–400)"
                  value={newRest.avgCost}
                  onChange={(e) => setNewRest((p) => ({ ...p, avgCost: e.target.value }))}
                  className="h-10 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={newRest.isPureVeg}
                  onChange={(e) => setNewRest((p) => ({ ...p, isPureVeg: e.target.checked }))}
                />
                Pure Vegetarian Restaurant
              </label>
              <button
                type="submit"
                className="w-full h-11 rounded-full bg-gold hover:bg-gold-hover text-gold-ink text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Submit Restaurant for Approval
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-xl font-semibold text-ink">
              Your Registered Restaurants ({restaurants.length})
            </h2>
            {restaurants.length === 0 ? (
              <div className="bg-surface border border-line rounded-2xl p-8 text-sm text-muted text-center">
                No restaurants registered yet. Use the form to add your restaurant.
              </div>
            ) : (
              restaurants.map((rest) => (
                <div
                  key={rest.id}
                  className="bg-surface border border-line-gold/70 rounded-xl p-5 flex flex-wrap items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-semibold text-ink">
                        {rest.name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded-full capitalize border ${
                          rest.status === 'approved'
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                            : rest.status === 'pending'
                              ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                              : 'bg-red-950/60 border-red-500/40 text-red-300'
                        }`}
                      >
                        {rest.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted">
                      {rest.address} · {rest.phone}
                    </p>
                    <p className="text-xs text-gold">
                      {rest.menuCount} dishes · GST {rest.gstRatePercent}% · Platform Commission{' '}
                      {rest.commissionPercent}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRestId(rest.id);
                      setTab('menu');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full cursor-pointer"
                  >
                    Manage Menu
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : tab === 'menu' ? (
        activeRest ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs text-muted">Select Restaurant:</label>
              <select
                value={activeRest.id}
                onChange={(e) => setSelectedRestId(e.target.value)}
                className="h-10 px-4 rounded-full border border-line-gold bg-surface text-sm text-ink"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <form
              onSubmit={handleAddDish}
              className="bg-surface border border-line-gold rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-6 gap-3"
            >
              <input
                type="text"
                required
                placeholder="Dish name *"
                value={newDish.name}
                onChange={(e) => setNewDish((p) => ({ ...p, name: e.target.value }))}
                className="lg:col-span-2 h-10 px-3 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
              />
              <input
                type="text"
                placeholder="Category"
                value={newDish.categoryTitle}
                onChange={(e) => setNewDish((p) => ({ ...p, categoryTitle: e.target.value }))}
                className="h-10 px-3 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
              />
              <input
                type="text"
                placeholder="Subcategory"
                value={newDish.subcategory}
                onChange={(e) => setNewDish((p) => ({ ...p, subcategory: e.target.value }))}
                className="h-10 px-3 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
              />
              <input
                type="number"
                min="0"
                placeholder="Price ₹ (optional)"
                value={newDish.price}
                onChange={(e) => setNewDish((p) => ({ ...p, price: e.target.value }))}
                className="h-10 px-3 rounded-xl border border-line-gold bg-canvas text-sm text-ink"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-gold hover:bg-gold-hover text-gold-ink text-xs font-semibold cursor-pointer"
              >
                + Add Dish
              </button>
            </form>

            <div className="bg-surface border border-line rounded-2xl divide-y divide-line/60">
              {activeRest.menu.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted">
                  No dishes yet. Add your first dish above.
                </p>
              ) : (
                activeRest.menu.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">{item.name}</p>
                      <p className="text-xs text-muted">
                        {item.categoryTitle} · {item.subcategory}
                        {item.note ? ` · ${item.note}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-gold tabular-nums">
                        {typeof item.price === 'number' ? `₹${item.price}` : 'On menu'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleToggleDish(activeRest.id, item.id, item.isAvailable)
                        }
                        className={`px-3 py-1 text-[11px] font-semibold rounded-full border cursor-pointer ${
                          item.isAvailable
                            ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                            : 'bg-red-950/50 border-red-500/40 text-red-300'
                        }`}
                      >
                        {item.isAvailable ? 'Available' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteDish(activeRest.id, item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="p-1.5 text-muted hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-muted">
            Register a restaurant first to manage its menu.
          </div>
        )
      ) : tab === 'orders' ? (
        orders.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-muted">
            No orders received yet.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-surface border border-line-gold/80 rounded-2xl p-4 space-y-3"
              >
                <OrderTrackingView order={order} onOpenInvoice={onOpenInvoice} />
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <select
                    value={order.status}
                    onChange={(e) =>
                      void handleOrderStatus(order.id, e.target.value as OrderStatus)
                    }
                    className="h-9 px-3 rounded-full border border-line-gold bg-canvas text-xs text-ink"
                  >
                    {ORDER_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>

                  {partners.length > 0 && (
                    <select
                      value={order.assignedDeliveryPartnerId ?? ''}
                      onChange={(e) => void handleAssignDelivery(order.id, e.target.value)}
                      className="h-9 px-3 rounded-full border border-line-gold bg-canvas text-xs text-ink"
                    >
                      <option value="">Assign delivery partner...</option>
                      {partners.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.phone})
                        </option>
                      ))}
                    </select>
                  )}

                  {order.paymentStatus === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => void handleMarkPaid(order.id)}
                      className="h-9 px-4 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full cursor-pointer"
                    >
                      Mark Paid
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'reservations' ? (
        reservations.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-muted">
            No table reservations yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reservations.map((resv) => (
              <div
                key={resv.id}
                className="bg-surface border border-line-gold/70 rounded-xl p-5 space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-mono text-xs text-gold">{resv.bookingCode}</p>
                    <p className="font-semibold text-ink">{resv.customerName}</p>
                    <p className="text-xs text-muted">{resv.customerPhone}</p>
                  </div>
                  <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full capitalize border border-line-gold text-gold bg-gold-soft">
                    {resv.status}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  {resv.restaurantName} · {resv.date} · {resv.timeSlot} · {resv.guests} guests (
                  {resv.seatingPreference})
                </p>
                {resv.notes && <p className="text-xs text-ink/85">Note: {resv.notes}</p>}
                <div className="flex flex-wrap gap-2 pt-2">
                  {(['confirmed', 'completed', 'cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void handleReservationStatus(resv.id, st)}
                      className="px-3 py-1 text-[11px] font-medium capitalize rounded-full border border-line-gold bg-canvas hover:border-gold text-ink cursor-pointer"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'coupons' ? (
        <div className="space-y-6">
          {activeRest && (
            <form
              onSubmit={handleCreateCoupon}
              className="bg-surface border border-line-gold rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-6 gap-3"
            >
              <input
                type="text"
                required
                placeholder="CODE (e.g. SAVE10)"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                className="h-10 px-3 rounded-xl border border-line-gold bg-canvas text-xs text-ink font-mono"
              />
              <input
                type="text"
                required
                placeholder="Offer Title"
                value={newCoupon.title}
                onChange={(e) => setNewCoupon((p) => ({ ...p, title: e.target.value }))}
                className="lg:col-span-2 h-10 px-3 rounded-xl border border-line-gold bg-canvas text-xs text-ink"
              />
              <select
                value={newCoupon.type}
                onChange={(e) =>
                  setNewCoupon((p) => ({
                    ...p,
                    type: e.target.value as 'percentage' | 'flat',
                  }))
                }
                className="h-10 px-3 rounded-xl border border-line-gold bg-canvas text-xs text-ink"
              >
                <option value="percentage">% Off</option>
                <option value="flat">Flat ₹</option>
              </select>
              <input
                type="number"
                min="1"
                required
                placeholder="Value"
                value={newCoupon.value}
                onChange={(e) => setNewCoupon((p) => ({ ...p, value: e.target.value }))}
                className="h-10 px-3 rounded-xl border border-line-gold bg-canvas text-xs text-ink"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-gold hover:bg-gold-hover text-gold-ink text-xs font-semibold cursor-pointer"
              >
                + Create
              </button>
            </form>
          )}
          {coupons.length === 0 ? (
            <p className="text-sm text-muted text-center py-6">No coupons created yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {coupons.map((cpn) => (
                <div
                  key={cpn.id}
                  className="bg-surface border border-line-gold/70 rounded-xl p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold text-gold">{cpn.code}</p>
                    <p className="text-xs text-ink mt-0.5">{cpn.title}</p>
                    <p className="text-[11px] text-muted mt-1">
                      {cpn.type === 'percentage' ? `${cpn.value}% OFF` : `₹${cpn.value} OFF`} · Min
                      ₹{cpn.minOrderAmount} · Used {cpn.usedCount}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCoupon(cpn.id)}
                    aria-label={`Delete coupon ${cpn.code}`}
                    className="text-muted hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : settlements.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-muted">
          No settlements generated yet. Super Admin generates payouts from delivered &amp; paid
          orders.
        </div>
      ) : (
        <div className="space-y-3">
          {settlements.map((s) => (
            <div
              key={s.id}
              className="bg-surface border border-line-gold/70 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-mono text-xs text-gold">{s.settlementCode}</p>
                <p className="font-semibold text-ink">{s.restaurantName}</p>
                <p className="text-xs text-muted">
                  {s.orderCount} orders · Gross ₹{s.grossOrderAmount} · Commission ₹
                  {s.commissionAmount}
                </p>
                {s.payoutReference && (
                  <p className="text-xs text-emerald-300 font-mono">UTR: {s.payoutReference}</p>
                )}
              </div>
              <div className="text-right">
                <p className="font-display text-xl font-semibold text-emerald-300 tabular-nums">
                  ₹{s.netPayoutAmount}
                </p>
                <span className="text-[11px] uppercase tracking-wider text-gold font-semibold">
                  {s.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
