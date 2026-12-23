import {
  CheckCircle2,
  Clock,
  FileText,
  MessageCircle,
  Truck,
  XCircle,
} from 'lucide-react';
import type { ApiOrder, OrderStatus } from '../types/platform';

interface OrderTrackingViewProps {
  order: ApiOrder;
  onOpenInvoice: (order: ApiOrder) => void;
}

const STEPS: Array<{ id: OrderStatus; label: string }> = [
  { id: 'placed', label: 'Placed' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
];

const PAYMENT_BADGE: Record<ApiOrder['paymentStatus'], string> = {
  PAID: 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300',
  PENDING: 'bg-amber-950/50 border-amber-500/40 text-amber-300',
  FAILED: 'bg-red-950/60 border-red-500/50 text-red-300',
  REFUNDED: 'bg-sky-950/60 border-sky-500/50 text-sky-300',
};

export function OrderTrackingView({ order, onOpenInvoice }: OrderTrackingViewProps) {
  const isCancelled = order.status === 'cancelled';
  const currentStepIndex = STEPS.findIndex((s) => s.id === order.status);
  const cleanRestPhone = order.restaurantPhone.replace(/[^\d]/g, '');
  const waHref = cleanRestPhone
    ? `https://wa.me/${cleanRestPhone}?text=${encodeURIComponent(
        `Namaste ${order.restaurantName}, checking status for Order ${order.orderNumber} (Total ₹${order.grandTotal}).`,
      )}`
    : '';

  return (
    <div className="bg-canvas border border-line-gold/70 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-gold">
              {order.orderNumber}
            </span>
            <span
              className={`px-2 py-0.5 text-[11px] font-semibold border rounded-full ${
                PAYMENT_BADGE[order.paymentStatus]
              }`}
            >
              {order.paymentMethod.replace(/_/g, ' ')} · {order.paymentStatus}
            </span>
          </div>
          <p className="text-xs text-muted mt-1">
            {order.restaurantName} · {order.serviceType.replace(/_/g, ' ')} ·{' '}
            {new Date(order.createdAt).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>

        <div className="text-right">
          <p className="text-base font-semibold text-ink tabular-nums">
            ₹{order.grandTotal}
          </p>
          <div className="flex items-center justify-end gap-2 mt-1.5">
            <button
              type="button"
              onClick={() => onOpenInvoice(order)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gold border border-line-gold bg-surface hover:border-gold rounded-full cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              GST Invoice
            </button>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink border border-line-gold bg-surface hover:border-gold hover:text-gold rounded-full"
              >
                <MessageCircle className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Live Status Progress */}
      {isCancelled ? (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-xs text-red-200">
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Order cancelled
            {order.cancellationReason ? ` — ${order.cancellationReason}` : ''}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
          {STEPS.map((step, idx) => {
            const done = idx <= currentStepIndex;
            const active = idx === currentStepIndex;
            return (
              <div
                key={step.id}
                className={`p-2 rounded-lg border text-center transition-colors ${
                  active
                    ? 'bg-gold-soft border-gold text-gold'
                    : done
                      ? 'bg-surface border-line-gold text-ink'
                      : 'bg-surface/40 border-line/60 text-muted'
                }`}
              >
                <div className="flex justify-center mb-1">
                  {step.id === 'out_for_delivery' ? (
                    <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : done ? (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                  )}
                </div>
                <p className="text-[11px] font-medium leading-tight">{step.label}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Items summary */}
      <div className="text-xs text-muted border-t border-line/60 pt-3 space-y-1">
        <p className="text-ink font-medium">
          {order.items.map((it) => `${it.name} × ${it.quantity}`).join(', ')}
        </p>
        {order.assignedDeliveryPartnerName && (
          <p className="text-gold">
            Delivery Partner: {order.assignedDeliveryPartnerName}
          </p>
        )}
        {order.deliveryAddress && (
          <p>Address: {order.deliveryAddress}</p>
        )}
      </div>

      {/* Real backend timeline */}
      {order.timeline.length > 0 && (
        <div className="border-t border-line/60 pt-3 space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted">
            Order Timeline
          </p>
          <ul className="space-y-1.5">
            {[...order.timeline].reverse().map((ev, i) => (
              <li
                key={`${ev.timestamp}-${i}`}
                className="flex items-start justify-between gap-3 text-xs"
              >
                <span className="text-ink">
                  <span className="text-gold font-medium capitalize">
                    {ev.status.replace(/_/g, ' ')}
                  </span>{' '}
                  — {ev.note}
                </span>
                <span className="text-muted shrink-0 tabular-nums">
                  {new Date(ev.timestamp).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
