import { useMemo, useState, type FormEvent } from 'react';
import {
  Ban,
  CheckCircle2,
  Eye,
  Pencil,
  Search,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { toDateLabel } from '../../lib/firebase';
import type { CustomerOrder, UserProfile, UserRole } from '../../types/royal';

interface AdminUsersPanelProps {
  customers: UserProfile[];
  orders: CustomerOrder[];
  canMutate: boolean;
  onUpdateUser: (
    targetUid: string,
    patch: {
      displayName?: string;
      phone?: string;
      role?: UserRole;
      isVerified?: boolean;
      isBlocked?: boolean;
      blockedReason?: string;
      adminNotes?: string;
    },
  ) => Promise<void>;
  onRefresh: () => void;
}

type UserFilter = 'ALL' | 'VERIFIED' | 'UNVERIFIED' | 'BLOCKED' | 'ADMIN';

export function AdminUsersPanel({
  customers,
  orders,
  canMutate,
  onUpdateUser,
  onRefresh,
}: AdminUsersPanelProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<UserFilter>('ALL');
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const [viewingUser, setViewingUser] = useState<UserProfile | null>(null);
  const [blockingUser, setBlockingUser] = useState<UserProfile | null>(null);
  const [blockReason, setBlockReason] = useState('');

  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editForm, setEditForm] = useState({
    displayName: '',
    phone: '',
    role: 'customer' as UserRole,
    adminNotes: '',
  });

  const orderStatsByUid = useMemo(() => {
    const map = new Map<string, { count: number; spent: number; recent: CustomerOrder[] }>();
    for (const order of orders) {
      const existing = map.get(order.userId) ?? { count: 0, spent: 0, recent: [] };
      existing.count += 1;
      if (order.status !== 'Cancelled' && order.status !== 'Rejected') {
        existing.spent += Number(order.grandTotal) || 0;
      }
      if (existing.recent.length < 5) existing.recent.push(order);
      map.set(order.userId, existing);
    }
    return map;
  }, [orders]);

  const counts = useMemo(() => {
    let verified = 0;
    let blocked = 0;
    let admins = 0;
    for (const c of customers) {
      if (c.isVerified) verified += 1;
      if (c.isBlocked) blocked += 1;
      if (c.role === 'admin') admins += 1;
    }
    return { total: customers.length, verified, unverified: customers.length - verified, blocked, admins };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === 'VERIFIED' && !c.isVerified) return false;
      if (filter === 'UNVERIFIED' && c.isVerified) return false;
      if (filter === 'BLOCKED' && !c.isBlocked) return false;
      if (filter === 'ADMIN' && c.role !== 'admin') return false;
      if (!q) return true;
      return (
        (c.displayName || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
      );
    });
  }, [customers, search, filter]);

  const handleToggleVerify = async (u: UserProfile) => {
    if (!canMutate) return;
    setBusyUid(u.uid);
    try {
      await onUpdateUser(u.uid, { isVerified: !u.isVerified });
      onRefresh();
    } finally {
      setBusyUid(null);
    }
  };

  const handleOpenBlock = (u: UserProfile) => {
    if (u.isBlocked) {
      void (async () => {
        setBusyUid(u.uid);
        try {
          await onUpdateUser(u.uid, { isBlocked: false, blockedReason: '' });
          onRefresh();
        } finally {
          setBusyUid(null);
        }
      })();
      return;
    }
    setBlockReason('');
    setBlockingUser(u);
  };

  const handleConfirmBlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!blockingUser || !canMutate) return;
    setBusyUid(blockingUser.uid);
    try {
      await onUpdateUser(blockingUser.uid, {
        isBlocked: true,
        blockedReason: blockReason.trim() || 'Restricted by administrator.',
      });
      setBlockingUser(null);
      setBlockReason('');
      onRefresh();
    } finally {
      setBusyUid(null);
    }
  };

  const handleOpenEdit = (u: UserProfile) => {
    setEditingUser(u);
    setEditForm({
      displayName: u.displayName || '',
      phone: u.phone || '',
      role: u.role || 'customer',
      adminNotes: u.adminNotes || '',
    });
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser || !canMutate) return;
    setBusyUid(editingUser.uid);
    try {
      await onUpdateUser(editingUser.uid, {
        displayName: editForm.displayName,
        phone: editForm.phone,
        role: editForm.role,
        adminNotes: editForm.adminNotes,
      });
      setEditingUser(null);
      onRefresh();
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D6AD60]/20 pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-[0.1em] text-[#D6AD60]">
            User Management
          </h1>
          <p className="text-xs text-[#A89F91]">
            View customers, verify trusted accounts, block or unblock with reason, and manage profiles.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-4 h-9 border border-[#D6AD60]/40 text-xs text-[#D6AD60] hover:bg-[#D6AD60] hover:text-[#080706] cursor-pointer self-start"
        >
          Refresh Users
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Users', value: counts.total, icon: Users },
          { label: 'Verified Users', value: counts.verified, icon: ShieldCheck },
          { label: 'Blocked Users', value: counts.blocked, icon: Ban },
          { label: 'Admin Flagged', value: counts.admins, icon: Shield },
        ].map((card) => (
          <div key={card.label} className="gold-frame p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[#D6AD60]">
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#A89F91]">
                {card.label}
              </span>
              <card.icon className="w-4 h-4" />
            </div>
            <p className="font-mono text-2xl font-semibold text-[#F5EFE4] tabular-nums">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#A89F91] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full h-10 pl-9 pr-3 bg-[#120F0C] border border-[#D6AD60]/30 text-xs text-[#F5EFE4] placeholder:text-[#A89F91]/60 focus:outline-none focus:border-[#D6AD60]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: `All (${counts.total})` },
              { id: 'VERIFIED', label: `Verified (${counts.verified})` },
              { id: 'UNVERIFIED', label: `Unverified (${counts.unverified})` },
              { id: 'BLOCKED', label: `Blocked (${counts.blocked})` },
              { id: 'ADMIN', label: `Admin (${counts.admins})` },
            ] as { id: UserFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider border cursor-pointer ${
                filter === f.id
                  ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
                  : 'bg-[#120F0C] text-[#F5EFE4]/75 border-[#D6AD60]/25 hover:border-[#D6AD60]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="gold-frame overflow-x-auto">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#A89F91]">
            No users match your current filter.
          </p>
        ) : (
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="border-b border-[#D6AD60]/25 bg-[#0D0B09] text-[10px] uppercase tracking-[0.16em] text-[#D6AD60]">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Orders / Spend</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6AD60]/12">
              {filtered.map((u) => {
                const stats = orderStatsByUid.get(u.uid) ?? { count: 0, spent: 0, recent: [] };
                const isBusy = busyUid === u.uid;
                return (
                  <tr key={u.uid} className="hover:bg-[#15120E]/60">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#F5EFE4] flex items-center gap-1.5">
                        {u.displayName || 'Guest'}
                        {u.isVerified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2AA362]" aria-label="Verified" />
                        )}
                      </p>
                      <p className="text-[11px] text-[#A89F91]">{u.email}</p>
                      {u.adminNotes && (
                        <p className="text-[10px] text-[#D6AD60]/80 mt-0.5 line-clamp-1">
                          Note: {u.adminNotes}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#F5EFE4]/85 font-mono">
                      {u.phone || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span className="text-[#F5EFE4]">{stats.count}</span>
                      <span className="text-[#A89F91]"> · ₹{Math.round(stats.spent)}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`px-2 py-0.5 text-[10px] border ${
                            u.role === 'admin'
                              ? 'border-[#D6AD60] bg-[#D6AD60]/15 text-[#D6AD60]'
                              : 'border-[#D6AD60]/25 text-[#A89F91]'
                          }`}
                        >
                          {u.role}
                        </span>
                        {u.isVerified ? (
                          <span className="px-2 py-0.5 text-[10px] border border-[#2AA362]/50 bg-[#103828]/50 text-[#6EE7B7]">
                            Verified
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 text-[10px] border border-[#4A463E] text-[#A89F91]">
                            Unverified
                          </span>
                        )}
                        {u.isBlocked && (
                          <span
                            className="px-2 py-0.5 text-[10px] border border-[#C94A4A]/60 bg-[#3D1515]/60 text-[#F2B5B5]"
                            title={u.blockedReason || 'Blocked'}
                          >
                            Blocked
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#A89F91]">
                      {toDateLabel(u.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingUser(u)}
                          title="View Details"
                          className="p-1.5 border border-[#D6AD60]/30 text-[#D6AD60] hover:bg-[#D6AD60] hover:text-[#080706] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canMutate && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleVerify(u)}
                              title={u.isVerified ? 'Remove Verification' : 'Verify User'}
                              className={`p-1.5 border cursor-pointer disabled:opacity-50 ${
                                u.isVerified
                                  ? 'border-[#2AA362]/60 text-[#6EE7B7] bg-[#103828]/40'
                                  : 'border-[#D6AD60]/30 text-[#A89F91] hover:text-[#6EE7B7] hover:border-[#2AA362]'
                              }`}
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(u)}
                              title="Manage User"
                              className="p-1.5 border border-[#D6AD60]/30 text-[#F5EFE4] hover:border-[#D6AD60] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleOpenBlock(u)}
                              title={u.isBlocked ? 'Unblock User' : 'Block User'}
                              className={`p-1.5 border cursor-pointer disabled:opacity-50 ${
                                u.isBlocked
                                  ? 'border-[#2AA362]/60 text-[#6EE7B7] hover:bg-[#103828]/50'
                                  : 'border-[#C94A4A]/50 text-[#F2B5B5] hover:bg-[#3D1515]/60'
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* View User Details Modal */}
      {viewingUser && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewingUser(null)}
        >
          <div
            className="w-full max-w-lg gold-frame bg-[#0D0B09] p-6 space-y-5 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#D6AD60]/20 pb-3">
              <div>
                <h2 className="font-display text-xl uppercase tracking-[0.08em] text-[#D6AD60]">
                  {viewingUser.displayName}
                </h2>
                <p className="text-xs text-[#A89F91]">{viewingUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                className="text-[#A89F91] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#15120E] border border-[#D6AD60]/18">
                <p className="text-[#A89F91]">Phone</p>
                <p className="text-[#F5EFE4] font-mono mt-0.5">{viewingUser.phone || 'Not provided'}</p>
              </div>
              <div className="p-3 bg-[#15120E] border border-[#D6AD60]/18">
                <p className="text-[#A89F91]">Role</p>
                <p className="text-[#D6AD60] uppercase mt-0.5">{viewingUser.role}</p>
              </div>
              <div className="p-3 bg-[#15120E] border border-[#D6AD60]/18">
                <p className="text-[#A89F91]">Verification</p>
                <p className={`mt-0.5 ${viewingUser.isVerified ? 'text-[#6EE7B7]' : 'text-[#A89F91]'}`}>
                  {viewingUser.isVerified ? 'Verified Member' : 'Unverified'}
                </p>
              </div>
              <div className="p-3 bg-[#15120E] border border-[#D6AD60]/18">
                <p className="text-[#A89F91]">Account Access</p>
                <p className={`mt-0.5 ${viewingUser.isBlocked ? 'text-[#F2B5B5]' : 'text-[#6EE7B7]'}`}>
                  {viewingUser.isBlocked ? 'Blocked' : 'Active'}
                </p>
              </div>
            </div>

            {viewingUser.isBlocked && viewingUser.blockedReason && (
              <div className="p-3 border border-[#C94A4A]/50 bg-[#2A1414] text-xs text-[#F2B5B5]">
                <strong>Block Reason:</strong> {viewingUser.blockedReason}
              </div>
            )}

            {viewingUser.adminNotes && (
              <div className="p-3 border border-[#D6AD60]/25 bg-[#15120E] text-xs text-[#F5EFE4]/85">
                <strong className="text-[#D6AD60]">Admin Notes:</strong> {viewingUser.adminNotes}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#D6AD60]">
                Recent Orders ({orderStatsByUid.get(viewingUser.uid)?.count ?? 0})
              </h3>
              {(orderStatsByUid.get(viewingUser.uid)?.recent ?? []).length === 0 ? (
                <p className="text-xs text-[#A89F91]">No orders placed yet.</p>
              ) : (
                <div className="divide-y divide-[#D6AD60]/15 border border-[#D6AD60]/18 bg-[#120F0C]">
                  {(orderStatsByUid.get(viewingUser.uid)?.recent ?? []).map((o) => (
                    <div key={o.id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono text-[#D6AD60]">{o.orderNumber}</span>
                        <span className="text-[#A89F91] ml-2">{o.status}</span>
                      </div>
                      <span className="font-mono text-[#F5EFE4]">₹{o.grandTotal}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Block User Modal */}
      {blockingUser && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setBlockingUser(null)}
        >
          <form
            onSubmit={handleConfirmBlock}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md gold-frame bg-[#0D0B09] p-6 space-y-4"
          >
            <h2 className="font-display text-lg uppercase tracking-[0.1em] text-[#F2B5B5]">
              Block {blockingUser.displayName}?
            </h2>
            <p className="text-xs text-[#A89F91]">
              Blocked users will see this restriction notice and cannot place new orders until unblocked.
            </p>
            <textarea
              rows={3}
              required
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Enter reason for blocking (e.g., repeated fake COD orders)"
              className="w-full p-3 bg-[#080706] border border-[#C94A4A]/45 text-xs text-[#F5EFE4] focus:outline-none focus:border-[#C94A4A]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockingUser(null)}
                className="px-4 h-9 border border-[#D6AD60]/30 text-xs text-[#A89F91] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyUid === blockingUser.uid}
                className="px-5 h-9 bg-[#C94A4A] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                Confirm Block
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit/Manage User Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingUser(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md gold-frame bg-[#0D0B09] p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#D6AD60]/20 pb-3">
              <h2 className="font-display text-lg uppercase tracking-[0.1em] text-[#D6AD60]">
                Manage User
              </h2>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-[#A89F91] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#A89F91]">Display Name</label>
                <input
                  required
                  value={editForm.displayName}
                  onChange={(e) => setEditForm((f) => ({ ...f, displayName: e.target.value }))}
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#A89F91]">Phone</label>
                <input
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#A89F91]">Profile Role Label</label>
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as UserRole }))}
                  className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                >
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[#A89F91]">Internal Admin Notes</label>
                <textarea
                  rows={2}
                  value={editForm.adminNotes}
                  onChange={(e) => setEditForm((f) => ({ ...f, adminNotes: e.target.value }))}
                  placeholder="VIP regular, delivery notes, etc."
                  className="mt-1 w-full p-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 h-9 border border-[#D6AD60]/30 text-xs text-[#A89F91] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyUid === editingUser.uid}
                className="px-5 h-9 bg-[#D6AD60] text-[#080706] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
