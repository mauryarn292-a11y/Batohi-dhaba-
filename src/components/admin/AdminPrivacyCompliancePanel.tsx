import { useEffect, useState, type FormEvent } from 'react';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  FileText,
  History,
  MessageSquareWarning,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useRoyalApp } from '../../context/RoyalAppContext';
import { db, toDateLabel } from '../../lib/firebase';
import { POLICY_SLUGS, type PolicySlug } from '../../data/policyDefaults';
import type {
  AuditLogEntry,
  DeletionRequest,
  DeletionRequestStatus,
  ReservationStatus,
  SupportRequest,
  SupportRequestStatus,
  TableReservation,
} from '../../types/royal';

type SubTab = 'deletions' | 'policies' | 'support' | 'reservations' | 'audit';

export function AdminPrivacyCompliancePanel() {
  const {
    isAdmin,
    policyPages,
    adminSavePolicyPage,
    adminUpdateDeletionRequest,
    adminCompleteAccountDeletion,
    adminUpdateSupportRequest,
    adminUpdateReservationStatus,
  } = useRoyalApp();

  const [subTab, setSubTab] = useState<SubTab>('deletions');
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);
  const [reservations, setReservations] = useState<TableReservation[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Policy CMS editor state
  const [selectedSlug, setSelectedSlug] = useState<PolicySlug>('privacy');
  const [pTitle, setPTitle] = useState(policyPages.privacy.title);
  const [pSummary, setPSummary] = useState(policyPages.privacy.summary);
  const [pContent, setPContent] = useState(policyPages.privacy.content);
  const [pUpdated, setPUpdated] = useState(policyPages.privacy.lastUpdated);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const policyDirty =
    pTitle !== policyPages[selectedSlug].title ||
    pSummary !== policyPages[selectedSlug].summary ||
    pContent !== policyPages[selectedSlug].content ||
    pUpdated !== policyPages[selectedSlug].lastUpdated;

  const renderPolicyBold = (text: string) =>
    text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={idx} className="font-semibold text-[#111111]">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <span key={idx}>{part}</span>
      ),
    );

  // Admin note drafts
  const [delNotes, setDelNotes] = useState<Record<string, string>>({});
  const [supNotes, setSupNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const docData = policyPages[selectedSlug];
    setPTitle(docData.title);
    setPSummary(docData.summary);
    setPContent(docData.content);
    setPUpdated(docData.lastUpdated);
  }, [selectedSlug, policyPages]);

  useEffect(() => {
    if (!isAdmin) return;
    const toMs = (val: unknown): number => {
      if (!val) return 0;
      if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      if (val instanceof Date) return val.getTime();
      if (typeof val === 'string') return Date.parse(val) || 0;
      return 0;
    };

    const unsubDel = onSnapshot(
      query(collection(db, 'deletionRequests'), limit(100)),
      (snap) => {
        setDeletionRequests(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<DeletionRequest, 'id'>) }))
            .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)),
        );
      },
      () => undefined,
    );

    const unsubSup = onSnapshot(
      query(collection(db, 'supportRequests'), limit(100)),
      (snap) => {
        setSupportRequests(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<SupportRequest, 'id'>) }))
            .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)),
        );
      },
      () => undefined,
    );

    const unsubRes = onSnapshot(
      query(collection(db, 'reservations'), limit(100)),
      (snap) => {
        setReservations(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<TableReservation, 'id'>) }))
            .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)),
        );
      },
      () => undefined,
    );

    const unsubAudit = onSnapshot(
      query(collection(db, 'auditLogs'), limit(150)),
      (snap) => {
        setAuditLogs(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogEntry, 'id'>) }))
            .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)),
        );
      },
      () => undefined,
    );

    return () => {
      unsubDel();
      unsubSup();
      unsubRes();
      unsubAudit();
    };
  }, [isAdmin]);

  const handleSavePolicy = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPolicy(true);
    try {
      await adminSavePolicyPage({
        slug: selectedSlug,
        title: pTitle,
        summary: pSummary,
        content: pContent,
        lastUpdated: pUpdated || new Date().toISOString().slice(0, 10),
      });
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleDeletionStatus = async (req: DeletionRequest, status: DeletionRequestStatus) => {
    setBusyId(req.id);
    try {
      if (status === 'Completed') {
        await adminCompleteAccountDeletion(req, delNotes[req.id] || '');
      } else {
        await adminUpdateDeletionRequest(req.id, status, delNotes[req.id] || '', req.userId);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSupportStatus = async (reqId: string, status: SupportRequestStatus) => {
    setBusyId(reqId);
    try {
      await adminUpdateSupportRequest(reqId, status, supNotes[reqId] || '');
    } finally {
      setBusyId(null);
    }
  };

  const handleReservationStatus = async (resId: string, status: ReservationStatus) => {
    setBusyId(resId);
    try {
      await adminUpdateReservationStatus(resId, status);
    } finally {
      setBusyId(null);
    }
  };

  const pendingDeletions = deletionRequests.filter(
    (r) => r.status === 'Pending' || r.status === 'Approved' || r.status === 'Processing',
  ).length;
  const openSupport = supportRequests.filter(
    (r) => r.status === 'Open' || r.status === 'In Review',
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D6AD60] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> Compliance &amp; Governance
          </p>
          <h2 className="font-display text-2xl uppercase tracking-wide text-[#F5EFE4]">
            Privacy, Deletions, Policies &amp; Audit Logs
          </h2>
          <p className="text-xs text-[#A89F91] mt-1">
            Admin-only access. Passwords are never stored or displayed. All sensitive actions write immutable minimal-PII audit logs.
          </p>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'deletions', label: `Deletion Requests (${pendingDeletions})`, icon: Trash2 },
            { id: 'policies', label: 'Policy CMS (12)', icon: FileText },
            { id: 'support', label: `Support & Privacy (${openSupport})`, icon: MessageSquareWarning },
            { id: 'reservations', label: `Reservations (${reservations.length})`, icon: CalendarDays },
            { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: History },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`h-10 px-4 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                active
                  ? 'bg-[#D6AD60] text-[#080706] border-[#D6AD60]'
                  : 'bg-[#15120E] text-[#F5EFE4]/85 border-[#D6AD60]/25 hover:border-[#D6AD60]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* DELETION REQUESTS */}
      {subTab === 'deletions' && (
        <div className="space-y-4">
          {deletionRequests.length === 0 ? (
            <div className="p-8 border border-[#D6AD60]/20 bg-[#120F0C] text-xs text-[#A89F91]">
              No customer account deletion requests yet.
            </div>
          ) : (
            deletionRequests.map((req) => (
              <div key={req.id} className="p-5 border border-[#D6AD60]/25 bg-[#120F0C] space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#F5EFE4]">{req.userName}</p>
                    <p className="text-[#A89F91]">
                      {req.userEmail} · Verified via {req.verifiedMethod} · {toDateLabel(req.createdAt)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 border border-[#D6AD60]/45 bg-[#D6AD60]/10 text-[#D6AD60] font-semibold uppercase text-[10px]">
                    {req.status}
                  </span>
                </div>

                {req.reason && (
                  <p className="text-[#F5EFE4]/85 bg-[#080706] p-3 border border-[#D6AD60]/15">
                    Customer reason: {req.reason}
                  </p>
                )}

                {req.retainedSummary && (
                  <p className="text-[11px] text-[#6EE7B7]">{req.retainedSummary}</p>
                )}

                {req.status !== 'Completed' && (
                  <div className="space-y-2 pt-2 border-t border-[#D6AD60]/15">
                    <input
                      type="text"
                      value={delNotes[req.id] ?? req.adminNote ?? ''}
                      onChange={(e) => setDelNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Optional admin note (avoid pasting unnecessary PII)"
                      className="w-full h-9 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                    />
                    <div className="flex flex-wrap gap-2">
                      {(['Approved', 'Processing', 'Rejected'] as DeletionRequestStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => void handleDeletionStatus(req, st)}
                          className="px-3.5 h-8 border border-[#D6AD60]/35 text-[#F5EFE4] hover:border-[#D6AD60] cursor-pointer disabled:opacity-50"
                        >
                          Mark {st}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleDeletionStatus(req, 'Completed')}
                        className="px-4 h-8 bg-[#B91C1C] hover:bg-[#991B1B] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Delete / Anonymize PII &amp; Complete</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* POLICY CMS */}
      {subTab === 'policies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 border border-[#D6AD60]/25 bg-[#120F0C] p-3 space-y-1 max-h-[540px] overflow-y-auto">
            {POLICY_SLUGS.map((slug) => {
              const docItem = policyPages[slug];
              const active = slug === selectedSlug;
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => setSelectedSlug(slug)}
                  className={`w-full text-left px-3 py-2 text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#D6AD60] text-[#080706] font-bold'
                      : 'text-[#F5EFE4]/85 hover:bg-[#1E1A14]'
                  }`}
                >
                  <div>{docItem.title}</div>
                  <div className={`text-[10px] ${active ? 'text-[#080706]/75' : 'text-[#A89F91]'}`}>
                    Updated: {docItem.lastUpdated}
                  </div>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSavePolicy} className="lg:col-span-8 border border-[#D6AD60]/25 bg-[#120F0C] p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] text-[#A89F91]">Page Title</label>
                <input
                  type="text"
                  required
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#A89F91]">Last Updated Date</label>
                <input
                  type="date"
                  required
                  value={pUpdated}
                  onChange={(e) => setPUpdated(e.target.value)}
                  className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#A89F91]">Short Summary</label>
              <input
                type="text"
                value={pSummary}
                onChange={(e) => setPSummary(e.target.value)}
                className="w-full h-10 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#A89F91]">
                Editable Content (supports <code className="text-[#D6AD60]">## Heading</code>, <code className="text-[#D6AD60]">- bullet</code>, and <code className="text-[#D6AD60]">**bold**</code>)
              </label>
              <textarea
                rows={14}
                required
                value={pContent}
                onChange={(e) => setPContent(e.target.value)}
                className="w-full p-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4] font-mono leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={savingPolicy}
                  className="px-6 h-10 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingPolicy ? 'Publishing...' : 'Save & Publish Policy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="px-4 h-10 border border-[#D6AD60]/45 text-[#F5EFE4] hover:border-[#D6AD60] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Policy</span>
                </button>
              </div>
              <span
                className={`px-2.5 py-1 text-[10px] font-bold uppercase border ${
                  policyDirty
                    ? 'bg-amber-500/15 text-amber-300 border-amber-400/45'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                }`}
              >
                {policyDirty ? 'Unpublished Edits' : 'Published Live'}
              </span>
            </div>
          </form>

          {previewOpen && (
            <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
              <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#FAF9F6] text-[#1A1A1A] border border-[#D6AD60]/60 p-6 sm:p-8 space-y-4">
                <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D5] pb-4">
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#8F6B24]">
                      Live Policy Preview · Last Updated {pUpdated}
                    </span>
                    <h3 className="font-display text-2xl font-semibold text-[#111111]">{pTitle}</h3>
                    {pSummary && <p className="text-xs text-[#66635C]">{pSummary}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    className="p-1.5 text-[#66635C] hover:text-[#111111] cursor-pointer"
                    aria-label="Close preview"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3 text-sm leading-relaxed text-[#2C2A26]">
                  {pContent.split('\n').map((raw, i) => {
                    const line = raw.trim();
                    if (!line) return <div key={i} className="h-1" />;
                    if (line.startsWith('## ')) {
                      return (
                        <h4 key={i} className="font-display text-lg font-semibold text-[#111111] pt-3">
                          {line.slice(3)}
                        </h4>
                      );
                    }
                    if (line.startsWith('- ')) {
                      return (
                        <p key={i} className="pl-4 relative">
                          <span className="absolute left-0 text-[#8F6B24]">•</span>
                          {renderPolicyBold(line.slice(2))}
                        </p>
                      );
                    }
                    return <p key={i}>{renderPolicyBold(line)}</p>;
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUPPORT & PRIVACY REQUESTS */}
      {subTab === 'support' && (
        <div className="space-y-4">
          {supportRequests.length === 0 ? (
            <div className="p-8 border border-[#D6AD60]/20 bg-[#120F0C] text-xs text-[#A89F91]">
              No customer support, complaint, refund, or privacy requests yet.
            </div>
          ) : (
            supportRequests.map((req) => (
              <div key={req.id} className="p-5 border border-[#D6AD60]/25 bg-[#120F0C] space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#F5EFE4]">
                      {req.name}{' '}
                      <span className="ml-2 px-2 py-0.5 text-[10px] uppercase border border-[#D6AD60]/35 text-[#D6AD60]">
                        {req.category}
                      </span>
                    </p>
                    <p className="text-[#A89F91]">
                      {req.phone} {req.email ? `· ${req.email}` : ''}{' '}
                      {req.orderNumber ? `· Order: ${req.orderNumber}` : ''} · {toDateLabel(req.createdAt)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 border border-[#D6AD60]/40 text-[#D6AD60] text-[10px] uppercase font-semibold">
                    {req.status}
                  </span>
                </div>
                <p className="text-[#F5EFE4]/85 bg-[#080706] p-3 border border-[#D6AD60]/15 leading-relaxed">
                  {req.message}
                </p>
                <div className="space-y-2 pt-2 border-t border-[#D6AD60]/15">
                  <input
                    type="text"
                    value={supNotes[req.id] ?? req.adminNote ?? ''}
                    onChange={(e) => setSupNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                    placeholder="Admin resolution note..."
                    className="w-full h-9 px-3 bg-[#080706] border border-[#D6AD60]/25 text-xs text-[#F5EFE4]"
                  />
                  <div className="flex flex-wrap gap-2">
                    {(['Open', 'In Review', 'Resolved', 'Closed'] as SupportRequestStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleSupportStatus(req.id, st)}
                        className="px-3.5 h-8 border border-[#D6AD60]/35 text-[#F5EFE4] hover:border-[#D6AD60] cursor-pointer disabled:opacity-50"
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TABLE RESERVATIONS */}
      {subTab === 'reservations' && (
        <div className="space-y-3">
          {reservations.length === 0 ? (
            <div className="p-8 border border-[#D6AD60]/20 bg-[#120F0C] text-xs text-[#A89F91]">
              No table reservation records yet.
            </div>
          ) : (
            reservations.map((res) => (
              <div key={res.id} className="p-4 border border-[#D6AD60]/25 bg-[#120F0C] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-semibold text-[#F5EFE4]">
                    {res.guestName} · {res.guestPhone}
                  </p>
                  <p className="text-[#A89F91]">
                    {res.guests} Guests · {res.seating} · {res.dayLabel} at {res.timeSlot}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 border border-[#D6AD60]/35 text-[#D6AD60] text-[10px] uppercase">
                    {res.status}
                  </span>
                  {(['Confirmed', 'Cancelled'] as ReservationStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={busyId === res.id}
                      onClick={() => void handleReservationStatus(res.id, st)}
                      className="px-3 h-8 border border-[#D6AD60]/35 text-[#F5EFE4] hover:border-[#D6AD60] cursor-pointer disabled:opacity-50"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* IMMUTABLE AUDIT LOGS */}
      {subTab === 'audit' && (
        <div className="border border-[#D6AD60]/25 bg-[#120F0C] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#D6AD60]/25 text-[#D6AD60] uppercase text-[10px]">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">Role</th>
                <th className="p-3">Action</th>
                <th className="p-3">Target</th>
                <th className="p-3">Summary (Minimal PII)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6AD60]/12">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-[#A89F91]">
                    No audit log entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3 whitespace-nowrap text-[#A89F91]">{toDateLabel(log.createdAt)}</td>
                    <td className="p-3 whitespace-nowrap text-[#F5EFE4]">{log.actorRole}</td>
                    <td className="p-3 font-mono text-[#D6AD60] whitespace-nowrap">{log.action}</td>
                    <td className="p-3 text-[#A89F91] whitespace-nowrap">{log.targetType}:{log.targetId.slice(0, 10)}</td>
                    <td className="p-3 text-[#F5EFE4]/85">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
