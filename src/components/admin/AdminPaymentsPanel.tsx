import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Download,
  Percent,
  Plus,
  RotateCcw,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { toDateLabel } from '../../lib/firebase';
import type {
  CustomerOrder,
  RestaurantSettings,
  TransactionMethod,
  TransactionRecord,
  TransactionStatus,
  TransactionType,
} from '../../types/royal';

interface AdminPaymentsPanelProps {
  transactions: TransactionRecord[];
  orders: CustomerOrder[];
  settings: RestaurantSettings;
  canMutate: boolean;
  onSaveTransaction: (
    tx: {
      orderId?: string;
      orderNumber: string;
      userId?: string;
      customerName: string;
      type: TransactionType;
      method: TransactionMethod;
      status: TransactionStatus;
      grossAmount: number;
      taxAmount: number;
      commissionPercent: number;
      referenceId?: string;
      reason?: string;
    },
    existingId?: string,
  ) => Promise<void>;
  onUpdateTransactionStatus: (
    txId: string,
    status: TransactionStatus,
    extra?: { type?: TransactionType; reason?: string; referenceId?: string },
  ) => Promise<void>;
  onDeleteTransaction: (txId: string) => Promise<void>;
  onSaveSettings: (next: RestaurantSettings) => Promise<void>;
}

type FilterMode = 'ALL' | 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDS' | 'ORDERS';

