import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, RefreshCw, RotateCcw, ShoppingBag, XCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type {
  ApiOrder,
  ApiRefund,
  ApiReservation,
} from '../../types/platform';
import { OrderTrackingView } from '../OrderTrackingView';

interface CustomerDashboardProps {
  onOpenInvoice: (order: ApiOrder) => void;
  onOpenReservation: () => void;
}

export function CustomerDashboard({
  onOpenInvoice,
  onOpenReservation,
}: CustomerDashboardProps) {
  const [tab, setTab] = useState<'orders' | 'reservations' | 'refunds'>('orders');
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [reservations, setReservations] = useState<ApiReservation[]>([]);
  const [refunds, setRefunds] = useState<ApiRefund[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, resvRes, refRes] = await Promise.all([
        apiRequest<{ orders: ApiOrder[] }>('/api/orders'),
        apiRequest<{ reservations: ApiReservation[] }>('/api/reservations'),
        apiRequest<{ refunds: ApiRefund[] }>('/api/refunds'),
      ]);
      setOrders(ordRes.orders);
      setReservations(resvRes.reservations);
      setRefunds(refRes.refunds);
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not load your account records.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCancelOrder = async (orderId: string) => {
    setMessage(null);
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
        body: JSON.stringify({
          reason: cancelReason.trim() || 'Cancelled by customer',
        }),
      });
      setCancelOrderId(null);
      setCancelReason('');
      setMessage({
        type: 'ok',
        text: 'Order cancelled. Paid orders automatically generate a refund request.',
      });
      await loadAll();
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to cancel order.',
      });
    }
  };

  const handleRequestRefund = async (orderId: string) => {
    if (refundReason.trim().length < 5) {
      setMessage({
        type: 'err',
        text: 'Please provide a brief reason (minimum 5 characters).',
      });
      return;
    }
    setMessage(null);
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/refund-request`, {
        method: 'POST',
        body: JSON.stringify({ reason: refundReason.trim() }),
      });
      setRefundOrderId(null);
      setRefundReason('');
      setMessage({ type: 'ok', text: 'Refund request submitted for review.' });
      await loadAll();
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to submit refund request.',
      });
    }
  };

  const handleCancelReservation = async (id: string) => {
    setMessage(null);
    try {
      await apiRequest(`/api/reservations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      setMessage({ type: 'ok', text: 'Table reservation cancelled.' });
      await loadAll();
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to cancel reservation.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-line-gold/80 rounded-xl p-5">
          <p className="text-xs text-muted">Total Orders</p>
          <p className="font-display text-3xl font-semibold text-gold mt-1 tabular-nums">
            {orders.length}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-5">
          <p className="text-xs text-muted">Table Reservations</p>
          <p className="font-display text-3xl font-semibold text-ink mt-1 tabular-nums">
            {reservations.length}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-5">
          <p className="text-xs text-muted">Refund Requests</p>
          <p className="font-display text-3xl font-semibold text-ink mt-1 tabular-nums">
            {refunds.length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface border border-line">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-full cursor-pointer ${
              tab === 'orders' ? 'bg-gold text-gold-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            My Orders
          </button>
          <button
            type="button"
            onClick={() => setTab('reservations')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-full cursor-pointer ${
              tab === 'reservations' ? 'bg-gold text-gold-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            Reservations
          </button>
          <button
            type="button"
            onClick={() => setTab('refunds')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-full cursor-pointer ${
              tab === 'refunds' ? 'bg-gold text-gold-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Refunds
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenReservation}
            className="px-4 py-2 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full cursor-pointer"
          >
            + Book Table
          </button>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink border border-line-gold bg-surface hover:border-gold rounded-full cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium ${
            message.type === 'ok'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-red-950/40 border-red-500/40 text-red-300'
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-muted">
          Loading your records...
        </div>
      ) : tab === 'orders' ? (
        orders.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl p-10 text-center text-sm text-muted">
            You have not placed any orders yet. Explore the menu to order now.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const canCancel = ['placed', 'confirmed'].includes(order.status);
              const canRefund =
                order.paymentStatus === 'PAID' &&
                !refunds.some((r) => r.orderId === order.id && r.status !== 'rejected');

              return (
                <div key={order.id} className="space-y-2">
                  <OrderTrackingView order={order} onOpenInvoice={onOpenInvoice} />
                  {(canCancel || canRefund) && (
                    <div className="flex flex-wrap items-center gap-2 px-1">
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() =>
                            setCancelOrderId(cancelOrderId === order.id ? null : order.id)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-300 border border-red-500/40 bg-red-950/30 hover:bg-red-950/60 rounded-full cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Cancel Order
                        </button>
                      )}
                      {canRefund && (
                        <button
                          type="button"
                          onClick={() =>
                            setRefundOrderId(refundOrderId === order.id ? null : order.id)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gold border border-line-gold bg-surface hover:border-gold rounded-full cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          Request Refund
                        </button>
                      )}
                    </div>
                  )}

                  {cancelOrderId === order.id && (
                    <div className="flex flex-col sm:flex-row gap-2 p-3 rounded-xl bg-surface border border-red-500/40">
                      <input
                        type="text"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="Reason for cancellation (optional)"
                        className="flex-1 h-9 px-3 rounded-lg border border-line-gold bg-canvas text-xs text-ink"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCancelOrder(order.id)}
                        className="h-9 px-4 text-xs font-semibold bg-red-600 hover:bg-red-500 text-white rounded-lg cursor-pointer"
                      >
                        Confirm Cancel
                      </button>
                    </div>
                  )}

                  {refundOrderId === order.id && (
                    <div className="flex flex-col sm:flex-row gap-2 p-3 rounded-xl bg-surface border border-line-gold">
                      <input
                        type="text"
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        placeholder="Describe issue for refund request..."
                        className="flex-1 h-9 px-3 rounded-lg border border-line-gold bg-canvas text-xs text-ink"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRequestRefund(order.id)}
                        className="h-9 px-4 text-xs font-semibold bg-gold hover:bg-gold-hover text-gold-ink rounded-lg cursor-pointer"
                      >
                        Submit Request
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : tab === 'reservations' ? (
        reservations.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl p-10 text-center text-sm text-muted">
            No table reservations yet. Book a table for your next highway stop.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reservations.map((resv) => (
              <div
                key={resv.id}
                className="bg-surface border border-line-gold/70 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-gold">{resv.bookingCode}</p>
                    <h3 className="font-display text-lg font-semibold text-ink">
                      {resv.restaurantName}
                    </h3>
                  </div>
                  <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full capitalize border border-line-gold text-gold bg-gold-soft">
                    {resv.status}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  {resv.date} · {resv.timeSlot} · {resv.guests} guests · {resv.seatingPreference}
                </p>
                {resv.notes && <p className="text-xs text-ink/85">Note: {resv.notes}</p>}
                {['pending', 'confirmed'].includes(resv.status) && (
                  <button
                    type="button"
                    onClick={() => void handleCancelReservation(resv.id)}
                    className="mt-2 px-3 py-1.5 text-xs font-medium text-red-300 border border-red-500/40 rounded-full hover:bg-red-950/40 cursor-pointer"
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      ) : refunds.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl p-10 text-center text-sm text-muted">
          No refund requests found.
        </div>
      ) : (
        <div className="space-y-3">
          {refunds.map((ref) => (
            <div
              key={ref.id}
              className="bg-surface border border-line-gold/70 rounded-xl p-5 flex flex-wrap items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="font-mono text-xs text-gold">{ref.orderNumber}</p>
                <p className="text-sm font-semibold text-ink">₹{ref.amount}</p>
                <p className="text-xs text-muted">{ref.reason}</p>
                {ref.adminNote && (
                  <p className="text-xs text-ink/85">Admin note: {ref.adminNote}</p>
                )}
                {ref.refundReference && (
                  <p className="text-xs text-emerald-300 font-mono">
                    Ref: {ref.refundReference}
                  </p>
                )}
              </div>
              <span className="px-2.5 py-1 text-[11px] font-semibold rounded-full capitalize border border-line-gold bg-gold-soft text-gold">
                {ref.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
