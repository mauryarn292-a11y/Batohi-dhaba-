import { useMemo, useState, type FormEvent } from 'react';
import { Bell, Megaphone, Send, Tag, Trash2, Users } from 'lucide-react';
import { toDateLabel } from '../../lib/firebase';
import type {
  AppNotification,
  AppRoute,
  NotificationCategory,
  UserProfile,
} from '../../types/royal';

interface AdminNotificationsPanelProps {
  sentNotifications: AppNotification[];
  customers: UserProfile[];
  canMutate: boolean;
  onSend: (payload: {
    audience: 'ALL' | 'VERIFIED' | 'USER';
    targetUserId?: string;
    title: string;
    message: string;
    category: NotificationCategory;
    targetRoute?: string;
  }) => Promise<void>;
  onDelete: (notificationId: string) => Promise<void>;
}

const ROUTE_TARGETS: { value: '' | AppRoute; label: string }[] = [
  { value: '', label: 'None' },
  { value: 'offers', label: 'Offers & Coupons' },
  { value: 'menu', label: 'Full Menu' },
  { value: 'orders', label: 'My Orders' },
  { value: 'profile', label: 'Customer Profile' },
];

export function AdminNotificationsPanel({
  sentNotifications,
  customers,
  canMutate,
  onSend,
  onDelete,
}: AdminNotificationsPanelProps) {
  const [audience, setAudience] = useState<'ALL' | 'VERIFIED' | 'USER'>('ALL');
  const [targetUserId, setTargetUserId] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('offer');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRoute, setTargetRoute] = useState<'' | AppRoute>('offers');
  const [sending, setSending] = useState(false);

  const userNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of customers) map.set(c.uid, c.displayName || c.email);
    return map;
  }, [customers]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canMutate) return;
    setSending(true);
    try {
      await onSend({
        audience,
        targetUserId: audience === 'USER' ? targetUserId : undefined,
        title,
        message,
        category,
        targetRoute: targetRoute || undefined,
      });
      setTitle('');
      setMessage('');
    } finally {
      setSending(false);
    }
  };

  const categoryBadge = (cat?: NotificationCategory) => {
    switch (cat) {
      case 'offer':
        return 'border-[#D6AD60]/50 bg-[#D6AD60]/15 text-[#D6AD60]';
      case 'announcement':
        return 'border-[#7C66D6]/50 bg-[#281E4C]/50 text-[#C4B5FD]';
      case 'update':
        return 'border-[#2AA362]/50 bg-[#103828]/50 text-[#6EE7B7]';
      default:
        return 'border-[#4A463E] text-[#A89F91]';
    }
  };

  const audienceLabel = (uid: string) => {
    if (uid === 'ALL') return 'All Customers';
    if (uid === 'VERIFIED') return 'Verified Only';
    return userNameMap.get(uid) || `User ${uid.slice(0, 8)}`;
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D6AD60]/20 pb-4">
        <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-[0.1em] text-[#D6AD60]">
          Notifications &amp; Offers
        </h1>
        <p className="text-xs text-[#A89F91]">
          Send direct updates, exclusive offers, and announcements straight to customers&apos; bell icon and profile alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Composer */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 gold-frame p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#D6AD60]">
            <Megaphone className="w-4 h-4" />
            <h2 className="font-display text-lg uppercase tracking-[0.1em]">Compose Alert</h2>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Audience</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'ALL', label: 'All Users' },
                  { id: 'VERIFIED', label: 'Verified' },
                  { id: 'USER', label: 'Specific' },
                ] as { id: 'ALL' | 'VERIFIED' | 'USER'; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!canMutate}
                  onClick={() => setAudience(opt.id)}
                  className={`h-9 text-[11px] font-semibold border cursor-pointer ${
                    audience === opt.id
                      ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
                      : 'bg-[#080706] text-[#F5EFE4]/80 border-[#D6AD60]/25'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {audience === 'USER' && (
            <div>
              <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">
                Select Customer
              </label>
              <select
                required
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
              >
                <option value="">Choose a user...</option>
                {customers.map((c) => (
                  <option key={c.uid} value={c.uid}>
                    {c.displayName} ({c.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NotificationCategory)}
                className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
              >
                <option value="offer">Offer / Deal</option>
                <option value="announcement">Announcement</option>
                <option value="update">Important Update</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Action Link</label>
              <select
                value={targetRoute}
                onChange={(e) => setTargetRoute(e.target.value as '' | AppRoute)}
                className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
              >
                {ROUTE_TARGETS.map((r) => (
                  <option key={r.label} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Title</label>
            <input
              required
              maxLength={100}
              disabled={!canMutate}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekend Thali Offer — 15% Off!"
              className="mt-1 w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-wider text-[#A89F91]">Message</label>
            <textarea
              required
              rows={3}
              maxLength={300}
              disabled={!canMutate}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your announcement, offer code, or service update..."
              className="mt-1 w-full p-3 bg-[#080706] border border-[#D6AD60]/30 text-xs text-[#F5EFE4]"
            />
          </div>

          <button
            type="submit"
            disabled={!canMutate || sending}
            className="w-full h-11 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'Sending...' : 'Send Notification'}</span>
          </button>
        </form>

        {/* History */}
        <div className="lg:col-span-7 gold-frame p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#D6AD60]/18 pb-3">
            <h2 className="font-display text-lg uppercase tracking-[0.1em] text-[#D6AD60] flex items-center gap-2">
              <Bell className="w-4 h-4" /> Sent History ({sentNotifications.length})
            </h2>
          </div>

          {sentNotifications.length === 0 ? (
            <p className="text-xs text-[#A89F91] py-8 text-center">
              No notifications sent yet. Use the form to broadcast offers or updates.
            </p>
          ) : (
            <div className="divide-y divide-[#D6AD60]/15 max-h-[540px] overflow-y-auto pr-1">
              {sentNotifications.map((n) => (
                <div key={n.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 text-[9px] uppercase border ${categoryBadge(n.category)}`}>
                        {n.category || 'order'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#D6AD60]">
                        {n.userId === 'ALL' || n.userId === 'VERIFIED' ? (
                          <Users className="w-3 h-3" />
                        ) : (
                          <Tag className="w-3 h-3" />
                        )}
                        {audienceLabel(n.userId)}
                      </span>
                      <span className="text-[10px] text-[#A89F91]">
                        {toDateLabel(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#F5EFE4]">{n.title}</p>
                    <p className="text-[11px] text-[#A89F91] leading-relaxed">{n.message}</p>
                    {n.targetRoute && (
                      <p className="text-[10px] text-[#D6AD60]/80">Link: #{n.targetRoute}</p>
                    )}
                  </div>
                  {canMutate && (
                    <button
                      type="button"
                      onClick={() => void onDelete(n.id)}
                      className="p-1.5 border border-[#C94A4A]/40 text-[#F2B5B5] hover:bg-[#3D1515]/60 shrink-0 cursor-pointer"
                      aria-label="Delete notification"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
