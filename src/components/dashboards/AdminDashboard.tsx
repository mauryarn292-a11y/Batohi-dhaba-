import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Check,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type {
  ApiCoupon,
  ApiOrder,
  ApiRefund,
  ApiRestaurant,
  ApiSettlement,
  OrderStatus,
  PublicUser,
  RefundStatus,
  RestaurantStatus,
} from '../../types/platform';
import { OrderTrackingView } from '../OrderTrackingView';

interface AdminDashboardProps {
  onOpenInvoice: (order: ApiOrder) => void;
  onRestaurantsUpdated: () => Promise<void>;
}

interface AdminKpis {
  totalRestaurants: number;
  pendingRestaurants: number;
  totalUsers: number;
  totalOrders: number;
  totalGmv: number;
  totalGst: number;
  totalCommission: number;
  pendingRefunds: number;
  pendingSettlementAmount: number;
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

export function AdminDashboard({
  onOpenInvoice,
  onRestaurantsUpdated,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<
    'restaurants' | 'orders' | 'users' | 'coupons' | 'refunds' | 'settlements'
  >('restaurants');
  const [kpis, setKpis] = useState<AdminKpis>({
    totalRestaurants: 0,
    pendingRestaurants: 0,
    totalUsers: 0,
    totalOrders: 0,
    totalGmv: 0,
    totalGst: 0,
    totalCommission: 0,
    pendingRefunds: 0,
    pendingSettlementAmount: 0,
  });
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [restaurants, setRestaurants] = useState<ApiRestaurant[]>([]);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [coupons, setCoupons] = useState<ApiCoupon[]>([]);
  const [refunds, setRefunds] = useState<ApiRefund[]>([]);
  const [settlements, setSettlements] = useState<ApiSettlement[]>([]);
  const [partners, setPartners] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [utrInputs, setUtrInputs] = useState<Record<string, string>>({});
  const [refundRefInputs, setRefundRefInputs] = useState<Record<string, string>>({});
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    title: '',
    description: '',
    type: 'percentage' as 'percentage' | 'flat',
    value: '10',
    minOrderAmount: '300',
    maxDiscount: '150',
    restaurantId: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, restRes, ordRes, cpnRes, refRes, setRes, prtRes] = await Promise.all([
        apiRequest<{ kpis: AdminKpis; users: PublicUser[] }>('/api/admin/overview'),
        apiRequest<{ restaurants: ApiRestaurant[] }>('/api/restaurants?includeAll=true'),
        apiRequest<{ orders: ApiOrder[] }>('/api/orders'),
        apiRequest<{ coupons: ApiCoupon[] }>('/api/coupons'),
        apiRequest<{ refunds: ApiRefund[] }>('/api/refunds'),
        apiRequest<{ settlements: ApiSettlement[] }>('/api/settlements'),
        apiRequest<{ partners: PublicUser[] }>('/api/delivery/partners'),
      ]);
      setKpis(ovRes.kpis);
      setUsers(ovRes.users);
      setRestaurants(restRes.restaurants);
      setOrders(ordRes.orders);
      setCoupons(cpnRes.coupons);
      setRefunds(refRes.refunds);
      setSettlements(setRes.settlements);
      setPartners(prtRes.partners);
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load admin overview.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRestaurantUpdate = async (
    restId: string,
    patch: { status?: RestaurantStatus; commissionPercent?: number; gstRatePercent?: number },
  ) => {
    setMsg(null);
    try {
      await apiRequest(`/api/restaurants/${encodeURIComponent(restId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setMsg({ type: 'ok', text: 'Restaurant settings updated.' });
      await loadAll();
      await onRestaurantsUpdated();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Status update failed.' });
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
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Assignment failed.' });
    }
  };

  const handleMarkPaid = async (orderId: string) => {
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus: 'PAID' }),
      });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Payment update failed.' });
    }
  };

  const handleCreateCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiRequest('/api/coupons', {
        method: 'POST',
        body: JSON.stringify({
          ...newCoupon,
          restaurantId: newCoupon.restaurantId || null,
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
        restaurantId: '',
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

  const handleRefundAction = async (refundId: string, status: RefundStatus) => {
    setMsg(null);
    try {
      await apiRequest(`/api/refunds/${encodeURIComponent(refundId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          refundReference: refundRefInputs[refundId]?.trim() || undefined,
        }),
      });
      setMsg({ type: 'ok', text: `Refund marked ${status}.` });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Refund update failed.' });
    }
  };

