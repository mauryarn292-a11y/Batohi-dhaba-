import { useEffect, useState, type FormEvent } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Shield,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import { toDateLabel } from '../lib/firebase';
import {
  ORDER_STATUS_SEQUENCE,
  type AppRoute,
  type DeletionRequestStatus,
  type OrderStatus,
} from '../types/royal';
import { ProductCard } from '../components/ProductCard';

function RequireAuthPanel({ label }: { label: string }) {
  const { navigate } = useRoyalApp();
  return (
    <section className="max-w-xl mx-auto px-5 py-24 text-center">
      <div className="rounded-2xl border border-[#F5B700]/28 bg-[#2C0B12] p-10 space-y-5">
        <div className="w-12 h-12 mx-auto rounded-full border border-[#F5B700]/50 bg-[#160508] flex items-center justify-center text-[#F5B700]">
          <UserIcon className="w-5 h-5" />
        </div>
        <h1 className="font-poster text-3xl uppercase tracking-wide text-[#FAF3E6]">
          Sign in to view {label}
        </h1>
        <p className="text-xs text-[#FAF3E6]/72">
          Your personal orders, reservations, saved addresses, and privacy settings are protected by Firebase Authentication.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('login')}
            className="px-6 h-11 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold uppercase tracking-widest cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate('register')}
            className="px-6 h-11 rounded-xl border border-[#FAF3E6]/35 text-[#FAF3E6] text-xs uppercase tracking-widest cursor-pointer"
          >
            Create Account
          </button>
        </div>
      </div>
    </section>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, string> = {
    Pending: 'bg-[#F5B700]/15 text-[#F5B700] border-[#F5B700]/50',
    Accepted: 'bg-[#1A2B4C]/40 text-[#9BBBF7] border-[#4A74C4]/50',
    Preparing: 'bg-[#4C2F12]/45 text-[#F6BD7A] border-[#C9812D]/50',
    Ready: 'bg-[#103828]/50 text-[#6EE7B7] border-[#2AA362]/50',
    'Out for Delivery': 'bg-[#281E4C]/50 text-[#C4B5FD] border-[#7C66D6]/50',
    Delivered: 'bg-[#103828]/60 text-[#6EE7B7] border-[#2AA362]/60',
    Rejected: 'bg-[#3D1515]/60 text-[#F2B5B5] border-[#C94A4A]/50',
    Cancelled: 'bg-[#1C1A17] text-[#A89F91] border-[#4A463E]',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-medium border ${styles[status]}`}>
      {status}
    </span>
  );
}

function DeletionBadge({ status }: { status: DeletionRequestStatus }) {
  const styles: Record<DeletionRequestStatus, string> = {
    Pending: 'bg-[#F5B700]/15 text-[#F5B700] border-[#F5B700]/50',
    Approved: 'bg-[#1A2B4C]/40 text-[#9BBBF7] border-[#4A74C4]/50',
    Processing: 'bg-[#4C2F12]/45 text-[#F6BD7A] border-[#C9812D]/50',
    Completed: 'bg-[#103828]/55 text-[#6EE7B7] border-[#2AA362]/55',
    Rejected: 'bg-[#3D1515]/60 text-[#FECACA] border-[#F87171]/50',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider border ${styles[status]}`}>
      {status}
    </span>
  );
}

type AccountTab = 'profile' | 'orders' | 'reservations' | 'security' | 'privacy' | 'delete';

