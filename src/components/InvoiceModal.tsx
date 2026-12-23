import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import type { ApiOrder } from '../types/platform';

interface InvoiceModalProps {
  order: ApiOrder | null;
  onClose: () => void;
}

export function InvoiceModal({ order, onClose }: InvoiceModalProps) {
  useEffect(() => {
    if (!order) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [order, onClose]);

  if (!order) return null;

  const invoiceDate = new Date(order.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`GST Invoice ${order.invoiceNumber}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white text-neutral-900 rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-neutral-100 border-b border-neutral-200 flex items-center justify-between gap-4 print:hidden">
          <span className="text-sm font-semibold text-neutral-800">
            Tax Invoice · {order.invoiceNumber}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-full cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:bg-neutral-200 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6 text-sm">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-neutral-200">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-neutral-900">
                {order.restaurantName}
              </h2>
              <p className="text-xs text-neutral-600 max-w-xs leading-relaxed">
                {order.restaurantAddress}
              </p>
              <p className="text-xs text-neutral-600 tabular-nums">
                Phone: {order.restaurantPhone}
              </p>
            </div>

            <div className="sm:text-right space-y-1">
              <p className="text-xs font-semibold tracking-wider text-neutral-500">
                TAX INVOICE
              </p>
              <p className="font-semibold text-neutral-900 tabular-nums">
                {order.invoiceNumber}
              </p>
              <p className="text-xs text-neutral-600 tabular-nums">
                Order: {order.orderNumber}
              </p>
              <p className="text-xs text-neutral-600">{invoiceDate}</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <p className="font-semibold text-neutral-500">Billed To</p>
              <p className="font-semibold text-neutral-900">{order.customerName}</p>
              <p className="text-neutral-600 tabular-nums">{order.customerPhone}</p>
              <p className="text-neutral-600">{order.customerEmail}</p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="font-semibold text-neutral-500">Order &amp; Payment</p>
              <p className="text-neutral-900 capitalize">
                {order.serviceType.replace('_', ' ')} · {order.paymentMethod}
              </p>
              <p className="text-neutral-600">
                Payment Status:{' '}
                <strong className="text-neutral-900">{order.paymentStatus}</strong>
              </p>
              <p className="text-neutral-600">{order.deliveryAddress}</p>
            </div>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-y border-neutral-300 text-xs text-neutral-600">
                <th className="py-2.5 font-semibold">Item</th>
                <th className="py-2.5 font-semibold text-right">Qty</th>
                <th className="py-2.5 font-semibold text-right">Rate</th>
                <th className="py-2.5 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-xs sm:text-sm">
              {order.items.map((item) => (
                <tr key={item.itemId}>
                  <td className="py-2.5 text-neutral-900">{item.name}</td>
                  <td className="py-2.5 text-right tabular-nums text-neutral-700">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-neutral-700">
                    ₹{item.unitPrice.toFixed(2)}
                  </td>
                  <td className="py-2.5 text-right tabular-nums font-medium text-neutral-900">
                    ₹{item.lineTotal.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end pt-2">
            <div className="w-full max-w-xs space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span className="tabular-nums">₹{order.subtotal.toFixed(2)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({order.couponCode})</span>
                  <span className="tabular-nums">
                    -₹{order.discountAmount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Taxable Value</span>
                <span className="tabular-nums">₹{order.taxableAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>CGST (2.5%)</span>
                <span className="tabular-nums">₹{order.cgstAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>SGST (2.5%)</span>
                <span className="tabular-nums">₹{order.sgstAmount.toFixed(2)}</span>
              </div>
              {order.deliveryFee > 0 && (
                <div className="flex justify-between text-neutral-600">
                  <span>Delivery Charge</span>
                  <span className="tabular-nums">₹{order.deliveryFee.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-neutral-300 text-base font-bold text-neutral-900">
                <span>Grand Total</span>
                <span className="tabular-nums">₹{order.grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-neutral-500 pt-4 border-t border-neutral-200 text-center">
            This is a computer-generated GST tax invoice for {order.orderNumber}. Thank you for dining with {order.restaurantName}.
          </p>
        </div>
      </div>
    </div>
  );
}