function csvCell(v: unknown): string {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

export function AdminPaymentsPanel({
  transactions,
  orders,
  settings,
  canMutate,
  onSaveTransaction,
  onUpdateTransactionStatus,
  onDeleteTransaction,
  onSaveSettings,
}: AdminPaymentsPanelProps) {
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [commissionInput, setCommissionInput] = useState(
    String(settings.commissionPercent ?? 5),
  );

  const defaultComm = settings.commissionPercent ?? 5;

  const [form, setForm] = useState({
    orderId: '',
    orderNumber: '',
    userId: '',
    customerName: '',
    type: 'payment' as TransactionType,
    method: 'COD' as TransactionMethod,
    status: 'Paid' as TransactionStatus,
    grossAmount: 0,
    taxAmount: 0,
    commissionPercent: defaultComm,
    referenceId: '',
    reason: '',
  });

  const kpis = useMemo(() => {
    let grossPaid = 0;
    let totalRefunded = 0;
    let failedCount = 0;
    let failedValue = 0;
    let totalCommission = 0;
    let netPayout = 0;
    let pendingCod = 0;

    const trackedOrderNumbers = new Set<string>();
    for (const tx of transactions) {
      trackedOrderNumbers.add(tx.orderNumber);
      if (tx.status === 'Paid' && tx.type === 'payment') {
        grossPaid += Number(tx.grossAmount) || 0;
        totalCommission += Number(tx.commissionAmount) || 0;
        netPayout += Number(tx.netPayout) || 0;
      } else if (tx.status === 'Pending' && tx.type === 'payment') {
        pendingCod += Number(tx.grossAmount) || 0;
      }
      if (tx.type === 'refund' || tx.status === 'Refunded' || tx.status === 'Refund Requested') {
        if (tx.status === 'Refunded') totalRefunded += Number(tx.grossAmount) || 0;
      }
      if (tx.type === 'failed' || tx.status === 'Failed') {
        failedCount += 1;
        failedValue += Number(tx.grossAmount) || 0;
      }
    }

    for (const o of orders) {
      if (o.paymentStatus === 'Unpaid' && o.status !== 'Cancelled' && o.status !== 'Rejected') {
        if (!trackedOrderNumbers.has(o.orderNumber)) {
          pendingCod += Number(o.grandTotal) || 0;
        }
      }
    }

    return {
      grossPaid: Math.round(grossPaid * 100) / 100,
      pendingCod: Math.round(pendingCod * 100) / 100,
      totalRefunded: Math.round(totalRefunded * 100) / 100,
      failedCount,
      failedValue: Math.round(failedValue * 100) / 100,
      totalCommission: Math.round(totalCommission * 100) / 100,
      netPayout: Math.round(netPayout * 100) / 100,
    };
  }, [transactions, orders]);

  const filteredTx = useMemo(() => {
    return transactions.filter((tx) => {
      if (filter === 'PAID') return tx.status === 'Paid';
      if (filter === 'PENDING') return tx.status === 'Pending';
      if (filter === 'FAILED') return tx.type === 'failed' || tx.status === 'Failed';
      if (filter === 'REFUNDS')
        return tx.type === 'refund' || tx.status === 'Refund Requested' || tx.status === 'Refunded';
      return true;
    });
  }, [transactions, filter]);

  const previewCommission =
    form.type === 'failed'
      ? 0
      : Math.round(((Number(form.grossAmount) || 0) * (Number(form.commissionPercent) || 0)) / 100 * 100) / 100;
  const previewNet =
    form.type === 'failed'
      ? 0
      : Math.max(0, Math.round(((Number(form.grossAmount) || 0) - previewCommission) * 100) / 100);

  const openModal = (preset?: {
    type?: TransactionType;
    status?: TransactionStatus;
    order?: CustomerOrder;
  }) => {
    const o = preset?.order;
    setForm({
      orderId: o?.id || '',
      orderNumber: o?.orderNumber || `RT-${Date.now().toString().slice(-6)}`,
      userId: o?.userId || '',
      customerName: o?.customerName || '',
      type: preset?.type || 'payment',
      method: o?.paymentMethod === 'ONLINE_PENDING' ? 'ONLINE' : 'COD',
      status: preset?.status || (preset?.type === 'failed' ? 'Failed' : preset?.type === 'refund' ? 'Refund Requested' : 'Paid'),
      grossAmount: o?.grandTotal || 0,
      taxAmount: o?.taxAmount || 0,
      commissionPercent: defaultComm,
      referenceId: '',
      reason: '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canMutate) return;
    setBusy(true);
    try {
      await onSaveTransaction({
        orderId: form.orderId || undefined,
        orderNumber: form.orderNumber,
        userId: form.userId || undefined,
        customerName: form.customerName,
        type: form.type,
        method: form.method,
        status: form.status,
        grossAmount: Number(form.grossAmount) || 0,
        taxAmount: Number(form.taxAmount) || 0,
        commissionPercent: Number(form.commissionPercent) || 0,
        referenceId: form.referenceId,
        reason: form.reason,
      });
      setModalOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCommission = async () => {
    if (!canMutate) return;
    const pct = Math.max(0, Math.min(50, Number(commissionInput) || 0));
    setBusy(true);
    try {
      await onSaveSettings({ ...settings, commissionPercent: pct });
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    const header = [
      'Order #',
      'Customer',
      'Type',
      'Method',
      'Status',
      'Gross (INR)',
      'Tax (INR)',
      'Commission %',
      'Commission (INR)',
      'Net Payout (INR)',
      'Reference ID',
      'Reason',
      'Date',
    ].map(csvCell);
    const rows = transactions.map((tx) =>
      [
        tx.orderNumber,
        tx.customerName,
        tx.type,
        tx.method,
        tx.status,
        tx.grossAmount,
        tx.taxAmount,
        tx.commissionPercent,
        tx.commissionAmount,
        tx.netPayout,
        tx.referenceId || '',
        tx.reason || '',
        toDateLabel(tx.createdAt),
      ]
        .map(csvCell)
        .join(','),
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `batohi-payments-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusStyle = (status: TransactionStatus) => {
    switch (status) {
      case 'Paid':
        return 'border-[#2AA362]/50 bg-[#103828]/50 text-[#6EE7B7]';
      case 'Pending':
        return 'border-[#D6AD60]/50 bg-[#D6AD60]/12 text-[#D6AD60]';
      case 'Failed':
        return 'border-[#C94A4A]/50 bg-[#3D1515]/60 text-[#F2B5B5]';
      case 'Refund Requested':
        return 'border-[#C9812D]/50 bg-[#4C2F12]/50 text-[#F6BD7A]';
      case 'Refunded':
        return 'border-[#7C66D6]/50 bg-[#281E4C]/50 text-[#C4B5FD]';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D6AD60]/20 pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-[0.1em] text-[#D6AD60]">
            Payments &amp; Transactions
          </h1>
          <p className="text-xs text-[#A89F91]">
            Track payments, refunds, failed transactions, and commission payouts with automatic calculations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="px-3.5 h-9 border border-[#D6AD60]/40 text-xs text-[#D6AD60] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#D6AD60] hover:text-[#080706]"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          {canMutate && (
            <button
              type="button"
              onClick={() => openModal({ type: 'payment', status: 'Paid' })}
              className="px-4 h-9 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Record Entry
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: 'Gross Paid', value: `₹${kpis.grossPaid}`, icon: Wallet },
          { label: 'Pending COD', value: `₹${kpis.pendingCod}`, icon: Banknote },
          { label: 'Refunded', value: `₹${kpis.totalRefunded}`, icon: RotateCcw },
          { label: 'Failed Txns', value: `${kpis.failedCount} (₹${kpis.failedValue})`, icon: AlertTriangle },
          { label: 'Commission', value: `₹${kpis.totalCommission}`, icon: Percent },
          { label: 'Net Payout', value: `₹${kpis.netPayout}`, icon: CheckCircle2 },
        ].map((card) => (
          <div key={card.label} className="gold-frame p-3.5 space-y-1">
            <div className="flex items-center justify-between text-[#D6AD60]">
              <span className="text-[9px] uppercase tracking-[0.14em] text-[#A89F91]">
                {card.label}
              </span>
              <card.icon className="w-3.5 h-3.5" />
            </div>
            <p className="font-mono text-base font-semibold text-[#F5EFE4] tabular-nums">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Default Commission Setting Bar */}
      <div className="gold-frame p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs">
          <p className="text-[#D6AD60] font-semibold uppercase tracking-wider">
            Platform Commission Rate
          </p>
          <p className="text-[#A89F91]">
            Auto-applied to every new payment ledger entry to compute Commission &amp; Net Payout.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            type="number"
            min={0}
            max={50}
            step={0.5}
            disabled={!canMutate}
            value={commissionInput}
            onChange={(e) => setCommissionInput(e.target.value)}
            className="w-24 h-9 px-3 bg-[#080706] border border-[#D6AD60]/35 font-mono text-xs text-[#F5EFE4]"
          />
          <span className="text-xs text-[#A89F91]">%</span>
          {canMutate && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSaveCommission()}
              className="px-3.5 h-9 bg-[#D6AD60] text-[#080706] text-xs font-bold cursor-pointer"
            >
              Update Rate
            </button>
          )}
        </div>
      </div>

      {/* Filter Pills + Quick Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: `All (${transactions.length})` },
              { id: 'PAID', label: 'Paid' },
              { id: 'PENDING', label: 'Pending' },
              { id: 'REFUNDS', label: 'Refunds' },
              { id: 'FAILED', label: 'Failed' },
              { id: 'ORDERS', label: `From Orders (${orders.length})` },
            ] as { id: FilterMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider border cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
                  : 'bg-[#120F0C] text-[#F5EFE4]/75 border-[#D6AD60]/25 hover:border-[#D6AD60]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {canMutate && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => openModal({ type: 'refund', status: 'Refund Requested' })}
              className="px-3 h-8 border border-[#C9812D]/50 text-[#F6BD7A] text-[11px] cursor-pointer"
            >
              + Issue Refund
            </button>
            <button
              type="button"
              onClick={() => openModal({ type: 'failed', status: 'Failed' })}
              className="px-3 h-8 border border-[#C94A4A]/50 text-[#F2B5B5] text-[11px] cursor-pointer"
            >
              + Log Failed Txn
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="gold-frame overflow-x-auto">
        {filter === 'ORDERS' ? (
          orders.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#A89F91]">No live orders found.</p>
          ) : (
            <table className="w-full text-left text-xs min-w-[720px]">
              <thead className="border-b border-[#D6AD60]/25 bg-[#0D0B09] text-[10px] uppercase tracking-[0.16em] text-[#D6AD60]">
                <tr>
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Method / Status</th>
                  <th className="py-3 px-4">Grand Total</th>
                  <th className="py-3 px-4 text-right">Ledger Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6AD60]/12">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#15120E]/60">
                    <td className="py-3 px-4 font-mono text-[#D6AD60]">{o.orderNumber}</td>
                    <td className="py-3 px-4">
                      <p className="text-[#F5EFE4]">{o.customerName}</p>
                      <p className="text-[10px] text-[#A89F91]">{toDateLabel(o.createdAt)}</p>
                    </td>
                    <td className="py-3 px-4 text-[#A89F91]">
                      {o.paymentMethod} · <span className="text-[#F5EFE4]">{o.paymentStatus}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#F5EFE4]">₹{o.grandTotal}</td>
                    <td className="py-3 px-4 text-right">
                      {canMutate && (
                        <button
                          type="button"
                          onClick={() => openModal({ order: o, type: 'payment', status: o.paymentStatus === 'Paid' ? 'Paid' : 'Pending' })}
                          className="px-3 h-7 border border-[#D6AD60]/40 text-[#D6AD60] text-[11px] hover:bg-[#D6AD60] hover:text-[#080706] cursor-pointer"
                        >
                          Log to Ledger
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : filteredTx.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#A89F91]">
            No ledger entries match this filter. Use “Record Entry” or the “From Orders” tab to reconcile payments, refunds, or failed transactions.
          </p>
        ) : (
          <table className="w-full text-left text-xs min-w-[900px]">
            <thead className="border-b border-[#D6AD60]/25 bg-[#0D0B09] text-[10px] uppercase tracking-[0.16em] text-[#D6AD60]">
              <tr>
                <th className="py-3 px-4">Order / Ref</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Type / Method</th>
                <th className="py-3 px-4">Gross</th>
                <th className="py-3 px-4">Commission</th>
                <th className="py-3 px-4">Net Payout</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6AD60]/12">
              {filteredTx.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#15120E]/60">
                  <td className="py-3 px-4">
                    <p className="font-mono text-[#D6AD60]">{tx.orderNumber}</p>
                    {tx.referenceId && (
                      <p className="text-[10px] text-[#A89F91] font-mono">Ref: {tx.referenceId}</p>
                    )}
                    <p className="text-[10px] text-[#A89F91]">{toDateLabel(tx.createdAt)}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-[#F5EFE4]">{tx.customerName}</p>
                    {tx.reason && (
                      <p className="text-[10px] text-[#F6BD7A] mt-0.5 line-clamp-1">{tx.reason}</p>
                    )}
                  </td>
                  <td className="py-3 px-4 uppercase text-[10px] text-[#A89F91]">
                    <span className="text-[#F5EFE4]">{tx.type}</span> · {tx.method}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#F5EFE4]">₹{tx.grossAmount}</td>
                  <td className="py-3 px-4 font-mono text-[#D6AD60]">
                    ₹{tx.commissionAmount} ({tx.commissionPercent}%)
                  </td>
                  <td className="py-3 px-4 font-mono text-[#6EE7B7]">₹{tx.netPayout}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 text-[10px] border ${statusStyle(tx.status)}`}>
                      {tx.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {canMutate && (
                      <div className="flex items-center justify-end gap-1.5">
                        {tx.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => void onUpdateTransactionStatus(tx.id, 'Paid', { type: 'payment' })}
                            className="px-2 h-7 border border-[#2AA362]/50 text-[#6EE7B7] text-[10px] cursor-pointer"
                          >
                            Mark Paid
                          </button>
                        )}
                        {tx.status === 'Paid' && (
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateTransactionStatus(tx.id, 'Refunded', {
                                type: 'refund',
                                reason: tx.reason || 'Refunded by admin',
                              })
                            }
                            className="px-2 h-7 border border-[#C9812D]/50 text-[#F6BD7A] text-[10px] cursor-pointer"
                          >
                            Refund
                          </button>
                        )}
                        {tx.status === 'Refund Requested' && (
                          <button
                            type="button"
                            onClick={() => void onUpdateTransactionStatus(tx.id, 'Refunded', { type: 'refund' })}
                            className="px-2 h-7 border border-[#7C66D6]/50 text-[#C4B5FD] text-[10px] cursor-pointer"
                          >
                            Approve Refund
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void onDeleteTransaction(tx.id)}
                          className="p-1.5 border border-[#C94A4A]/45 text-[#F2B5B5] cursor-pointer"
                          aria-label="Delete transaction"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Record Transaction Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg gold-frame bg-[#0D0B09] p-6 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#D6AD60]/20 pb-3">
              <h2 className="font-display text-lg uppercase tracking-[0.1em] text-[#D6AD60]">
                Record Transaction
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#A89F91] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Order Number</label>
                <input
                  required
                  value={form.orderNumber}
                  onChange={(e) => setForm((f) => ({ ...f, orderNumber: e.target.value }))}
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs font-mono text-[#F5EFE4]"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Customer Name</label>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as TransactionType }))}
                  className="mt-1 w-full h-10 px-2 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                >
                  <option value="payment">Payment</option>
                  <option value="refund">Refund</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Method</label>
                <select
                  value={form.method}
                  onChange={(e) => setForm((f) => ({ ...f, method: e.target.value as TransactionMethod }))}
                  className="mt-1 w-full h-10 px-2 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                >
                  <option value="COD">COD</option>
                  <option value="UPI">UPI</option>
                  <option value="CARD">Card</option>
                  <option value="ONLINE">Online</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TransactionStatus }))}
                  className="mt-1 w-full h-10 px-2 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Failed">Failed</option>
                  <option value="Refund Requested">Refund Requested</option>
                  <option value="Refunded">Refunded</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Gross (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  required
                  value={form.grossAmount}
                  onChange={(e) => setForm((f) => ({ ...f, grossAmount: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs font-mono text-[#F5EFE4]"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Tax (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={form.taxAmount}
                  onChange={(e) => setForm((f) => ({ ...f, taxAmount: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs font-mono text-[#F5EFE4]"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Comm. %</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={form.commissionPercent}
                  onChange={(e) => setForm((f) => ({ ...f, commissionPercent: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs font-mono text-[#F5EFE4]"
                />
              </div>
            </div>

            <div className="p-3 bg-[#15120E] border border-[#D6AD60]/25 flex items-center justify-between text-xs font-mono">
              <span className="text-[#D6AD60]">Commission: ₹{previewCommission}</span>
              <span className="text-[#6EE7B7]">Net Payout: ₹{previewNet}</span>
            </div>

            <input
              placeholder="UPI / Bank Reference ID (optional)"
              value={form.referenceId}
              onChange={(e) => setForm((f) => ({ ...f, referenceId: e.target.value }))}
              className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs font-mono text-[#F5EFE4]"
            />

            <textarea
              rows={2}
              placeholder="Reason / Notes (required for refunds or failed transactions)"
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              className="w-full p-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 h-9 border border-[#D6AD60]/30 text-xs text-[#A89F91] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 h-9 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Save Entry'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