export function ProfilePage() {
  const {
    authReady,
    user,
    profile,
    hasAdminAccess,
    updateUserProfile,
    savePrivacySettings,
    changeUserPassword,
    verifyIdentityForDeletion,
    submitDeletionRequest,
    cancelMyReservation,
    exportMyDataJson,
    addresses,
    saveAddress,
    deleteAddress,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    myOrders,
    myReservations,
    myDeletionRequests,
    wishlistIds,
    logout,
    navigate,
    notify,
  } = useRoyalApp();

  const [tab, setTab] = useState<AccountTab>('profile');

  // Profile form
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setPhone(profile?.phone || '');
  }, [profile?.displayName, profile?.phone, user?.displayName]);

  // Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('Unchahar');
  const [addrPostal, setAddrPostal] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  // Change password form
  const usesPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password'),
  );
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');

  // Privacy toggles
  const [marketingOptIn, setMarketingOptIn] = useState(Boolean(profile?.marketingOptIn));
  const [analyticsOptIn, setAnalyticsOptIn] = useState(Boolean(profile?.analyticsOptIn));
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  useEffect(() => {
    setMarketingOptIn(Boolean(profile?.marketingOptIn));
    setAnalyticsOptIn(Boolean(profile?.analyticsOptIn));
  }, [profile?.marketingOptIn, profile?.analyticsOptIn]);

  // Account deletion flow
  const [delReason, setDelReason] = useState('');
  const [delPassword, setDelPassword] = useState('');
  const [delConfirmWord, setDelConfirmWord] = useState('');
  const [delConsent, setDelConsent] = useState(false);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState('');
  const [delDone, setDelDone] = useState(false);

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-5 py-20 text-sm text-[#FAF3E6]/70">
        Loading account...
      </div>
    );
  }
  if (!user) return <RequireAuthPanel label="your account" />;

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUserProfile(displayName || profile?.displayName || 'Guest', phone);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      await saveAddress({
        label: addrLabel.trim() || 'Home',
        recipientName: addrRecipient.trim() || profile?.displayName || 'Guest',
        phone: addrPhone.trim(),
        street: addrStreet.trim(),
        city: addrCity.trim(),
        postalCode: addrPostal.trim(),
        isDefault: addresses.length === 0,
      });
      setAddrStreet('');
      setAddrPostal('');
      setShowAddrForm(false);
    } finally {
      setSavingAddr(false);
    }
  };

  const handleResendVerification = async () => {
    setSendingVerify(true);
    try {
      await sendEmailVerification(user);
      notify('Verification email sent. Check your inbox.', 'success');
    } catch {
      notify('Could not send verification email right now.', 'error');
    } finally {
      setSendingVerify(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    if (newPwd.length < 6) {
      setPwdMsg('New password must be at least 6 characters.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdMsg('New password and confirmation do not match.');
      return;
    }
    setChangingPwd(true);
    try {
      await changeUserPassword(currentPwd, newPwd);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdMsg('Password changed successfully.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update password.';
      setPwdMsg(
        msg.includes('invalid-credential') || msg.includes('wrong-password')
          ? 'Current password is incorrect.'
          : msg,
      );
    } finally {
      setChangingPwd(false);
    }
  };

  const handleSavePrivacy = async () => {
    setSavingPrivacy(true);
    try {
      await savePrivacySettings({ marketingOptIn, analyticsOptIn });
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleExportData = () => {
    const data = exportMyDataJson();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `batohi-dhaba-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Your account data export has been downloaded.', 'success');
  };

  const handleResetCookieChoice = () => {
    try {
      window.localStorage.removeItem('batohi_cookie_consent');
      window.dispatchEvent(new Event('batohi:cookie-reset'));
      notify('Cookie banner reopened. You can update your choice.', 'info');
    } catch {
      notify('Unable to reset cookie banner right now.', 'error');
    }
  };

  const hasOpenDeletion = myDeletionRequests.some(
    (r) => r.status === 'Pending' || r.status === 'Approved' || r.status === 'Processing',
  );

  const handleSubmitDeletion = async (e: FormEvent) => {
    e.preventDefault();
    setDelError('');
    setDelDone(false);
    if (!delConsent) {
      setDelError('Please tick the confirmation checkbox acknowledging what will be deleted vs. retained.');
      return;
    }
    if (delConfirmWord.trim().toUpperCase() !== 'DELETE') {
      setDelError('Please type DELETE in capital letters to confirm your explicit request.');
      return;
    }
    if (usesPasswordProvider && !delPassword) {
      setDelError('Please enter your current password to verify your identity.');
      return;
    }
    setDelBusy(true);
    try {
      const method = await verifyIdentityForDeletion(usesPasswordProvider ? delPassword : undefined);
      await submitDeletionRequest(delReason, method);
      setDelPassword('');
      setDelReason('');
      setDelConfirmWord('');
      setDelConsent(false);
      setDelDone(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verification failed.';
      setDelError(
        msg.includes('invalid-credential') || msg.includes('wrong-password')
          ? 'Incorrect password. Identity could not be verified.'
          : msg.includes('popup-closed')
            ? 'Google verification popup closed before completing.'
            : 'Identity verification failed. Please check your credentials and try again.',
      );
    } finally {
      setDelBusy(false);
    }
  };

  const tabs: { id: AccountTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'orders', label: `Orders (${myOrders.length})`, icon: Package },
    { id: 'reservations', label: `Reservations (${myReservations.length})`, icon: CalendarDays },
    { id: 'security', label: 'Security', icon: KeyRound },
    { id: 'privacy', label: 'Privacy Settings', icon: ShieldCheck },
    { id: 'delete', label: 'Delete Account', icon: Trash2 },
  ];

  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-8">
      {/* Account Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#F5B700]/20 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B700]">
            Customer Dashboard
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-poster text-3xl sm:text-4xl font-extrabold uppercase text-[#FAF3E6]">
              {profile?.displayName || user.displayName || 'Guest'}
            </h1>
            {profile?.isVerified && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border border-[#2AA362]/50 bg-[#103828]/50 text-[#6EE7B7] text-[10px] uppercase tracking-wider">
                <CheckCircle2 className="w-3 h-3" /> Verified Member
              </span>
            )}
          </div>
          <p className="text-xs text-[#FAF3E6]/70">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasAdminAccess && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="px-4 h-10 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Dashboard</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="px-4 h-10 rounded-xl border border-[#FAF3E6]/35 hover:border-[#F5B700] text-xs font-medium text-[#FAF3E6] inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {profile?.isBlocked && (
        <div className="p-4 rounded-xl border border-[#F87171]/60 bg-[#3B1018] flex items-start gap-3">
          <XCircle className="w-5 h-5 text-[#FECACA] shrink-0 mt-0.5" />
          <div className="text-xs text-[#FECACA] space-y-0.5">
            <p className="font-semibold uppercase tracking-wider">Account Restricted</p>
            <p>
              {profile.blockedReason ||
                'Your account is currently restricted. Please contact Batohi Dhaba support for assistance.'}
            </p>
          </div>
        </div>
      )}

      {!user.emailVerified && (
        <div className="p-4 rounded-xl border border-[#F5B700]/40 bg-[#2C0B12] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#FAF3E6]/88">
            Your email address is not yet verified. Verify it to strengthen account security.
          </p>
          <button
            type="button"
            disabled={sendingVerify}
            onClick={() => void handleResendVerification()}
            className="px-4 h-9 rounded-lg bg-[#F5B700] text-[#1D0F0E] text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
          >
            {sendingVerify ? 'Sending...' : 'Send Verification Email'}
          </button>
        </div>
      )}

      {/* Responsive Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? item.id === 'delete'
                    ? 'bg-[#B91C1C] text-white'
                    : 'bg-[#F5B700] text-[#1D0F0E]'
                  : 'bg-[#2C0B12] border border-[#FAF3E6]/18 text-[#FAF3E6]/85 hover:border-[#F5B700]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: PROFILE */}
      {tab === 'profile' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className="text-left rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-5 hover:border-[#F5B700]/65 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-[#F5B700]">
                <Package className="w-5 h-5" />
                <span className="font-mono text-2xl font-bold text-[#FAF3E6] tabular-nums">
                  {myOrders.length}
                </span>
              </div>
              <p className="mt-3 text-sm font-bold text-[#F5B700]">My Orders</p>
              <p className="text-xs text-[#FAF3E6]/70">History &amp; live kitchen status</p>
            </button>

            <button
              type="button"
              onClick={() => navigate('wishlist')}
              className="text-left rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-5 hover:border-[#F5B700]/65 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-[#F5B700]">
                <Heart className="w-5 h-5" />
                <span className="font-mono text-2xl font-bold text-[#FAF3E6] tabular-nums">
                  {wishlistIds.length}
                </span>
              </div>
              <p className="mt-3 text-sm font-bold text-[#F5B700]">Wishlist</p>
              <p className="text-xs text-[#FAF3E6]/70">Saved favorite dishes</p>
            </button>

            <button
              type="button"
              onClick={() => setTab('reservations')}
              className="text-left rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-5 hover:border-[#F5B700]/65 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-[#F5B700]">
                <CalendarDays className="w-5 h-5" />
                <span className="font-mono text-2xl font-bold text-[#FAF3E6] tabular-nums">
                  {myReservations.length}
                </span>
              </div>
              <p className="mt-3 text-sm font-bold text-[#F5B700]">My Reservations</p>
              <p className="text-xs text-[#FAF3E6]/70">Table booking requests</p>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-5 rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-4 self-start"
            >
              <h2 className="font-poster text-xl font-bold uppercase text-[#F5B700]">
                Update Profile &amp; Contact
              </h2>
              <div className="space-y-1">
                <label className="text-[11px] text-[#FAF3E6]/70">Full Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] focus:outline-none focus:border-[#F5B700]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#FAF3E6]/70">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 Phone Number"
                  className="w-full h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] focus:outline-none focus:border-[#F5B700]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#FAF3E6]/70">Email (login identity)</label>
                <input
                  type="email"
                  value={user.email || ''}
                  disabled
                  className="w-full h-11 rounded-xl px-3.5 bg-[#1C070B] border border-[#FAF3E6]/12 text-sm text-[#FAF3E6]/60"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="w-full h-11 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold uppercase tracking-[0.14em] cursor-pointer disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
              <p className="text-[11px] text-[#FAF3E6]/60">
                Need help?{' '}
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="text-[#F5B700] underline cursor-pointer"
                >
                  Contact Support
                </button>
              </p>
            </form>

            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-poster text-xl font-bold uppercase text-[#F5B700]">
                    Saved Contact &amp; Addresses
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setAddrRecipient(profile?.displayName || user.displayName || '');
                      setAddrPhone(profile?.phone || '');
                      setShowAddrForm((v) => !v);
                    }}
                    className="px-3.5 h-9 rounded-lg border border-[#F5B700]/50 text-[#F5B700] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5B700] hover:text-[#1D0F0E] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddrForm ? 'Close' : 'Add'}</span>
                  </button>
                </div>

                {showAddrForm && (
                  <form
                    onSubmit={handleAddAddress}
                    className="p-4 rounded-xl border border-[#FAF3E6]/18 bg-[#160508] space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input required placeholder="Label (Home / Office)" value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} className="h-10 rounded-lg px-3 bg-[#2C0B12] border border-[#FAF3E6]/20 text-xs text-[#FAF3E6]" />
                      <input required placeholder="Recipient Name" value={addrRecipient} onChange={(e) => setAddrRecipient(e.target.value)} className="h-10 rounded-lg px-3 bg-[#2C0B12] border border-[#FAF3E6]/20 text-xs text-[#FAF3E6]" />
                      <input required placeholder="Phone Number" value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} className="h-10 rounded-lg px-3 bg-[#2C0B12] border border-[#FAF3E6]/20 text-xs text-[#FAF3E6]" />
                      <input required placeholder="Postal Code" value={addrPostal} onChange={(e) => setAddrPostal(e.target.value)} className="h-10 rounded-lg px-3 bg-[#2C0B12] border border-[#FAF3E6]/20 text-xs text-[#FAF3E6]" />
                    </div>
                    <input required placeholder="Street Address & Landmark" value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} className="w-full h-10 rounded-lg px-3 bg-[#2C0B12] border border-[#FAF3E6]/20 text-xs text-[#FAF3E6]" />
                    <input required placeholder="City" value={addrCity} onChange={(e) => setAddrCity(e.target.value)} className="w-full h-10 rounded-lg px-3 bg-[#2C0B12] border border-[#FAF3E6]/20 text-xs text-[#FAF3E6]" />
                    <button type="submit" disabled={savingAddr} className="px-5 h-9 rounded-lg bg-[#F5B700] text-[#1D0F0E] text-xs font-bold cursor-pointer">
                      {savingAddr ? 'Saving...' : 'Save Address'}
                    </button>
                  </form>
                )}

                {addresses.length === 0 ? (
                  <p className="text-xs text-[#FAF3E6]/65">No saved addresses yet.</p>
                ) : (
                  <div className="space-y-3">
                    {addresses.map((addr) => (
                      <div key={addr.id} className="p-4 rounded-xl border border-[#FAF3E6]/15 bg-[#160508] flex items-start justify-between gap-4">
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-1.5 text-[#F5B700] font-semibold">
                            <MapPin className="w-3.5 h-3.5" /> {addr.label}
                          </div>
                          <p className="text-[#FAF3E6]">{addr.recipientName} · {addr.phone}</p>
                          <p className="text-[#FAF3E6]/70">{addr.street}, {addr.city} - {addr.postalCode}</p>
                        </div>
                        <button type="button" onClick={() => void deleteAddress(addr.id)} className="text-[#FAF3E6]/55 hover:text-[#F87171] cursor-pointer" aria-label="Delete address">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-poster text-xl font-bold uppercase text-[#F5B700] inline-flex items-center gap-2">
                    <Bell className="w-4 h-4" /> Notifications
                  </h2>
                  {unreadNotificationCount > 0 && (
                    <button type="button" onClick={() => void markAllNotificationsRead()} className="text-[11px] text-[#FAF3E6]/70 hover:text-[#F5B700] cursor-pointer">
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#FAF3E6]/65">No notifications yet.</p>
                ) : (
                  <div className="divide-y divide-[#FAF3E6]/12">
                    {notifications.map((note) => (
                      <div key={note.id} className={`py-3 flex items-start justify-between gap-4 ${note.isRead ? 'opacity-60' : ''}`}>
                        <div className="space-y-1">
                          <span className="px-1.5 py-0.5 rounded text-[9px] uppercase border border-[#F5B700]/35 text-[#F5B700]">
                            {note.category || 'order'}
                          </span>
                          <p className="text-xs font-semibold text-[#FAF3E6]">{note.title}</p>
                          <p className="text-[11px] text-[#FAF3E6]/70">{note.message}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 text-[11px]">
                          {note.orderId && (
                            <button type="button" onClick={() => navigate('track-order', note.orderId)} className="text-[#F5B700] hover:underline cursor-pointer">
                              Track
                            </button>
                          )}
                          {!note.orderId && note.targetRoute && (
                            <button
                              type="button"
                              onClick={() => {
                                void markNotificationRead(note.id);
                                navigate(note.targetRoute as AppRoute);
                              }}
                              className="text-[#F5B700] hover:underline cursor-pointer"
                            >
                              Open
                            </button>
                          )}
                          {!note.isRead && (
                            <button type="button" onClick={() => void markNotificationRead(note.id)} className="text-[#FAF3E6]/65 hover:text-white cursor-pointer">
                              Read
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ORDERS */}
      {tab === 'orders' && (
        <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-poster text-2xl font-bold uppercase text-[#F5B700]">
              My Order History
            </h2>
            <button
              type="button"
              onClick={() => navigate('orders')}
              className="text-xs text-[#F5B700] hover:underline cursor-pointer"
            >
              Open Full Orders Page →
            </button>
          </div>
          {myOrders.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <Package className="w-8 h-8 mx-auto text-[#F5B700]" />
              <p className="text-sm text-[#FAF3E6]/75">No orders placed yet.</p>
              <button
                type="button"
                onClick={() => navigate('menu')}
                className="px-6 h-10 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold uppercase cursor-pointer"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 rounded-xl bg-[#160508] border border-[#FAF3E6]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-[#F5B700]">{order.orderNumber}</span>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="text-xs text-[#FAF3E6]/70">
                      {toDateLabel(order.createdAt)} · {order.items.length} item(s) · {order.paymentMethod}
                    </p>
                    <p className="text-xs text-[#FAF3E6]/85 line-clamp-1">
                      {order.items.map((item) => `${item.quantity}× ${item.name}`).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-base font-bold text-[#F5B700]">₹{order.grandTotal}</span>
                    <button
                      type="button"
                      onClick={() => navigate('track-order', order.id)}
                      className="px-4 h-9 rounded-lg bg-[#F5B700] text-[#1D0F0E] text-xs font-bold cursor-pointer"
                    >
                      Track
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: RESERVATIONS */}
      {tab === 'reservations' && (
        <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-poster text-2xl font-bold uppercase text-[#F5B700]">
              My Table Reservations
            </h2>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="text-xs text-[#F5B700] hover:underline cursor-pointer"
            >
              Book New Table →
            </button>
          </div>
          {myReservations.length === 0 ? (
            <div className="py-10 text-center space-y-2 text-xs text-[#FAF3E6]/70">
              <CalendarDays className="w-8 h-8 mx-auto text-[#F5B700]" />
              <p>No table reservations saved in your account yet.</p>
              <p>When signed in, requests made from the home page Book A Table section appear here automatically.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {myReservations.map((res) => (
                <div
                  key={res.id}
                  className="p-4 rounded-xl bg-[#160508] border border-[#FAF3E6]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#FAF3E6]">{res.guestName}</span>
                      <span className="px-2 py-0.5 rounded bg-[#F5B700]/15 text-[#F5B700] text-[10px] font-bold uppercase">
                        {res.status}
                      </span>
                    </div>
                    <p className="text-[#FAF3E6]/72">
                      {res.guests} Guests · {res.seating} · {res.dayLabel} at {res.timeSlot}
                    </p>
                  </div>
                  {res.status === 'Requested' && (
                    <button
                      type="button"
                      onClick={() => void cancelMyReservation(res.id)}
                      className="px-4 h-9 rounded-lg border border-[#F87171]/45 text-[#FECACA] text-xs font-semibold cursor-pointer self-start sm:self-auto"
                    >
                      Cancel Request
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: SECURITY */}
      {tab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-4">
            <h2 className="font-poster text-xl font-bold uppercase text-[#F5B700]">
              Session &amp; Verification
            </h2>
            <div className="space-y-2 text-xs text-[#FAF3E6]/82">
              <p>
                <strong>Signed-in Email:</strong> {user.email}
              </p>
              <p>
                <strong>Email Verification:</strong>{' '}
                {user.emailVerified ? (
                  <span className="text-[#6EE7B7] font-semibold">Verified</span>
                ) : (
                  <span className="text-[#F5B700] font-semibold">Not Verified</span>
                )}
              </p>
              <p>
                <strong>Sign-In Method:</strong>{' '}
                {usesPasswordProvider ? 'Email & Password' : 'Google Account'}
              </p>
            </div>
            {!user.emailVerified && (
              <button
                type="button"
                disabled={sendingVerify}
                onClick={() => void handleResendVerification()}
                className="px-5 h-10 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {sendingVerify ? 'Sending...' : 'Send Verification Email'}
              </button>
            )}
            <div className="pt-4 border-t border-[#FAF3E6]/15 space-y-2">
              <p className="text-[11px] text-[#FAF3E6]/65">
                Signing out ends your current session cleanly and <strong>never</strong> deletes your account.
              </p>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-5 h-10 rounded-xl border border-[#FAF3E6]/35 hover:border-[#F5B700] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Secure Sign Out
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-4">
            <h2 className="font-poster text-xl font-bold uppercase text-[#F5B700]">
              Change Password
            </h2>
            {!usesPasswordProvider ? (
              <p className="text-xs text-[#FAF3E6]/75 leading-relaxed">
                Your account uses <strong>Google Sign-In</strong>. Manage your password directly from your Google Account security settings. Batohi Dhaba never stores your password.
              </p>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-3">
                <input
                  type="password"
                  required
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  placeholder="Current Password"
                  className="w-full h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="New Password (min 6 characters)"
                  className="w-full h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  placeholder="Confirm New Password"
                  className="w-full h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]"
                />
                {pwdMsg && (
                  <p className={`text-xs ${pwdMsg.includes('successfully') ? 'text-[#6EE7B7]' : 'text-[#FECACA]'}`}>
                    {pwdMsg}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={changingPwd}
                  className="w-full h-11 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                >
                  {changingPwd ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB: PRIVACY SETTINGS */}
      {tab === 'privacy' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-5">
            <div>
              <h2 className="font-poster text-2xl font-bold uppercase text-[#F5B700]">
                Privacy &amp; Consent Preferences
              </h2>
              <p className="text-xs text-[#FAF3E6]/72 mt-1">
                Control how Batohi Dhaba uses optional preferences. Essential authentication &amp; order processing remain active while you use the service.
              </p>
            </div>

            <div className="space-y-3">
              <label className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#160508] border border-[#FAF3E6]/15 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[#FAF3E6]">Marketing Offers &amp; Updates</p>
                  <p className="text-xs text-[#FAF3E6]/68">
                    Allow optional festive offers and promotional announcements. Off by default.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="mt-1 accent-[#F5B700] w-4 h-4 shrink-0"
                />
              </label>

              <label className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#160508] border border-[#FAF3E6]/15 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[#FAF3E6]">Optional Analytics Consent</p>
                  <p className="text-xs text-[#FAF3E6]/68">
                    Allow non-essential usage analytics if enabled in the future. No third-party ad pixels run without your consent.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsOptIn}
                  onChange={(e) => setAnalyticsOptIn(e.target.checked)}
                  className="mt-1 accent-[#F5B700] w-4 h-4 shrink-0"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={savingPrivacy}
                onClick={() => void handleSavePrivacy()}
                className="px-6 h-11 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold uppercase cursor-pointer disabled:opacity-60"
              >
                {savingPrivacy ? 'Saving...' : 'Save Preferences'}
              </button>
              <button
                type="button"
                onClick={handleResetCookieChoice}
                className="px-5 h-11 rounded-xl border border-[#FAF3E6]/30 text-xs font-semibold cursor-pointer"
              >
                Manage Cookie Banner
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-4">
            <h3 className="font-poster text-xl font-bold uppercase text-[#F5B700]">
              Your DPDP Data Rights
            </h3>
            <p className="text-xs text-[#FAF3E6]/75 leading-relaxed">
              You may download a copy of your stored account data, submit a data correction/grievance request, or read our full data protection policies below.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExportData}
                className="px-5 h-10 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download My Data (JSON)
              </button>
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="px-5 h-10 rounded-xl border border-[#FAF3E6]/30 text-xs font-semibold cursor-pointer"
              >
                Request Correction / Privacy Help
              </button>
              <button
                type="button"
                onClick={() => navigate('privacy')}
                className="px-5 h-10 rounded-xl border border-[#FAF3E6]/30 text-xs font-semibold cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => navigate('data-protection-policy')}
                className="px-5 h-10 rounded-xl border border-[#FAF3E6]/30 text-xs font-semibold cursor-pointer"
              >
                Data Protection Policy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB: DELETE MY ACCOUNT */}
      {tab === 'delete' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#F87171]/45 bg-[#2C0B12] p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-[#F87171] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="font-poster text-2xl font-bold uppercase text-[#FAF3E6]">
                  Delete My Account
                </h2>
                <p className="text-xs text-[#FAF3E6]/78 leading-relaxed">
                  Only submitting this explicit verified request initiates account deletion.{' '}
                  <strong>Logging out never deletes your account.</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#160508] border border-[#F87171]/30 space-y-2">
                <p className="font-bold text-[#FECACA] uppercase tracking-wider">What Will Be Deleted / Anonymized</p>
                <ul className="space-y-1 text-[#FAF3E6]/78 list-disc pl-4">
                  <li>Your profile name, phone number &amp; email identifier</li>
                  <li>All saved delivery addresses</li>
                  <li>Your saved wishlist dishes</li>
                  <li>Marketing &amp; optional analytics preferences</li>
                  <li>Active access / sessions once deletion completes</li>
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-[#160508] border border-[#F5B700]/30 space-y-2">
                <p className="font-bold text-[#F5B700] uppercase tracking-wider">Legally Retained (Restricted Access)</p>
                <ul className="space-y-1 text-[#FAF3E6]/78 list-disc pl-4">
                  <li>Completed order amounts &amp; tax/GST invoice totals (anonymized, required under Indian accounting/tax law)</li>
                  <li>Minimal audit log confirming your deletion request was fulfilled</li>
                  <li>No plaintext passwords are ever stored</li>
                </ul>
              </div>
            </div>

            {delDone && (
              <div className="p-4 rounded-xl border border-[#2AA362]/50 bg-[#103828]/50 text-xs text-[#9CEBC6] flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Your verified account deletion request has been submitted. Our team will process it and you can track its status below.
                </span>
              </div>
            )}

            {delError && (
              <div className="p-3.5 rounded-xl border border-[#F87171]/55 bg-[#3B1018] text-xs text-[#FECACA]">
                {delError}
              </div>
            )}

            {hasOpenDeletion ? (
              <div className="p-4 rounded-xl border border-[#F5B700]/40 bg-[#160508] text-xs text-[#F5B700]">
                You already have an active account deletion request under review. Track its status in the table below.
              </div>
            ) : (
              <form onSubmit={handleSubmitDeletion} className="space-y-4 pt-2 border-t border-[#FAF3E6]/15">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#FAF3E6]">
                    Reason for Deletion (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={delReason}
                    onChange={(e) => setDelReason(e.target.value)}
                    placeholder="Optional feedback..."
                    className="w-full rounded-xl p-3 bg-[#160508] border border-[#FAF3E6]/22 text-xs text-[#FAF3E6]"
                  />
                </div>

                {usesPasswordProvider ? (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#FAF3E6]">
                      Verify Your Identity (Current Password)
                    </label>
                    <input
                      type="password"
                      required
                      value={delPassword}
                      onChange={(e) => setDelPassword(e.target.value)}
                      placeholder="Re-enter your current password"
                      className="w-full h-11 rounded-xl px-3.5 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6]"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-[#F5B700]">
                    When you click submit below, a Google verification popup will confirm your identity before submitting the request.
                  </p>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#FAF3E6]">
                    Type <span className="font-mono text-[#F87171]">DELETE</span> to confirm
                  </label>
                  <input
                    type="text"
                    required
                    value={delConfirmWord}
                    onChange={(e) => setDelConfirmWord(e.target.value)}
                    placeholder="DELETE"
                    className="w-full sm:w-64 h-11 rounded-xl px-3.5 bg-[#160508] border border-[#F87171]/40 text-sm text-[#FAF3E6] font-mono"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#FAF3E6]/82 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={delConsent}
                    onChange={(e) => setDelConsent(e.target.checked)}
                    className="mt-0.5 accent-[#F87171] shrink-0"
                  />
                  <span>
                    I understand this submits an account deletion request under the{' '}
                    <button
                      type="button"
                      onClick={() => navigate('account-deletion-policy')}
                      className="text-[#F5B700] underline cursor-pointer"
                    >
                      Account Deletion Policy
                    </button>{' '}
                    and that legally required tax/invoice records may be retained in anonymized form.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={delBusy || !delConsent}
                  className="px-6 h-12 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {delBusy ? 'Verifying & Submitting...' : 'Verify Identity & Submit Deletion Request'}
                </button>
              </form>
            )}
          </div>

          {/* Deletion Request Status Tracker */}
          <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-4">
            <h3 className="font-poster text-xl font-bold uppercase text-[#F5B700]">
              My Deletion Requests
            </h3>
            {myDeletionRequests.length === 0 ? (
              <p className="text-xs text-[#FAF3E6]/65">No account deletion requests submitted.</p>
            ) : (
              <div className="space-y-3">
                {myDeletionRequests.map((req) => (
                  <div key={req.id} className="p-4 rounded-xl bg-[#160508] border border-[#FAF3E6]/15 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[#FAF3E6]/75">Request #{req.id.slice(0, 8)}</span>
                      <DeletionBadge status={req.status} />
                    </div>
                    <p className="text-[#FAF3E6]/70">
                      Submitted: {toDateLabel(req.createdAt)} · Verified via {req.verifiedMethod}
                    </p>
                    {req.adminNote && (
                      <p className="text-[#FAF3E6]/85">Note: {req.adminNote}</p>
                    )}
                    {req.retainedSummary && (
                      <p className="text-[11px] text-[#F5B700]">{req.retainedSummary}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function OrdersPage() {
  const { authReady, user, myOrders, navigate } = useRoyalApp();
  if (!authReady) return <div className="max-w-5xl mx-auto px-5 py-20 text-sm text-[#FAF3E6]/70">Loading orders...</div>;
  if (!user) return <RequireAuthPanel label="your orders" />;

  return (
    <section className="max-w-5xl mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div className="border-b border-[#F5B700]/20 pb-5">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B700]">Order History</p>
        <h1 className="font-poster text-4xl font-extrabold uppercase text-[#FAF3E6]">
          My Orders
        </h1>
      </div>

      {myOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-12 text-center space-y-4">
          <Package className="w-8 h-8 mx-auto text-[#F5B700]" />
          <h2 className="font-poster text-2xl font-bold uppercase text-[#FAF3E6]">No Orders Yet</h2>
          <p className="text-xs text-[#FAF3E6]/70">Place your first order from our freshly prepared menu.</p>
          <button type="button" onClick={() => navigate('menu')} className="px-6 h-11 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold uppercase tracking-widest cursor-pointer">
            Explore Menu
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {myOrders.map((order) => (
            <div key={order.id} className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-[#F5B700]">{order.orderNumber}</span>
                  <StatusBadge status={order.status} />
                </div>
                <p className="text-xs text-[#FAF3E6]/70">
                  {toDateLabel(order.createdAt)} · {order.items.length} items · Cash on Delivery
                </p>
                <p className="text-xs text-[#FAF3E6]/88 line-clamp-1">
                  {order.items.map((item) => `${item.quantity}× ${item.name}`).join(', ')}
                </p>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <span className="font-mono text-lg font-semibold text-[#F5B700]">₹{order.grandTotal}</span>
                <button type="button" onClick={() => navigate('track-order', order.id)} className="px-4 h-9 rounded-lg bg-[#F5B700] text-[#1D0F0E] text-xs font-bold uppercase tracking-wider cursor-pointer">
                  View &amp; Track
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function OrderTrackingPage() {
  const { authReady, user, myOrders, routeParam, cancelMyOrder, settings, navigate } = useRoyalApp();
  const [cancelling, setCancelling] = useState(false);

  if (!authReady) return <div className="max-w-5xl mx-auto px-5 py-20 text-sm text-[#FAF3E6]/70">Loading tracking...</div>;
  if (!user) return <RequireAuthPanel label="order tracking" />;

  const order = routeParam
    ? myOrders.find((o) => o.id === routeParam || o.orderNumber === routeParam)
    : myOrders[0];

  if (!order) {
    return (
      <section className="max-w-xl mx-auto px-5 py-24 text-center space-y-4">
        <Clock className="w-8 h-8 mx-auto text-[#F5B700]" />
        <h1 className="font-poster text-3xl uppercase text-[#FAF3E6]">Order Not Found</h1>
        <button type="button" onClick={() => navigate('orders')} className="px-6 h-11 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold uppercase tracking-widest cursor-pointer">
          View My Orders
        </button>
      </section>
    );
  }

  const isTerminated = order.status === 'Cancelled' || order.status === 'Rejected';
  const activeStepIndex = ORDER_STATUS_SEQUENCE.indexOf(order.status);
  const waMessage = encodeURIComponent(
    `Hello ${settings.name}, enquiry regarding Order ${order.orderNumber} (Status: ${order.status}).`,
  );

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelMyOrder(order.id);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#F5B700]/20 pb-5">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B700]">Live Kitchen Status</p>
          <h1 className="font-poster text-3xl sm:text-4xl font-extrabold uppercase text-[#FAF3E6]">
            Order <span className="font-mono text-[#F5B700]">{order.orderNumber}</span>
          </h1>
          <p className="text-xs text-[#FAF3E6]/70">Placed {toDateLabel(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-5">
        {isTerminated ? (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-[#3B1018] border border-[#F87171]/50 text-[#FECACA]">
            <XCircle className="w-5 h-5 mt-0.5 shrink-0" />
            <p className="text-xs leading-relaxed">
              This order was marked <strong>{order.status}</strong>. Please contact us via Support or WhatsApp if you need assistance.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-4">
            {ORDER_STATUS_SEQUENCE.map((step, index) => {
              const done = index <= activeStepIndex;
              return (
                <div key={step} className="space-y-2">
                  <div className={`h-1.5 rounded-full w-full ${done ? 'bg-[#F5B700]' : 'bg-[#160508]'}`} />
                  <div className="flex items-center gap-1.5">
                    {done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#F5B700] shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-[#FAF3E6]/35 shrink-0" />
                    )}
                    <span className={`text-[11px] ${done ? 'text-[#FAF3E6] font-semibold' : 'text-[#FAF3E6]/45'}`}>
                      {step}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#FAF3E6]/15">
          <a
            href={`https://wa.me/${settings.whatsappNumber}?text=${waMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs text-[#F5B700] hover:underline"
          >
            <MessageCircle className="w-4 h-4" /> Ask Kitchen on WhatsApp
          </a>
          {order.status === 'Pending' && (
            <button
              type="button"
              disabled={cancelling}
              onClick={() => void handleCancel()}
              className="px-4 h-9 rounded-lg border border-[#F87171]/50 text-[#FECACA] text-xs cursor-pointer disabled:opacity-60"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7 rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-3 text-sm">
          <h2 className="font-poster text-xl uppercase text-[#F5B700]">Receipt</h2>
          <div className="divide-y divide-[#FAF3E6]/12">
            {order.items.map((item) => (
              <div key={item.productId} className="py-2.5 flex justify-between text-xs">
                <span className="text-[#FAF3E6]">{item.quantity}× {item.name}</span>
                <span className="font-mono text-[#F5B700]">₹{item.lineTotal}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between font-semibold pt-3 border-t border-[#F5B700]/25">
            <span className="text-[#FAF3E6]">Total</span>
            <span className="font-mono text-[#F5B700]">₹{order.grandTotal}</span>
          </div>
        </div>

        <div className="md:col-span-5 rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-6 space-y-2 text-xs text-[#FAF3E6]/75">
          <h2 className="font-poster text-xl uppercase text-[#F5B700] mb-2">Delivery</h2>
          <p className="text-[#FAF3E6] font-semibold">{order.customerName}</p>
          <p>{order.customerPhone}</p>
          <p className="leading-relaxed">{order.address}, {order.city} - {order.postalCode}</p>
          <p className="pt-2 text-[#F5B700]">
            Payment: {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online'} ({order.paymentStatus})
          </p>
        </div>
      </div>
    </section>
  );
}

export function WishlistPage() {
  const { authReady, user, products, wishlistIds, navigate } = useRoyalApp();
  if (!authReady) return <div className="max-w-6xl mx-auto px-5 py-20 text-sm text-[#FAF3E6]/70">Loading wishlist...</div>;
  if (!user) return <RequireAuthPanel label="your wishlist" />;

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div className="border-b border-[#F5B700]/20 pb-5">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B700]">Saved Favorites</p>
        <h1 className="font-poster text-4xl font-extrabold uppercase text-[#FAF3E6]">
          Wishlist
        </h1>
      </div>

      {savedProducts.length === 0 ? (
        <div className="rounded-2xl border border-[#F5B700]/22 bg-[#2C0B12] p-12 text-center space-y-4">
          <Heart className="w-8 h-8 mx-auto text-[#F5B700]" />
          <h2 className="font-poster text-2xl font-bold uppercase text-[#FAF3E6]">Your Wishlist Is Empty</h2>
          <button type="button" onClick={() => navigate('menu')} className="px-6 h-11 rounded-xl bg-[#F5B700] text-[#1D0F0E] text-xs font-bold uppercase tracking-widest cursor-pointer">
            Browse Menu
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
