import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, Phone, RefreshCw, Truck } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { ApiOrder } from '../../types/platform';
import { OrderTrackingView } from '../OrderTrackingView';

interface DeliveryDashboardProps {
  onOpenInvoice: (order: ApiOrder) => void;
}

export function DeliveryDashboard({ onOpenInvoice }: DeliveryDashboardProps) {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ orders: ApiOrder[] }>('/api/orders');
      setOrders(res.orders);
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load assigned deliveries.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const updateStatus = async (orderId: string, status: 'out_for_delivery' | 'delivered') => {
    setMessage(null);
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          note:
            status === 'out_for_delivery'
              ? 'Picked up and on the way to customer.'
              : 'Order handed over to customer.',
        }),
      });
      setMessage({
        type: 'ok',
        text: `Order updated to ${status.replace(/_/g, ' ')}.`,
      });
      await loadOrders();
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update order status.',
      });
    }
  };

  const markCodPaid = async (orderId: string) => {
    setMessage(null);
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus: 'PAID' }),
      });
      setMessage({ type: 'ok', text: 'Cash/counter payment marked as PAID.' });
      await loadOrders();
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update payment status.',
      });
    }
  };

  const activeCount = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-line-gold/80 rounded-xl p-5">
          <p className="text-xs text-muted">Assigned Deliveries</p>
          <p className="font-display text-3xl font-semibold text-gold mt-1 tabular-nums">
            {orders.length}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-5">
          <p className="text-xs text-muted">Active Right Now</p>
          <p className="font-display text-3xl font-semibold text-ink mt-1 tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="bg-surface border border-line-gold/80 rounded-xl p-5">
          <p className="text-xs text-muted">Completed</p>
          <p className="font-display text-3xl font-semibold text-emerald-300 mt-1 tabular-nums">
            {deliveredCount}
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void loadOrders()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-ink border border-line-gold bg-surface hover:border-gold rounded-full cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Refresh Deliveries
        </button>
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
          Loading assigned deliveries...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl p-10 text-center text-sm text-muted">
          No orders assigned to you yet. When a restaurant or admin dispatches an order to your account, it will appear here.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const cleanCustPhone = order.customerPhone.replace(/[^\d]/g, '');
            const waCust = cleanCustPhone
              ? `https://wa.me/${cleanCustPhone}?text=${encodeURIComponent(
                  `Namaste ${order.customerName}, I am your delivery partner for order ${order.orderNumber} from ${order.restaurantName}.`,
                )}`
              : '';
            return (
              <div
                key={order.id}
                className="bg-surface border border-line-gold/80 rounded-2xl p-4 space-y-3"
              >
                <OrderTrackingView order={order} onOpenInvoice={onOpenInvoice} />
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="text-ink font-medium">{order.customerName}</span>
                    {cleanCustPhone && (
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex items-center gap-1 text-gold hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        {order.customerPhone}
                      </a>
                    )}
                    {waCust && (
                      <a
                        href={waCust}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        WhatsApp Customer
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.status !== 'out_for_delivery' &&
                      order.status !== 'delivered' &&
                      order.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => void updateStatus(order.id, 'out_for_delivery')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-gold-ink bg-gold hover:bg-gold-hover rounded-full cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                          Out for Delivery
                        </button>
                      )}
                    {order.status !== 'delivered' && order.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => void updateStatus(order.id, 'delivered')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-950 bg-emerald-400 hover:bg-emerald-300 rounded-full cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Mark Delivered
                      </button>
                    )}
                    {order.paymentStatus === 'PENDING' && order.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => void markCodPaid(order.id)}
                        className="px-4 py-2 text-xs font-semibold text-gold border border-line-gold bg-canvas hover:border-gold rounded-full cursor-pointer"
                      >
                        Mark COD Collected
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
