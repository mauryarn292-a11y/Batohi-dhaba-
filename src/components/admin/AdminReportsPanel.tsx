import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { toDateLabel } from '../../lib/firebase';
import type {
  CustomerOrder,
  MenuProduct,
  TransactionRecord,
  UserProfile,
} from '../../types/royal';

interface AdminReportsPanelProps {
  orders: CustomerOrder[];
  customers: UserProfile[];
  products: MenuProduct[];
  transactions: TransactionRecord[];
}

type RangePreset = 'TODAY' | '7D' | '30D' | 'ALL' | 'CUSTOM';

const PIE_COLORS = ['#D6AD60', '#244E9C', '#9A520B', '#1F7A4C', '#4C36A8', '#66635C', '#A63232'];

function toDateObj(val: unknown): Date | null {
  if (!val) return null;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate();
  }
  if (val instanceof Date) return val;
  if (typeof val === 'string') {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function csvCell(value: unknown): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, header: string[], rows: unknown[][]) {
  const csv = [header.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminReportsPanel({
  orders,
  customers,
  products,
  transactions,
}: AdminReportsPanelProps) {
  const [range, setRange] = useState<RangePreset>('30D');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return orders.filter((o) => {
      if (range === 'ALL') return true;
      const dt = toDateObj(o.createdAt);
      if (!dt) return range === '30D';
      const ms = dt.getTime();
      if (range === 'TODAY') return ms >= startOfToday;
      if (range === '7D') return ms >= now.getTime() - 7 * 86400000;
      if (range === '30D') return ms >= now.getTime() - 30 * 86400000;
      if (range === 'CUSTOM') {
        const afterFrom = !fromDate || ms >= new Date(fromDate).getTime();
        const beforeTo = !toDate || ms <= new Date(toDate).getTime() + 86399999;
        return afterFrom && beforeTo;
      }
      return true;
    });
  }, [orders, range, fromDate, toDate]);

  const analytics = useMemo(() => {
    let grossRevenue = 0;
    let totalTax = 0;
    let totalDiscount = 0;
    let validCount = 0;
    let cancelledCount = 0;

    const statusCounts: Record<string, number> = {};
    const payMethodCounts: Record<string, number> = {};
    const dailyMap: Record<string, number> = {};
    const catRevMap: Record<string, number> = {};
    const dishMap: Record<string, { name: string; qty: number; rev: number }> = {};

    const prodCatMap = new Map<string, string>();
    for (const p of products) prodCatMap.set(p.id, p.categoryName);

    for (const o of filteredOrders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
      payMethodCounts[o.paymentMethod] = (payMethodCounts[o.paymentMethod] || 0) + 1;
      const isValid = o.status !== 'Cancelled' && o.status !== 'Rejected';
      if (!isValid) {
        cancelledCount += 1;
        continue;
      }
      validCount += 1;
      grossRevenue += Number(o.grandTotal) || 0;
      totalTax += Number(o.taxAmount) || 0;
      totalDiscount += Number(o.discountAmount) || 0;

      const dt = toDateObj(o.createdAt);
      const dayKey = dt
        ? dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
        : 'Recent';
      dailyMap[dayKey] = (dailyMap[dayKey] || 0) + (Number(o.grandTotal) || 0);

      for (const item of o.items) {
        const cat = prodCatMap.get(item.productId) || 'Other';
        catRevMap[cat] = (catRevMap[cat] || 0) + (Number(item.lineTotal) || 0);
        const cur = dishMap[item.productId] || { name: item.name, qty: 0, rev: 0 };
        cur.qty += item.quantity;
        cur.rev += Number(item.lineTotal) || 0;
        dishMap[item.productId] = cur;
      }
    }

    const avgOrderValue = validCount > 0 ? Math.round(grossRevenue / validCount) : 0;
    const revenueTrend = Object.entries(dailyMap).map(([day, sales]) => ({
      day,
      sales: Math.round(sales),
    }));
    const statusPie = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
    const paymentPie = Object.entries(payMethodCounts).map(([name, value]) => ({ name, value }));
    const categoryBars = Object.entries(catRevMap)
      .map(([name, revenue]) => ({ name, revenue: Math.round(revenue) }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 7);
    const topDishes = Object.values(dishMap)
      .sort((a, b) => b.rev - a.rev)
      .slice(0, 8);

    return {
      grossRevenue: Math.round(grossRevenue),
      totalTax: Math.round(totalTax),
      totalDiscount: Math.round(totalDiscount),
      validCount,
      cancelledCount,
      avgOrderValue,
      revenueTrend,
      statusPie,
      paymentPie,
      categoryBars,
      topDishes,
    };
  }, [filteredOrders, products]);

  const txSummary = useMemo(() => {
    let paid = 0;
    let refunded = 0;
    let commission = 0;
    for (const tx of transactions) {
      if (tx.status === 'Paid' && tx.type === 'payment') {
        paid += tx.grossAmount;
        commission += tx.commissionAmount;
      }
      if (tx.status === 'Refunded') refunded += tx.grossAmount;
    }
    return {
      paid: Math.round(paid),
      refunded: Math.round(refunded),
      commission: Math.round(commission),
    };
  }, [transactions]);

  const dateTag = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D6AD60]/20 pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-[0.1em] text-[#D6AD60]">
            Business Reports &amp; Exports
          </h1>
          <p className="text-xs text-[#A89F91]">
            Live revenue analytics, dish performance, payment reconciliation, and downloadable CSV / PDF reports.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 h-9 border border-[#D6AD60]/45 text-[#D6AD60] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#D6AD60] hover:text-[#080706]"
        >
          <Printer className="w-3.5 h-3.5" /> Print / Save PDF
        </button>
      </div>

      {/* Date Range Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {(['TODAY', '7D', '30D', 'ALL', 'CUSTOM'] as RangePreset[]).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRange(r)}
            className={`px-3.5 h-8 text-[11px] font-semibold uppercase tracking-wider border cursor-pointer ${
              range === r
                ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
                : 'bg-[#120F0C] text-[#F5EFE4]/75 border-[#D6AD60]/25'
            }`}
          >
            {r === 'TODAY' ? 'Today' : r === 'CUSTOM' ? 'Custom Range' : r}
          </button>
        ))}
        {range === 'CUSTOM' && (
          <div className="flex items-center gap-2 ml-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-8 px-2 bg-[#120F0C] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
            />
            <span className="text-xs text-[#A89F91]">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-8 px-2 bg-[#120F0C] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
            />
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: 'Gross Sales', value: `₹${analytics.grossRevenue}` },
          { label: 'Valid Orders', value: analytics.validCount },
          { label: 'Avg Order', value: `₹${analytics.avgOrderValue}` },
          { label: 'Tax (GST)', value: `₹${analytics.totalTax}` },
          { label: 'Discounts', value: `₹${analytics.totalDiscount}` },
          { label: 'Ledger Comm.', value: `₹${txSummary.commission}` },
        ].map((k) => (
          <div key={k.label} className="gold-frame p-4 space-y-1">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#A89F91]">{k.label}</p>
            <p className="font-mono text-xl font-semibold text-[#D6AD60] tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Export Suite */}
      <div className="gold-frame p-5 space-y-3">
        <h2 className="font-display text-sm uppercase tracking-[0.14em] text-[#D6AD60]">
          One-Click CSV Exports
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `batohi-orders-${dateTag}.csv`,
                ['Order #', 'Date', 'Customer', 'Phone', 'Status', 'Payment', 'Subtotal', 'Tax', 'Discount', 'Total'],
                filteredOrders.map((o) => [
                  o.orderNumber,
                  toDateLabel(o.createdAt),
                  o.customerName,
                  o.customerPhone,
                  o.status,
                  `${o.paymentMethod} (${o.paymentStatus})`,
                  o.subtotal,
                  o.taxAmount,
                  o.discountAmount,
                  o.grandTotal,
                ]),
              )
            }
            className="px-3.5 h-9 border border-[#D6AD60]/40 text-xs text-[#F5EFE4] hover:bg-[#D6AD60] hover:text-[#080706] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Orders Report
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `batohi-sales-summary-${dateTag}.csv`,
                ['Date', 'Revenue (INR)'],
                analytics.revenueTrend.map((r) => [r.day, r.sales]),
              )
            }
            className="px-3.5 h-9 border border-[#D6AD60]/40 text-xs text-[#F5EFE4] hover:bg-[#D6AD60] hover:text-[#080706] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Sales Summary
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `batohi-payments-commission-${dateTag}.csv`,
                ['Order #', 'Customer', 'Type', 'Method', 'Status', 'Gross', 'Tax', 'Comm %', 'Commission', 'Net Payout', 'Reason'],
                transactions.map((t) => [
                  t.orderNumber,
                  t.customerName,
                  t.type,
                  t.method,
                  t.status,
                  t.grossAmount,
                  t.taxAmount,
                  t.commissionPercent,
                  t.commissionAmount,
                  t.netPayout,
                  t.reason || '',
                ]),
              )
            }
            className="px-3.5 h-9 border border-[#D6AD60]/40 text-xs text-[#F5EFE4] hover:bg-[#D6AD60] hover:text-[#080706] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Payments &amp; Commission
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `batohi-customers-${dateTag}.csv`,
                ['Name', 'Email', 'Phone', 'Role', 'Verified', 'Blocked', 'Reason'],
                customers.map((c) => [
                  c.displayName,
                  c.email,
                  c.phone || '',
                  c.role,
                  c.isVerified ? 'Yes' : 'No',
                  c.isBlocked ? 'Yes' : 'No',
                  c.blockedReason || '',
                ]),
              )
            }
            className="px-3.5 h-9 border border-[#D6AD60]/40 text-xs text-[#F5EFE4] hover:bg-[#D6AD60] hover:text-[#080706] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Customers Directory
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `batohi-menu-performance-${dateTag}.csv`,
                ['Dish Name', 'Qty Sold', 'Revenue (INR)'],
                analytics.topDishes.map((d) => [d.name, d.qty, Math.round(d.rev)]),
              )
            }
            className="px-3.5 h-9 border border-[#D6AD60]/40 text-xs text-[#F5EFE4] hover:bg-[#D6AD60] hover:text-[#080706] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Menu Performance
          </button>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="gold-frame p-5 space-y-3">
          <h3 className="font-display text-sm uppercase tracking-[0.14em] text-[#D6AD60]">
            Revenue Trend
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.revenueTrend}>
                <CartesianGrid stroke="#2C251C" strokeDasharray="3 3" />
                <XAxis dataKey="day" stroke="#A89F91" fontSize={11} />
                <YAxis stroke="#A89F91" fontSize={11} />
                <Tooltip contentStyle={{ background: '#120F0C', border: '1px solid #D6AD60', color: '#F5EFE4' }} />
                <Bar dataKey="sales" fill="#D6AD60" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="gold-frame p-5 space-y-3">
          <h3 className="font-display text-sm uppercase tracking-[0.14em] text-[#D6AD60]">
            Category Revenue
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.categoryBars} layout="vertical">
                <CartesianGrid stroke="#2C251C" strokeDasharray="3 3" />
                <XAxis type="number" stroke="#A89F91" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="#A89F91" fontSize={10} width={96} />
                <Tooltip contentStyle={{ background: '#120F0C', border: '1px solid #D6AD60', color: '#F5EFE4' }} />
                <Bar dataKey="revenue" fill="#B8893E" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="gold-frame p-5 space-y-3">
          <h3 className="font-display text-sm uppercase tracking-[0.14em] text-[#D6AD60]">
            Order Status Split
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analytics.statusPie} dataKey="value" nameKey="name" outerRadius={80} label>
                  {analytics.statusPie.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#120F0C', border: '1px solid #D6AD60', color: '#F5EFE4' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="gold-frame p-5 space-y-3">
          <h3 className="font-display text-sm uppercase tracking-[0.14em] text-[#D6AD60]">
            Payment Method Split
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analytics.paymentPie} dataKey="value" nameKey="name" outerRadius={80} label>
                  {analytics.paymentPie.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[(idx + 2) % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#120F0C', border: '1px solid #D6AD60', color: '#F5EFE4' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Selling Dishes */}
      <div className="gold-frame overflow-x-auto">
        <div className="p-4 border-b border-[#D6AD60]/20">
          <h3 className="font-display text-sm uppercase tracking-[0.14em] text-[#D6AD60]">
            Top Performing Dishes ({range})
          </h3>
        </div>
        {analytics.topDishes.length === 0 ? (
          <p className="p-6 text-xs text-[#A89F91] text-center">No sales data in selected period.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D0B09] text-[10px] uppercase tracking-[0.16em] text-[#A89F91] border-b border-[#D6AD60]/18">
              <tr>
                <th className="py-2.5 px-4">Dish</th>
                <th className="py-2.5 px-4 text-right">Qty Sold</th>
                <th className="py-2.5 px-4 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6AD60]/12">
              {analytics.topDishes.map((d) => (
                <tr key={d.name}>
                  <td className="py-2.5 px-4 text-[#F5EFE4]">{d.name}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#A89F91]">{d.qty}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#D6AD60]">
                    ₹{Math.round(d.rev)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