  const handleGenerateSettlement = async (restaurantId: string) => {
    setMsg(null);
    try {
      await apiRequest('/api/settlements/generate', {
        method: 'POST',
        body: JSON.stringify({ restaurantId }),
      });
      setMsg({ type: 'ok', text: 'Settlement batch generated for delivered & paid orders.' });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'No unsettled orders.' });
    }
  };

  const handleMarkSettlementPaid = async (settlementId: string) => {
    const ref = utrInputs[settlementId]?.trim() || '';
    if (ref.length < 3) {
      setMsg({ type: 'err', text: 'Please enter a payout UTR / bank reference first.' });
      return;
    }
    setMsg(null);
    try {
      await apiRequest(`/api/settlements/${encodeURIComponent(settlementId)}/mark-paid`, {
        method: 'PATCH',
        body: JSON.stringify({ payoutReference: ref }),
      });
      setMsg({ type: 'ok', text: 'Settlement marked as PAID.' });
      await loadAll();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to mark paid.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Restaurants</p>
          <p className="font-display text-2xl font-semibold text-gold mt-1 tabular-nums">
            {kpis.totalRestaurants}
          </p>
          {kpis.pendingRestaurants > 0 && (
            <p className="text-[11px] text-amber-300">{kpis.pendingRestaurants} pending</p>
          )}
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Users</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
            {kpis.totalUsers}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Orders / GMV</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
            ₹{kpis.totalGmv}
          </p>
          <p className="text-[11px] text-muted">{kpis.totalOrders} orders</p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">GST Collected</p>
          <p className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
            ₹{kpis.totalGst}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Commission</p>
          <p className="font-display text-2xl font-semibold text-emerald-300 mt-1 tabular-nums">
            ₹{kpis.totalCommission}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-4">
          <p className="text-xs text-muted">Pending Refunds</p>
          <p className="font-display text-2xl font-semibold text-amber-300 mt-1 tabular-nums">
            {kpis.pendingRefunds}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-surface border border-line">
          {(
            [
              { id: 'restaurants', label: 'Restaurants', icon: Store },
              { id: 'orders', label: 'All Orders', icon: ShoppingBag },
              { id: 'users', label: 'Users', icon: Users },
              { id: 'coupons', label: 'Coupons', icon: Tag },
              { id: 'refunds', label: 'Refunds', icon: RotateCcw },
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
          Loading Super Admin console...
        </div>
      ) : tab === 'restaurants' ? (
        <div className="space-y-4">
          {restaurants.map((rest) => (
            <div
              key={rest.id}
              className="bg-surface border border-line-gold/70 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-lg font-semibold text-ink">{rest.name}</h3>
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
                  {rest.address} · {rest.phone} · {rest.menuCount} dishes
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-1.5 text-xs text-muted">
                  Comm %
                  <input
                    type="number"
                    min="0"
                    max="50"
                    defaultValue={rest.commissionPercent}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val !== rest.commissionPercent) {
                        void handleRestaurantUpdate(rest.id, { commissionPercent: val });
                      }
                    }}
                    className="w-16 h-8 px-2 rounded-lg border border-line-gold bg-canvas text-xs text-ink"
                  />
                </label>

                <label className="inline-flex items-center gap-1.5 text-xs text-muted">
                  GST %
                  <input
                    type="number"
                    min="0"
                    max="28"
                    defaultValue={rest.gstRatePercent}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val !== rest.gstRatePercent) {
                        void handleRestaurantUpdate(rest.id, { gstRatePercent: val });
                      }
                    }}
                    className="w-16 h-8 px-2 rounded-lg border border-line-gold bg-canvas text-xs text-ink"
                  />
                </label>

                <select
                  value={rest.status}
                  onChange={(e) =>
                    void handleRestaurantUpdate(rest.id, {
                      status: e.target.value as RestaurantStatus,
                    })
                  }
                  className="h-8 px-3 rounded-full border border-line-gold bg-canvas text-xs text-ink"
                >
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                  <option value="suspended">Suspended</option>
                </select>

                <button
                  type="button"
                  onClick={() => void handleGenerateSettlement(rest.id)}
                  className="h-8 px-3.5 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full cursor-pointer"
                >
                  Settle Payout
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'orders' ? (
        orders.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-muted">
            No platform orders yet.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-surface border border-line-gold/80 rounded-2xl p-4 space-y-3"
              >
                <OrderTrackingView order={order} onOpenInvoice={onOpenInvoice} />
                <div className="flex flex-wrap items-center gap-2.5">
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
                  <span className="text-xs text-muted ml-auto tabular-nums">
                    Comm: ₹{order.commissionAmount} · Net: ₹{order.restaurantNetPayout}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'users' ? (
        <div className="bg-surface border border-line rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line text-muted uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-medium text-ink">{u.name}</td>
                  <td className="py-3 px-4 text-muted">{u.email}</td>
                  <td className="py-3 px-4 text-muted tabular-nums">{u.phone}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-gold-soft border border-line-gold text-gold capitalize">
                      {u.role.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-muted">
                    {new Date(u.createdAt).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'coupons' ? (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCoupon}
            className="bg-surface border border-line-gold rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-7 gap-3"
          >
            <input
              type="text"
              required
              placeholder="CODE"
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
                setNewCoupon((p) => ({ ...p, type: e.target.value as 'percentage' | 'flat' }))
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
            <select
              value={newCoupon.restaurantId}
              onChange={(e) => setNewCoupon((p) => ({ ...p, restaurantId: e.target.value }))}
              className="h-10 px-3 rounded-xl border border-line-gold bg-canvas text-xs text-ink"
            >
              <option value="">All Restaurants</option>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-gold hover:bg-gold-hover text-gold-ink text-xs font-semibold cursor-pointer"
            >
              + Create
            </button>
          </form>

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
                    {cpn.type === 'percentage' ? `${cpn.value}% OFF` : `₹${cpn.value} OFF`} · Min ₹
                    {cpn.minOrderAmount} · Used {cpn.usedCount}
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
        </div>
      ) : tab === 'refunds' ? (
        refunds.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-muted">
            No refund requests yet.
          </div>
        ) : (
          <div className="space-y-3">
            {refunds.map((ref) => (
              <div
                key={ref.id}
                className="bg-surface border border-line-gold/70 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-gold">{ref.orderNumber}</p>
                    <p className="text-sm font-semibold text-ink">
                      {ref.customerName} · ₹{ref.amount}
                    </p>
                    <p className="text-xs text-muted">{ref.reason}</p>
                  </div>
                  <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full capitalize border border-line-gold bg-gold-soft text-gold">
                    {ref.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Refund UTR / Reference"
                    value={refundRefInputs[ref.id] ?? ''}
                    onChange={(e) =>
                      setRefundRefInputs((p) => ({ ...p, [ref.id]: e.target.value }))
                    }
                    className="h-8 px-3 rounded-lg border border-line-gold bg-canvas text-xs text-ink"
                  />
                  {(['approved', 'processed', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void handleRefundAction(ref.id, st)}
                      className="h-8 px-3 text-xs font-medium capitalize rounded-full border border-line-gold bg-canvas hover:border-gold text-ink cursor-pointer"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      ) : settlements.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-muted">
          No settlements yet. Click &ldquo;Settle Payout&rdquo; on any restaurant in the Restaurants
          tab once it has paid &amp; delivered orders.
        </div>
      ) : (
        <div className="space-y-3">
          {settlements.map((s) => (
            <div
              key={s.id}
              className="bg-surface border border-line-gold/70 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-mono text-xs text-gold">{s.settlementCode}</p>
                <p className="font-semibold text-ink">{s.restaurantName}</p>
                <p className="text-xs text-muted">
                  {s.orderCount} orders · Gross ₹{s.grossOrderAmount} · Commission ₹
                  {s.commissionAmount} · Net ₹{s.netPayoutAmount}
                </p>
                {s.payoutReference && (
                  <p className="text-xs text-emerald-300 font-mono">UTR: {s.payoutReference}</p>
                )}
              </div>

              {s.status === 'paid' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  PAID
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="UTR / Bank Reference"
                    value={utrInputs[s.id] ?? ''}
                    onChange={(e) => setUtrInputs((p) => ({ ...p, [s.id]: e.target.value }))}
                    className="h-9 px-3 rounded-lg border border-line-gold bg-canvas text-xs text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => void handleMarkSettlementPaid(s.id)}
                    className="h-9 px-4 text-xs font-semibold bg-gold hover:bg-gold-hover text-gold-ink rounded-full cursor-pointer"
                  >
                    Mark Paid
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
