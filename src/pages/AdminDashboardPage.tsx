import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  collection,
  getDocs,
  limit,
  onSnapshot,
  query,
} from 'firebase/firestore';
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
import {
  ArrowLeft,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  Database,
  Download,
  FileText,
  Film,
  FolderKanban,
  Globe,
  History,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Package,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import { ADMIN_BOOTSTRAP_EMAIL, db, toDateLabel } from '../lib/firebase';
import { uploadOwnerMediaFile } from '../lib/mediaUploadClient';
import { ROYAL_IMAGES } from '../data/royalSeed';
import { AdminUsersPanel } from '../components/admin/AdminUsersPanel';
import { AdminContentPanel } from '../components/admin/AdminContentPanel';
import { AdminPaymentsPanel } from '../components/admin/AdminPaymentsPanel';
import { AdminNotificationsPanel } from '../components/admin/AdminNotificationsPanel';
import { AdminReportsPanel } from '../components/admin/AdminReportsPanel';
import { AdminRolesPanel } from '../components/admin/AdminRolesPanel';
import { AdminPrivacyCompliancePanel } from '../components/admin/AdminPrivacyCompliancePanel';
import { AdminWebsiteEditorPanel } from '../components/admin/AdminWebsiteEditorPanel';
import { AdminMediaGalleryPanel } from '../components/admin/AdminMediaGalleryPanel';
import {
  ALL_ORDER_STATUSES,
  type AdminPermission,
  type AppNotification,
  type AuditLogEntry,
  type CmsBanner,
  type ContentBlock,
  type Coupon,
  type CustomerOrder,
  type MenuCategory,
  type MenuProduct,
  type OrderStatus,
  type RestaurantSettings,
  type StaffMember,
  type TableReservation,
  type TransactionRecord,
  type UserProfile,
} from '../types/royal';

type AdminTab = AdminPermission;

const PRESET_IMAGES = Object.entries(ROYAL_IMAGES)
  .filter(([key]) => key !== 'hero')
  .map(([label, url]) => ({ label, url }));

const PIE_COLORS = ['#D6AD60', '#244E9C', '#9A520B', '#1F7A4C', '#4C36A8', '#66635C', '#A63232'];

function toDateObj(val: unknown): Date | null {
  if (!val) return null;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate();
  }
  if (val instanceof Date) return val;
  if (typeof val === 'string') {
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function csvCell(value: unknown): string {
  const s = String(value ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function AdminDashboardPage() {
  const {
    authReady,
    user,
    isAdmin,
    isSuperAdmin,
    activeStaffMember,
    hasAdminAccess,
    adminPermissions,
    hasPermission,
    hasDraftChanges,
    signInWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    changeUserPassword,
    logout,
    navigate,
    products,
    categories,
    coupons,
    settings,
    isUsingDemoData,
    adminSeedDemoCatalog,
    adminSaveProduct,
    adminDeleteProduct,
    adminSaveCategory,
    adminDeleteCategory,
    adminUpdateOrderStatus,
    adminSaveCoupon,
    adminDeleteCoupon,
    adminSaveSettings,
    adminUpdateUser,
    adminSaveBanner,
    adminDeleteBanner,
    adminSaveContentBlock,
    adminSaveTransaction,
    adminUpdateTransactionStatus,
    adminDeleteTransaction,
    adminSendNotification,
    adminDeleteNotification,
    adminSaveStaffMember,
    adminDeleteStaffMember,
    notify,
  } = useRoyalApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [adminOrders, setAdminOrders] = useState<CustomerOrder[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [allBanners, setAllBanners] = useState<CmsBanner[]>([]);
  const [allContentBlocks, setAllContentBlocks] = useState<ContentBlock[]>([]);
  const [allTransactions, setAllTransactions] = useState<TransactionRecord[]>([]);
  const [sentNotifications, setSentNotifications] = useState<AppNotification[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [adminReservations, setAdminReservations] = useState<TableReservation[]>([]);
  const [recentAuditLogs, setRecentAuditLogs] = useState<AuditLogEntry[]>([]);
  const [seeding, setSeeding] = useState(false);

  // Dedicated Owner Login Gate state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginMode, setLoginMode] = useState<'login' | 'forgot'>('login');

  // Change Password Modal
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const foodVideoInputRef = useRef<HTMLInputElement>(null);
  const [uploadingFoodVideo, setUploadingFoodVideo] = useState(false);

  // Auto-select first permitted tab for delegated staff
  useEffect(() => {
    if (adminPermissions.length > 0 && !adminPermissions.includes(tab)) {
      setTab(adminPermissions[0]);
    }
  }, [adminPermissions, tab]);

  // Orders filters & drawer
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(null);

  // Food search & form modal
  const [foodSearch, setFoodSearch] = useState('');
  const [editingFood, setEditingFood] = useState<MenuProduct | null>(null);
  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [foodForm, setFoodForm] = useState({
    name: '',
    description: '',
    categoryId: 'indian-food',
    imageUrl: ROYAL_IMAGES.indianCurry,
    videoUrl: '',
    offerBadge: '',
    price: 299,
    discountPrice: '',
    isVeg: true,
    isAvailable: true,
    isFeatured: false,
    isPopular: false,
    prepTimeMinutes: 20,
  });

  // Category form state
  const [editingCat, setEditingCat] = useState<MenuCategory | null>(null);
  const [catForm, setCatForm] = useState({
    name: '',
    slug: '',
    description: '',
    imageUrl: ROYAL_IMAGES.indianCurry,
    sortOrder: 10,
    isActive: true,
  });

  // Coupon form state
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [couponForm, setCouponForm] = useState({
    code: '',
    title: '',
    description: '',
    discountPercent: 10,
    maxDiscount: '',
    minOrderAmount: 299,
    startsAt: '',
    expiresAt: '2027-12-31',
    isActive: true,
  });

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<RestaurantSettings>(settings);
  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const refreshCustomers = () => {
    if (!isAdmin) return;
    void getDocs(query(collection(db, 'users'), limit(150)))
      .then((snap) => {
        setCustomers(
          snap.docs.map((d) => ({
            uid: d.id,
            ...(d.data() as Omit<UserProfile, 'uid'>),
          })),
        );
      })
      .catch((err) => {
        console.warn('Admin customers fetch issue:', err);
      });
  };

  // Load bounded real-time admin collections ONLY when verified admin
  useEffect(() => {
    if (!authReady || !isAdmin) return;

    const qOrders = query(collection(db, 'orders'), limit(150));
    const unsubOrders = onSnapshot(
      qOrders,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerOrder, 'id'>) }))
          .sort((a, b) => (toDateObj(b.createdAt)?.getTime() ?? 0) - (toDateObj(a.createdAt)?.getTime() ?? 0));
        setAdminOrders(list);
      },
      (err) => console.warn('Admin orders listener issue:', err.message),
    );

    const unsubBanners = onSnapshot(
      query(collection(db, 'banners'), limit(50)),
      (snap) => {
        setAllBanners(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsBanner, 'id'>) }))
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
        );
      },
      () => undefined,
    );

    const unsubBlocks = onSnapshot(
      query(collection(db, 'contentBlocks'), limit(20)),
      (snap) => {
        setAllContentBlocks(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContentBlock, 'id'>) })),
        );
      },
      () => undefined,
    );

    const unsubTx = onSnapshot(
      query(collection(db, 'transactions'), limit(200)),
      (snap) => {
        setAllTransactions(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<TransactionRecord, 'id'>) }))
            .sort((a, b) => (toDateObj(b.createdAt)?.getTime() ?? 0) - (toDateObj(a.createdAt)?.getTime() ?? 0)),
        );
      },
      () => undefined,
    );

    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), limit(100)),
      (snap) => {
        setSentNotifications(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }))
            .sort((a, b) => (toDateObj(b.createdAt)?.getTime() ?? 0) - (toDateObj(a.createdAt)?.getTime() ?? 0)),
        );
      },
      () => undefined,
    );

    const unsubStaff = onSnapshot(
      query(collection(db, 'staffRoles'), limit(50)),
      (snap) => {
        setStaffMembers(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StaffMember, 'id'>) })),
        );
      },
      () => undefined,
    );

    const unsubRes = onSnapshot(
      query(collection(db, 'reservations'), limit(100)),
      (snap) => {
        setAdminReservations(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TableReservation, 'id'>) })),
        );
      },
      () => undefined,
    );

    const unsubAudit = onSnapshot(
      query(collection(db, 'auditLogs'), limit(12)),
      (snap) => {
        setRecentAuditLogs(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogEntry, 'id'>) }))
            .sort((a, b) => (toDateObj(b.createdAt)?.getTime() ?? 0) - (toDateObj(a.createdAt)?.getTime() ?? 0)),
        );
      },
      () => undefined,
    );

    refreshCustomers();

    return () => {
      unsubOrders();
      unsubBanners();
      unsubBlocks();
      unsubTx();
      unsubNotifs();
      unsubStaff();
      unsubRes();
      unsubAudit();
    };
  }, [authReady, isAdmin]);

  // Derived metrics & analytics
  const metrics = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekAgo = now.getTime() - 7 * 86400000;
    const monthAgo = now.getTime() - 30 * 86400000;

    let todayOrders = 0;
    let todaySales = 0;
    let weekSales = 0;
    let monthSales = 0;
    let totalRevenue = 0;
    let pendingOrders = 0;
    let deliveredOrders = 0;
    let cancelledOrders = 0;

    const statusCounts: Record<string, number> = {};
    const dailyMap: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const key = d.toLocaleDateString('en-IN', { weekday: 'short' });
      dailyMap[key] = 0;
    }

    for (const order of adminOrders) {
      statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
      if (order.status === 'Pending') pendingOrders += 1;
      if (order.status === 'Delivered') deliveredOrders += 1;
      if (order.status === 'Cancelled' || order.status === 'Rejected') cancelledOrders += 1;

      const isRevenue = order.status !== 'Cancelled' && order.status !== 'Rejected';
      if (isRevenue) {
        totalRevenue += Number(order.grandTotal) || 0;
      }

      const dt = toDateObj(order.createdAt);
      if (dt) {
        const ms = dt.getTime();
        if (ms >= startOfToday) {
          todayOrders += 1;
          if (isRevenue) todaySales += Number(order.grandTotal) || 0;
        }
        if (ms >= weekAgo && isRevenue) {
          weekSales += Number(order.grandTotal) || 0;
          const label = dt.toLocaleDateString('en-IN', { weekday: 'short' });
          if (label in dailyMap) dailyMap[label] += Number(order.grandTotal) || 0;
        }
        if (ms >= monthAgo && isRevenue) {
          monthSales += Number(order.grandTotal) || 0;
        }
      }
    }

    const dailyChart = Object.entries(dailyMap).map(([day, revenue]) => ({
      day,
      revenue: Math.round(revenue),
    }));

    const statusChart = Object.entries(statusCounts).map(([name, value]) => ({
      name,
      value,
    }));

    const dishMap: Record<string, { name: string; qty: number; revenue: number }> = {};
    for (const order of adminOrders) {
      if (order.status === 'Cancelled' || order.status === 'Rejected') continue;
      for (const item of order.items || []) {
        const key = item.productId || item.name;
        if (!dishMap[key]) {
          dishMap[key] = { name: item.name, qty: 0, revenue: 0 };
        }
        dishMap[key].qty += Number(item.quantity) || 0;
        dishMap[key].revenue += Number(item.lineTotal) || 0;
      }
    }

    const popularDishes = Object.values(dishMap)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return {
      totalOrders: adminOrders.length,
      todayOrders,
      todaySales: Math.round(todaySales),
      weekSales: Math.round(weekSales),
      monthSales: Math.round(monthSales),
      totalRevenue: Math.round(totalRevenue),
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      dailyChart,
      statusChart,
      popularDishes,
    };
  }, [adminOrders]);

  // Strict Access Gate
  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-sm text-[#66635C]">
        Verifying administrator credentials...
      </div>
    );
  }

  const handleOwnerLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    try {
      if (loginMode === 'forgot') {
        await sendPasswordReset(loginEmail.trim());
        setLoginMode('login');
      } else {
        await signInWithEmail(loginEmail.trim(), loginPassword);
        setLoginPassword('');
      }
    } catch {
      // toast already handled in context
    } finally {
      setLoginBusy(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPw.length < 6) {
      notify('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      notify('New passwords do not match.', 'error');
      return;
    }
    setPwBusy(true);
    try {
      await changeUserPassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwModalOpen(false);
    } finally {
      setPwBusy(false);
    }
  };

  if (!user) {
    return (
      <section className="min-h-[82vh] bg-[#080706] text-[#F5EFE4] flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-md border border-[#D6AD60]/35 bg-[#120F0C] p-7 sm:p-9 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 mx-auto border border-[#D6AD60]/50 bg-[#D6AD60]/10 flex items-center justify-center text-[#D6AD60]">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#D6AD60] font-semibold">
              BATOHI DHABA · Owner Portal
            </p>
            <h1 className="font-display text-2xl sm:text-3xl text-white">
              {loginMode === 'forgot' ? 'Reset Owner Password' : 'Owner & Staff Sign In'}
            </h1>
            <p className="text-xs text-[#A89F91] leading-relaxed">
              {loginMode === 'forgot'
                ? 'Enter your authorized email address to receive a password reset link.'
                : 'Only verified owner and authorized staff accounts can access the Website CMS and Admin Console.'}
            </p>
          </div>

          <form onSubmit={handleOwnerLogin} className="space-y-4">
            <label className="block space-y-1">
              <span className="text-[11px] uppercase tracking-wider text-[#A89F91]">Email Address</span>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={ADMIN_BOOTSTRAP_EMAIL}
                className="w-full h-11 px-3.5 bg-[#080706] border border-[#D6AD60]/30 text-sm text-white"
              />
            </label>

            {loginMode === 'login' && (
              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#A89F91]">Password</span>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-11 px-3.5 bg-[#080706] border border-[#D6AD60]/30 text-sm text-white"
                />
              </label>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full h-11 bg-[#D6AD60] hover:bg-[#E2BE78] text-[#080706] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
            >
              {loginBusy
                ? 'Please wait...'
                : loginMode === 'forgot'
                  ? 'Send Reset Link'
                  : 'Sign In to Admin Console'}
            </button>
          </form>

          {loginMode === 'login' && (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full h-11 border border-[#D6AD60]/40 hover:border-[#D6AD60] text-xs font-semibold text-[#F5EFE4] cursor-pointer"
            >
              Continue with Verified Google Account
            </button>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setLoginMode(loginMode === 'login' ? 'forgot' : 'login')}
              className="text-[#D6AD60] hover:underline cursor-pointer"
            >
              {loginMode === 'login' ? 'Forgot password?' : 'Back to sign in'}
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="text-[#A89F91] hover:text-white cursor-pointer"
            >
              Return to Store
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!hasAdminAccess) {
    return (
      <section className="max-w-xl mx-auto px-5 py-24 text-center space-y-5">
        <div className="w-12 h-12 mx-auto border border-[#A63232]/40 bg-[#FDF2F2] flex items-center justify-center text-[#A63232]">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#111111]">
          Admin Access Restricted
        </h1>
        <p className="text-sm text-[#66635C] leading-relaxed">
          {!user.emailVerified
            ? `Signed in as ${user.email}, but your email is not verified yet. Please verify your email address to unlock admin controls.`
            : `Signed in as ${user.email}, which does not have administrator privileges. Sign in with ${ADMIN_BOOTSTRAP_EMAIL} or an authorized staff account.`}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => void logout()}
            className="px-6 h-11 bg-[#111111] text-[#D6AD60] text-sm font-medium cursor-pointer"
          >
            Sign Out &amp; Switch Account
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="px-6 h-11 border border-[#E5E0D5] text-sm font-medium text-[#1A1A1A] cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </section>
    );
  }

  const openNewFood = () => {
    setEditingFood(null);
    setFoodForm({
      name: '',
      description: '',
      categoryId: categories[0]?.id || 'indian-food',
      imageUrl: ROYAL_IMAGES.indianCurry,
      videoUrl: '',
      offerBadge: '',
      price: 299,
      discountPrice: '',
      isVeg: true,
      isAvailable: true,
      isFeatured: false,
      isPopular: false,
      prepTimeMinutes: 20,
    });
    setFoodModalOpen(true);
  };

  const openEditFood = (p: MenuProduct) => {
    setEditingFood(p);
    setFoodForm({
      name: p.name,
      description: p.description,
      categoryId: p.categoryId,
      imageUrl: p.imageUrl,
      videoUrl: p.videoUrl || '',
      offerBadge: p.offerBadge || '',
      price: p.price,
      discountPrice: p.discountPrice ? String(p.discountPrice) : '',
      isVeg: p.isVeg,
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
      isPopular: Boolean(p.isPopular),
      prepTimeMinutes: p.prepTimeMinutes,
    });
    setFoodModalOpen(true);
  };

  const handleFoodVideoUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!isSuperAdmin) {
      notify('Direct video upload is reserved for the owner account. Paste an HTTPS MP4 URL instead.', 'info');
      return;
    }
    setUploadingFoodVideo(true);
    try {
      const result = await uploadOwnerMediaFile(file);
      if (result.type !== 'video') {
        notify('Please upload an MP4 or WebM video file.', 'error');
        return;
      }
      setFoodForm((prev) => ({ ...prev, videoUrl: result.url }));
      notify('Dish video uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Video upload failed.', 'error');
    } finally {
      setUploadingFoodVideo(false);
    }
  };

  const handleSaveFood = async (e: FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === foodForm.categoryId);
    const parsedDiscount = foodForm.discountPrice.trim() ? Number(foodForm.discountPrice) : null;
    if (parsedDiscount !== null && parsedDiscount >= Number(foodForm.price)) {
      notify('Discounted price must be lower than the regular price.', 'error');
      return;
    }
    await adminSaveProduct(
      {
        name: foodForm.name,
        description: foodForm.description,
        categoryId: foodForm.categoryId,
        categoryName: cat?.name || 'Menu',
        imageUrl: foodForm.imageUrl,
        videoUrl: foodForm.videoUrl.trim() || undefined,
        offerBadge: foodForm.offerBadge.trim() || undefined,
        price: Number(foodForm.price),
        discountPrice: parsedDiscount,
        isVeg: foodForm.isVeg,
        isAvailable: foodForm.isAvailable,
        isFeatured: foodForm.isFeatured,
        isPopular: foodForm.isPopular,
        prepTimeMinutes: Number(foodForm.prepTimeMinutes) || 20,
        isDemo: false,
      },
      editingFood?.id,
    );
    setFoodModalOpen(false);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    await adminSaveCategory(
      {
        name: catForm.name,
        slug: catForm.slug || catForm.name,
        description: catForm.description,
        imageUrl: catForm.imageUrl,
        sortOrder: Number(catForm.sortOrder) || 0,
        isActive: catForm.isActive,
      },
      editingCat?.id,
    );
    setEditingCat(null);
    setCatForm({
      name: '',
      slug: '',
      description: '',
      imageUrl: ROYAL_IMAGES.indianCurry,
      sortOrder: categories.length + 1,
      isActive: true,
    });
  };

  const handleSaveCoupon = async (e: FormEvent) => {
    e.preventDefault();
    await adminSaveCoupon(
      {
        code: couponForm.code,
        title: couponForm.title,
        description: couponForm.description,
        discountPercent: Number(couponForm.discountPercent),
        maxDiscount: couponForm.maxDiscount.trim() ? Number(couponForm.maxDiscount) : null,
        minOrderAmount: Number(couponForm.minOrderAmount) || 0,
        startsAt: couponForm.startsAt || undefined,
        expiresAt: couponForm.expiresAt,
        isActive: couponForm.isActive,
      },
      editingCoupon?.id,
    );
    setEditingCoupon(null);
    setCouponForm({
      code: '',
      title: '',
      description: '',
      discountPercent: 10,
      maxDiscount: '',
      minOrderAmount: 299,
      startsAt: '',
      expiresAt: '2027-12-31',
      isActive: true,
    });
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    await adminSaveSettings(settingsDraft);
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await adminSeedDemoCatalog();
    } finally {
      setSeeding(false);
    }
  };

  const exportOrdersCsv = () => {
    const header = [
      'Order Number',
      'Date',
      'Customer',
      'Phone',
      'Status',
      'Payment Method',
      'Payment Status',
      'Subtotal',
      'Discount',
      'Delivery',
      'Tax',
      'Grand Total',
    ];
    const rows = adminOrders.map((o) => [
      o.orderNumber,
      toDateLabel(o.createdAt),
      o.customerName,
      o.customerPhone,
      o.status,
      o.paymentMethod,
      o.paymentStatus,
      o.subtotal,
      o.discountAmount,
      o.deliveryCharge,
      o.taxAmount,
      o.grandTotal,
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `royal-table-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify('Orders CSV exported.', 'success');
  };

  const filteredFoods = products.filter(
    (p) =>
      p.name.toLowerCase().includes(foodSearch.toLowerCase()) ||
      p.categoryName.toLowerCase().includes(foodSearch.toLowerCase()),
  );

  const filteredOrders =
    orderStatusFilter === 'ALL'
      ? adminOrders
      : adminOrders.filter((o) => o.status === orderStatusFilter);

  const allNavItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'website-editor', label: 'Website Editor', icon: Globe },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'foods', label: 'Food Menu', icon: UtensilsCrossed },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'media', label: 'Gallery & Videos', icon: Film },
    { id: 'content', label: 'Banners & Text', icon: FileText },
    { id: 'customers', label: 'User Management', icon: Users },
    { id: 'payments', label: 'Payments & Txns', icon: Wallet },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'coupons', label: 'Offers & Coupons', icon: Tag },
    { id: 'reports', label: 'Reports & CSV', icon: BarChart3 },
    { id: 'privacy', label: 'Policies & Audit', icon: ShieldAlert },
    { id: 'roles', label: 'Roles & Staff', icon: ShieldCheck },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const navItems = allNavItems.filter((item) => hasPermission(item.id));

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1A1A1A] [color-scheme:light] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-60 bg-[#111111] text-[#FAF9F6] shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-[#2E2C27]">
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between lg:block">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D6AD60] font-semibold">
              BATOHI DHABA
            </p>
            <h1 className="font-display text-lg font-semibold text-white">Admin Console</h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="lg:mt-3 inline-flex items-center gap-1.5 text-xs text-white/65 hover:text-[#D6AD60] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>
        </div>

        <nav className="flex lg:flex-col overflow-x-auto no-scrollbar p-2 lg:p-3 gap-1 lg:flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D6AD60] text-[#111111]'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block p-3 border-t border-white/10 space-y-2 text-xs">
          <div className="px-2 py-1">
            <p className="text-[10px] uppercase tracking-wider text-[#D6AD60]">
              {isSuperAdmin ? 'Owner Account' : 'Staff Session'}
            </p>
            <p className="text-white/80 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => setPwModalOpen(true)}
            className="w-full flex items-center gap-2 px-3 py-2 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Change Password</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2 px-3 py-2 text-red-300 hover:bg-red-500/15 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Secure Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full space-y-8 overflow-x-hidden">
        {!isAdmin && activeStaffMember && (
          <div className="p-4 border border-[#D6AD60] bg-[#F7F1E3] text-xs text-[#6B5018]">
            Signed in with delegated staff role: <strong>{activeStaffMember.rolePreset}</strong> ({activeStaffMember.displayName}).
            Full Firestore write actions remain protected for verified Super Admin / admin accounts.
          </div>
        )}
        {isUsingDemoData && (
          <div className="p-4 border border-[#D6AD60] bg-[#F7F1E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-[#8F6B24] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#111111]">
                  Firestore Catalog Is Currently Empty
                </p>
                <p className="text-xs text-[#6B5018]">
                  Storefront is showing a preview menu. Seed the 9 categories, 16 dishes, 2 coupons, and default settings into Firestore with one click, then edit or replace them anytime.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeed()}
              className="px-4 h-10 bg-[#111111] hover:bg-[#232323] text-[#D6AD60] text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-60"
            >
              {seeding ? 'Seeding...' : 'Seed Sample Catalog'}
            </button>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="border-b border-[#E5E0D5] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl font-semibold text-[#111111]">Overview</h2>
                <p className="text-xs text-[#66635C]">Live summary from Firestore orders and catalog.</p>
              </div>
              <button
                type="button"
                onClick={openNewFood}
                className="px-4 h-10 bg-[#111111] text-[#D6AD60] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Food</span>
              </button>
            </div>

            {hasDraftChanges && (
              <div className="p-4 border border-amber-400 bg-amber-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
                <p>
                  <strong>Draft Mode Active:</strong> You have unpublished website edits waiting to go live.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('website-editor')}
                  className="px-4 h-9 bg-amber-600 text-white font-semibold cursor-pointer self-start sm:self-auto"
                >
                  Open Website Editor
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Orders', value: metrics.totalOrders },
                { label: "Today's Orders", value: metrics.todayOrders },
                { label: 'Monthly Revenue', value: `₹${metrics.monthSales}` },
                { label: 'Total Customers', value: customers.length },
                { label: 'Pending Orders', value: metrics.pendingOrders },
                { label: 'Completed Orders', value: metrics.deliveredOrders },
                { label: 'Cancelled Orders', value: metrics.cancelledOrders },
                { label: 'Reservations', value: adminReservations.length },
              ].map((kpi) => (
                <div key={kpi.label} className="border border-[#E5E0D5] bg-white p-5 space-y-1">
                  <p className="text-[11px] uppercase tracking-wider text-[#66635C]">{kpi.label}</p>
                  <p className="font-mono text-2xl font-semibold text-[#111111] tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Quick Launchers */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              {[
                { id: 'website-editor' as AdminTab, label: 'Website CMS', desc: 'Draft & Publish', icon: Globe },
                { id: 'media' as AdminTab, label: 'Gallery', desc: 'Photos & Videos', icon: Film },
                { id: 'customers' as AdminTab, label: 'User Mgmt', desc: 'Verify / Block', icon: Users },
                { id: 'payments' as AdminTab, label: 'Payments', desc: 'Refunds / Comm.', icon: Wallet },
                { id: 'notifications' as AdminTab, label: 'Notifications', desc: 'Offers & Alerts', icon: Bell },
                { id: 'reports' as AdminTab, label: 'Reports', desc: 'CSV & PDF Export', icon: BarChart3 },
                { id: 'roles' as AdminTab, label: 'Roles', desc: 'Staff Access', icon: ShieldCheck },
              ]
                .filter((q) => hasPermission(q.id))
                .map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setTab(q.id)}
                    className="text-left border border-[#E5E0D5] hover:border-[#D6AD60] bg-white p-4 space-y-1.5 transition-colors cursor-pointer"
                  >
                    <q.icon className="w-4 h-4 text-[#8F6B24]" />
                    <p className="text-xs font-semibold text-[#111111]">{q.label}</p>
                    <p className="text-[10px] text-[#66635C]">{q.desc}</p>
                  </button>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 border border-[#E5E0D5] bg-white p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#111111]">
                  7-Day Revenue Trend
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metrics.dailyChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D5" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#66635C' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#66635C' }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#D6AD60" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 border border-[#E5E0D5] bg-white p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#111111]">
                  Order Status Split
                </h3>
                {metrics.statusChart.length === 0 ? (
                  <p className="text-sm text-[#66635C] py-16 text-center">No orders yet.</p>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={metrics.statusChart}
                          dataKey="value"
                          nameKey="name"
                          outerRadius={80}
                          label
                        >
                          {metrics.statusChart.map((entry, idx) => (
                            <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 border border-[#E5E0D5] bg-white p-5 space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#111111] flex items-center gap-2">
                  <UtensilsCrossed className="w-4 h-4 text-[#8F6B24]" />
                  Popular Dishes
                </h3>
                {metrics.popularDishes.length === 0 ? (
                  <p className="text-xs text-[#66635C] py-6">Popular dishes appear here as orders arrive.</p>
                ) : (
                  <div className="divide-y divide-[#E5E0D5] text-xs">
                    {metrics.popularDishes.map((dish, idx) => (
                      <div key={dish.name} className="py-2.5 flex items-center justify-between gap-2">
                        <span className="font-medium text-[#111111]">
                          {idx + 1}. {dish.name}
                        </span>
                        <span className="font-mono text-[#66635C]">
                          {dish.qty} sold · ₹{Math.round(dish.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 border border-[#E5E0D5] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-[#111111] flex items-center gap-2">
                    <History className="w-4 h-4 text-[#8F6B24]" />
                    Recent Activities
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTab('privacy')}
                    className="text-xs text-[#8F6B24] hover:underline cursor-pointer"
                  >
                    Audit Logs
                  </button>
                </div>
                {recentAuditLogs.length === 0 ? (
                  <div className="text-xs text-[#66635C] py-6 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#8F6B24]" />
                    <span>Activity logs record publishes, deletions, and order updates automatically.</span>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E0D5] text-xs max-h-56 overflow-y-auto">
                    {recentAuditLogs.slice(0, 6).map((log) => (
                      <div key={log.id} className="py-2 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#8F6B24]">{log.action}</span>
                          <span className="text-[10px] text-[#66635C]">{toDateLabel(log.createdAt)}</span>
                        </div>
                        <p className="text-[#2C2A26] line-clamp-1">{log.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="border border-[#E5E0D5] bg-white overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E5E0D5] flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#111111]">Recent Orders</h3>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="text-xs font-medium text-[#8F6B24] hover:underline cursor-pointer"
                >
                  View all orders
                </button>
              </div>
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF9F6] text-[11px] uppercase tracking-wider text-[#66635C]">
                  <tr>
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D5]">
                  {adminOrders.slice(0, 6).map((o) => (
                    <tr key={o.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-5 py-3 font-mono text-xs font-semibold">{o.orderNumber}</td>
                      <td className="px-5 py-3">{o.customerName}</td>
                      <td className="px-5 py-3 text-xs">{o.status}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">₹{o.grandTotal}</td>
                    </tr>
                  ))}
                  {adminOrders.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-xs text-[#66635C]">
                        Orders placed by guests will appear here in real time.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* NO-CODE WEBSITE EDITOR TAB */}
        {tab === 'website-editor' && hasPermission('website-editor') && (
          <div className="bg-[#080706] text-[#F5EFE4] [color-scheme:dark] p-5 sm:p-7 border border-[#D6AD60]/30">
            <AdminWebsiteEditorPanel />
          </div>
        )}

        {/* GALLERY & VIDEOS TAB */}
        {tab === 'media' && hasPermission('media') && (
          <div className="bg-[#080706] text-[#F5EFE4] [color-scheme:dark] p-5 sm:p-7 border border-[#D6AD60]/30">
            <AdminMediaGalleryPanel />
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === 'orders' && (
          <div className="space-y-6">
            <div className="border-b border-[#E5E0D5] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl font-semibold text-[#111111]">
                  Order Management
                </h2>
                <p className="text-xs text-[#66635C]">
                  Accept, prepare, dispatch, and update payment status live.
                </p>
              </div>
              <button
                type="button"
                onClick={exportOrdersCsv}
                className="px-4 h-9 border border-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer self-start"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {['ALL', ...ALL_ORDER_STATUSES].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                    orderStatusFilter === st
                      ? 'bg-[#111111] text-[#D6AD60] border-[#111111]'
                      : 'bg-white text-[#66635C] border-[#E5E0D5] hover:border-[#111111]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredOrders.length === 0 ? (
                <div className="border border-[#E5E0D5] bg-white p-10 text-center text-sm text-[#66635C]">
                  No orders found for this filter.
                </div>
              ) : (
                filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="border border-[#E5E0D5] bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-sm font-semibold text-[#111111]">
                            {order.orderNumber}
                          </span>
                          <span className="text-xs px-2 py-0.5 bg-[#F7F1E3] text-[#8F6B24] border border-[#E3CFA0]">
                            {order.status}
                          </span>
                          <span className="text-xs text-[#66635C]">{order.paymentStatus}</span>
                        </div>
                        <p className="text-sm text-[#111111]">
                          {order.customerName} · {order.customerPhone}
                        </p>
                        <p className="text-xs text-[#66635C]">
                          {order.address}, {order.city} - {order.postalCode} · {toDateLabel(order.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-base font-semibold text-[#111111] tabular-nums mr-2">
                          ₹{order.grandTotal}
                        </span>
                        {order.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void adminUpdateOrderStatus(order, 'Accepted')}
                              className="px-3 h-8 bg-[#1F7A4C] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => void adminUpdateOrderStatus(order, 'Rejected')}
                              className="px-3 h-8 bg-[#A63232] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}
                        <select
                          aria-label={`Change status for ${order.orderNumber}`}
                          value={order.status}
                          onChange={(e) =>
                            void adminUpdateOrderStatus(order, e.target.value as OrderStatus)
                          }
                          className="h-8 px-2 border border-[#E5E0D5] bg-white text-xs"
                        >
                          {ALL_ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={`Change payment status for ${order.orderNumber}`}
                          value={order.paymentStatus}
                          onChange={(e) =>
                            void adminUpdateOrderStatus(
                              order,
                              order.status,
                              e.target.value as 'Unpaid' | 'Paid' | 'Refunded',
                            )
                          }
                          className="h-8 px-2 border border-[#E5E0D5] bg-white text-xs"
                        >
                          <option value="Unpaid">Unpaid</option>
                          <option value="Paid">Paid</option>
                          <option value="Refunded">Refunded</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="px-3 h-8 border border-[#E5E0D5] hover:border-[#111111] text-xs font-medium cursor-pointer"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* FOOD MENU TAB */}
        {tab === 'foods' && (
          <div className="space-y-6">
            <div className="border-b border-[#E5E0D5] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl font-semibold text-[#111111]">
                  Food Management
                </h2>
                <p className="text-xs text-[#66635C]">
                  Add, edit, price, discount, and toggle availability for unlimited dishes.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewFood}
                className="px-4 h-10 bg-[#111111] text-[#D6AD60] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Food</span>
              </button>
            </div>

            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-[#66635C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={foodSearch}
                onChange={(e) => setFoodSearch(e.target.value)}
                placeholder="Search dishes or categories..."
                className="w-full h-10 pl-10 pr-4 border border-[#E5E0D5] bg-white text-sm"
              />
            </div>

            <div className="border border-[#E5E0D5] bg-white overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF9F6] text-[11px] uppercase tracking-wider text-[#66635C]">
                  <tr>
                    <th className="px-4 py-3">Dish</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D5]">
                  {filteredFoods.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-12 h-9 object-cover border border-[#E5E0D5] shrink-0"
                          />
                          <div>
                            <p className="font-medium text-[#111111]">
                              {p.name}
                              {p.offerBadge && (
                                <span className="ml-2 px-1.5 py-0.5 text-[10px] uppercase bg-[#FDF2F2] text-[#A63232] border border-[#A63232]/25">
                                  {p.offerBadge}
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-[#66635C]">
                              {p.isVeg ? 'Veg' : 'Non-Veg'} · {p.prepTimeMinutes} min
                              {p.isFeatured ? ' · Featured' : ''}
                              {p.videoUrl ? ' · Video' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#66635C]">{p.categoryName}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        {p.discountPrice ? (
                          <span>
                            <strong className="text-[#111111]">₹{p.discountPrice}</strong>{' '}
                            <span className="line-through text-[#8E8A82]">₹{p.price}</span>
                          </span>
                        ) : (
                          <span>₹{p.price}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className={p.isAvailable ? 'text-[#1F7A4C]' : 'text-[#A63232]'}>
                          {p.isAvailable ? 'Available' : 'Sold Out'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditFood(p)}
                            className="p-1.5 text-[#66635C] hover:text-[#111111] cursor-pointer"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void adminDeleteProduct(p.id)}
                            className="p-1.5 text-[#66635C] hover:text-[#A63232] cursor-pointer"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {tab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveCategory}
              className="lg:col-span-4 border border-[#E5E0D5] bg-white p-6 space-y-4 self-start"
            >
              <h2 className="font-display text-xl font-semibold text-[#111111]">
                {editingCat ? 'Edit Category' : 'Add Category'}
              </h2>
              <input
                required
                placeholder="Category Name"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
              />
              <input
                placeholder="Slug (e.g., indian-food)"
                value={catForm.slug}
                onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
              />
              <textarea
                rows={2}
                placeholder="Short description"
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                className="w-full p-3 border border-[#E5E0D5] text-sm"
              />
              <input
                placeholder="Image URL"
                value={catForm.imageUrl}
                onChange={(e) => setCatForm({ ...catForm, imageUrl: e.target.value })}
                className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
              />
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  placeholder="Order"
                  value={catForm.sortOrder}
                  onChange={(e) => setCatForm({ ...catForm, sortOrder: Number(e.target.value) })}
                  className="w-24 h-10 px-3 border border-[#E5E0D5] text-sm"
                />
                <label className="inline-flex items-center gap-2 text-xs text-[#1A1A1A]">
                  <input
                    type="checkbox"
                    checked={catForm.isActive}
                    onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
                  />
                  Active
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 h-10 bg-[#111111] text-[#D6AD60] text-xs font-semibold cursor-pointer"
                >
                  {editingCat ? 'Update Category' : 'Save Category'}
                </button>
                {editingCat && (
                  <button
                    type="button"
                    onClick={() => setEditingCat(null)}
                    className="px-3 h-10 border border-[#E5E0D5] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="border border-[#E5E0D5] bg-white p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    {cat.imageUrl && (
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="w-12 h-10 object-cover border border-[#E5E0D5]"
                      />
                    )}
                    <div>
                      <p className="font-medium text-sm text-[#111111]">
                        {cat.name}{' '}
                        <span className="text-xs text-[#66635C]">(#{cat.sortOrder})</span>
                      </p>
                      <p className="text-xs text-[#66635C]">/{cat.slug}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(cat);
                        setCatForm({
                          name: cat.name,
                          slug: cat.slug,
                          description: cat.description || '',
                          imageUrl: cat.imageUrl || ROYAL_IMAGES.indianCurry,
                          sortOrder: cat.sortOrder,
                          isActive: cat.isActive,
                        });
                      }}
                      className="p-1.5 text-[#66635C] hover:text-[#111111] cursor-pointer"
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void adminDeleteCategory(cat.id)}
                      className="p-1.5 text-[#66635C] hover:text-[#A63232] cursor-pointer"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CONTENT MANAGEMENT TAB */}
        {tab === 'content' && hasPermission('content') && (
          <div className="bg-[#080706] text-[#F5EFE4] [color-scheme:dark] p-5 sm:p-7 border border-[#D6AD60]/30">
            <AdminContentPanel
              banners={allBanners}
              contentBlocks={allContentBlocks}
              canMutate={isAdmin}
              onSaveBanner={adminSaveBanner}
              onDeleteBanner={adminDeleteBanner}
              onSaveContentBlock={adminSaveContentBlock}
              onJumpToTab={(target) => setTab(target)}
            />
          </div>
        )}

        {/* USER MANAGEMENT TAB */}
        {tab === 'customers' && hasPermission('customers') && (
          <div className="bg-[#080706] text-[#F5EFE4] [color-scheme:dark] p-5 sm:p-7 border border-[#D6AD60]/30">
            <AdminUsersPanel
              customers={customers}
              orders={adminOrders}
              canMutate={isAdmin}
              onUpdateUser={adminUpdateUser}
              onRefresh={refreshCustomers}
            />
          </div>
        )}

        {/* PAYMENTS & TRANSACTIONS TAB */}
        {tab === 'payments' && hasPermission('payments') && (
          <div className="bg-[#080706] text-[#F5EFE4] [color-scheme:dark] p-5 sm:p-7 border border-[#D6AD60]/30">
            <AdminPaymentsPanel
              transactions={allTransactions}
              orders={adminOrders}
              settings={settings}
              canMutate={isAdmin}
              onSaveTransaction={adminSaveTransaction}
              onUpdateTransactionStatus={adminUpdateTransactionStatus}
              onDeleteTransaction={adminDeleteTransaction}
              onSaveSettings={adminSaveSettings}
            />
          </div>
        )}

        {/* NOTIFICATIONS TAB */}
        {tab === 'notifications' && hasPermission('notifications') && (
          <div className="bg-[#080706] text-[#F5EFE4] [color-scheme:dark] p-5 sm:p-7 border border-[#D6AD60]/30">
            <AdminNotificationsPanel
              sentNotifications={sentNotifications}
              customers={customers}
              canMutate={isAdmin}
              onSend={adminSendNotification}
              onDelete={adminDeleteNotification}
            />
          </div>
        )}

        {/* COUPONS TAB */}
        {tab === 'coupons' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveCoupon}
              className="lg:col-span-4 border border-[#E5E0D5] bg-white p-6 space-y-4 self-start"
            >
              <h2 className="font-display text-xl font-semibold text-[#111111]">
                {editingCoupon ? 'Edit Coupon' : 'Create Coupon'}
              </h2>
              <input
                required
                placeholder="CODE (e.g., ROYAL15)"
                value={couponForm.code}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                }
                className="w-full h-10 px-3 border border-[#E5E0D5] text-sm font-mono"
              />
              <input
                required
                placeholder="Offer Title"
                value={couponForm.title}
                onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })}
                className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
              />
              <textarea
                rows={2}
                placeholder="Description"
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                className="w-full p-3 border border-[#E5E0D5] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  min={1}
                  max={90}
                  placeholder="Discount %"
                  value={couponForm.discountPercent}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, discountPercent: Number(e.target.value) })
                  }
                  className="h-10 px-3 border border-[#E5E0D5] text-sm"
                />
                <input
                  type="number"
                  placeholder="Max Disc (₹)"
                  value={couponForm.maxDiscount}
                  onChange={(e) => setCouponForm({ ...couponForm, maxDiscount: e.target.value })}
                  className="h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[10px] uppercase text-[#66635C]">Min Order (₹)</span>
                  <input
                    type="number"
                    placeholder="Min Order"
                    value={couponForm.minOrderAmount}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, minOrderAmount: Number(e.target.value) })
                    }
                    className="w-full h-10 px-2.5 border border-[#E5E0D5] text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] uppercase text-[#66635C]">Start Date</span>
                  <input
                    type="date"
                    value={couponForm.startsAt}
                    onChange={(e) => setCouponForm({ ...couponForm, startsAt: e.target.value })}
                    className="w-full h-10 px-2 border border-[#E5E0D5] text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] uppercase text-[#66635C]">Expiry Date</span>
                  <input
                    type="date"
                    value={couponForm.expiresAt}
                    onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
                    className="w-full h-10 px-2 border border-[#E5E0D5] text-xs"
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#1A1A1A]">
                <input
                  type="checkbox"
                  checked={couponForm.isActive}
                  onChange={(e) => setCouponForm({ ...couponForm, isActive: e.target.checked })}
                />
                Active on Storefront
              </label>
              <button
                type="submit"
                className="w-full h-10 bg-[#111111] text-[#D6AD60] text-xs font-semibold cursor-pointer"
              >
                {editingCoupon ? 'Update Coupon' : 'Save Coupon'}
              </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="border border-[#E5E0D5] bg-white p-5 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-semibold text-[#111111]">
                        {c.code}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 border ${
                          c.isActive
                            ? 'bg-[#E9F7EF] text-[#1F7A4C] border-[#B7E4C7]'
                            : 'bg-[#F4F3F1] text-[#66635C] border-[#DDD8CE]'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <p className="text-sm text-[#1A1A1A]">{c.title}</p>
                    <p className="text-xs text-[#66635C]">
                      {c.discountPercent}% off · Min ₹{c.minOrderAmount}
                      {c.maxDiscount ? ` · Max ₹${c.maxDiscount}` : ''}
                      {c.startsAt ? ` · From ${c.startsAt}` : ''}
                      {c.expiresAt ? ` · Exp ${c.expiresAt}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCoupon(c);
                        setCouponForm({
                          code: c.code,
                          title: c.title,
                          description: c.description || '',
                          discountPercent: c.discountPercent,
                          maxDiscount: c.maxDiscount ? String(c.maxDiscount) : '',
                          minOrderAmount: c.minOrderAmount,
                          startsAt: c.startsAt || '',
                          expiresAt: c.expiresAt || '',
                          isActive: c.isActive,
                        });
                      }}
                      className="p-1.5 text-[#66635C] hover:text-[#111111] cursor-pointer"
                      aria-label={`Edit ${c.code}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void adminDeleteCoupon(c.id)}
                      className="p-1.5 text-[#66635C] hover:text-[#A63232] cursor-pointer"
                      aria-label={`Delete ${c.code}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {tab === 'reports' && hasPermission('reports') && (
          <div className="bg-[#080706] text-[#F5EFE4] [color-scheme:dark] p-5 sm:p-7 border border-[#D6AD60]/30">
            <AdminReportsPanel
              orders={adminOrders}
              customers={customers}
              products={products}
              transactions={allTransactions}
            />
          </div>
        )}

        {/* PRIVACY, DELETIONS, POLICIES & AUDIT LOGS TAB */}
        {tab === 'privacy' && hasPermission('privacy') && (
          <div className="bg-[#080706] text-[#F5EFE4] [color-scheme:dark] p-5 sm:p-7 border border-[#D6AD60]/30">
            <AdminPrivacyCompliancePanel />
          </div>
        )}

        {/* ROLES & PERMISSIONS TAB */}
        {tab === 'roles' && hasPermission('roles') && (
          <div className="bg-[#080706] text-[#F5EFE4] [color-scheme:dark] p-5 sm:p-7 border border-[#D6AD60]/30">
            <AdminRolesPanel
              staffMembers={staffMembers}
              isSuperAdmin={isSuperAdmin}
              onSaveStaff={adminSaveStaffMember}
              onDeleteStaff={adminDeleteStaffMember}
            />
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && !isSuperAdmin && (
          <div className="max-w-xl border border-[#D6AD60] bg-[#F7F1E3] p-6 space-y-2 text-sm text-[#6B5018]">
            <p className="font-semibold text-[#111111] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#8F6B24]" />
              Owner-Only Settings
            </p>
            <p className="text-xs leading-relaxed">
              Restaurant pricing, tax rates, WhatsApp number, and social links can only be modified by the verified owner account ({ADMIN_BOOTSTRAP_EMAIL}).
            </p>
          </div>
        )}
        {tab === 'settings' && isSuperAdmin && (
          <form onSubmit={handleSaveSettings} className="max-w-2xl border border-[#E5E0D5] bg-white p-6 sm:p-8 space-y-5">
            <div className="border-b border-[#E5E0D5] pb-4">
              <h2 className="font-display text-2xl font-semibold text-[#111111]">
                Restaurant Settings
              </h2>
              <p className="text-xs text-[#66635C]">
                Updates apply immediately across the storefront, cart totals, footer links, and WhatsApp concierge.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-wider text-[#66635C]">Brand Name</span>
                <input
                  value={settingsDraft.name}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, name: e.target.value })}
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-wider text-[#66635C]">Tagline</span>
                <input
                  value={settingsDraft.tagline}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-wider text-[#66635C]">Phone</span>
                <input
                  value={settingsDraft.phone}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })}
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-wider text-[#66635C]">
                  WhatsApp Number (digits only)
                </span>
                <input
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-wider text-[#66635C]">Email</span>
                <input
                  type="email"
                  value={settingsDraft.email || ''}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs uppercase tracking-wider text-[#66635C]">Opening Hours</span>
                <input
                  value={settingsDraft.openingHours}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, openingHours: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs uppercase tracking-wider text-[#66635C]">Full Address</span>
              <input
                value={settingsDraft.address}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })}
                className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
              />
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#66635C]">Delivery (₹)</span>
                <input
                  type="number"
                  value={settingsDraft.deliveryCharge}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, deliveryCharge: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#66635C]">Free Above (₹)</span>
                <input
                  type="number"
                  value={settingsDraft.freeDeliveryAbove}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      freeDeliveryAbove: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#66635C]">Min Order (₹)</span>
                <input
                  type="number"
                  value={settingsDraft.minOrderAmount}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, minOrderAmount: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#66635C]">Tax (%)</span>
                <input
                  type="number"
                  step="0.5"
                  value={settingsDraft.taxPercent}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, taxPercent: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#66635C]">Commission (%)</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step="0.5"
                  value={settingsDraft.commissionPercent ?? 5}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      commissionPercent: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs uppercase tracking-wider text-[#66635C]">About Us Story</span>
              <textarea
                rows={3}
                value={settingsDraft.aboutStory || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, aboutStory: e.target.value })}
                className="w-full p-3 border border-[#E5E0D5] text-sm"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E0D5]">
              <label className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#66635C]">Instagram URL</span>
                <input
                  type="url"
                  placeholder="https://instagram.com/..."
                  value={settingsDraft.socialInstagram || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, socialInstagram: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#66635C]">Facebook URL</span>
                <input
                  type="url"
                  placeholder="https://facebook.com/..."
                  value={settingsDraft.socialFacebook || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, socialFacebook: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#66635C]">YouTube URL</span>
                <input
                  type="url"
                  placeholder="https://youtube.com/..."
                  value={settingsDraft.socialYoutube || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, socialYoutube: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#66635C]">Google Maps URL</span>
                <input
                  type="url"
                  placeholder="https://maps.google.com/..."
                  value={settingsDraft.googleMapsUrl || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, googleMapsUrl: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
                />
              </label>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[#111111]">
              <input
                type="checkbox"
                checked={settingsDraft.isOpen}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, isOpen: e.target.checked })}
              />
              Restaurant Accepting Orders
            </label>

            <div>
              <button
                type="submit"
                className="px-6 h-11 bg-[#111111] hover:bg-[#232323] text-[#D6AD60] text-sm font-medium cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          </form>
        )}
      </main>

      {/* Food Add/Edit Modal */}
      {foodModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveFood}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white border border-[#E5E0D5] p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D5] pb-3">
              <h3 className="font-display text-xl font-semibold text-[#111111]">
                {editingFood ? 'Edit Dish' : 'Add New Dish'}
              </h3>
              <button
                type="button"
                onClick={() => setFoodModalOpen(false)}
                className="text-[#66635C] hover:text-[#111111] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              required
              placeholder="Dish Name"
              value={foodForm.name}
              onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
              className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
            />
            <textarea
              required
              rows={2}
              placeholder="Dish Description"
              value={foodForm.description}
              onChange={(e) => setFoodForm({ ...foodForm, description: e.target.value })}
              className="w-full p-3 border border-[#E5E0D5] text-sm"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={foodForm.categoryId}
                onChange={(e) => setFoodForm({ ...foodForm, categoryId: e.target.value })}
                className="h-10 px-3 border border-[#E5E0D5] bg-white text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                placeholder="Prep mins"
                value={foodForm.prepTimeMinutes}
                onChange={(e) =>
                  setFoodForm({ ...foodForm, prepTimeMinutes: Number(e.target.value) })
                }
                className="h-10 px-3 border border-[#E5E0D5] text-sm"
              />
              <input
                required
                type="number"
                min={1}
                placeholder="Regular Price (₹)"
                value={foodForm.price}
                onChange={(e) => setFoodForm({ ...foodForm, price: Number(e.target.value) })}
                className="h-10 px-3 border border-[#E5E0D5] text-sm"
              />
              <input
                type="number"
                min={1}
                placeholder="Discount Price (₹)"
                value={foodForm.discountPrice}
                onChange={(e) => setFoodForm({ ...foodForm, discountPrice: e.target.value })}
                className="h-10 px-3 border border-[#E5E0D5] text-sm"
              />
            </div>

            <div className="space-y-2">
              <input
                required
                placeholder="Image URL (or choose a studio preset below)"
                value={foodForm.imageUrl}
                onChange={(e) => setFoodForm({ ...foodForm, imageUrl: e.target.value })}
                className="w-full h-10 px-3 border border-[#E5E0D5] text-sm"
              />
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {PRESET_IMAGES.slice(0, 10).map((img) => (
                  <button
                    key={img.label}
                    type="button"
                    onClick={() => setFoodForm({ ...foodForm, imageUrl: img.url })}
                    className={`shrink-0 border-2 cursor-pointer ${
                      foodForm.imageUrl === img.url ? 'border-[#D6AD60]' : 'border-transparent'
                    }`}
                    title={img.label}
                  >
                    <img src={img.url} alt={img.label} className="w-14 h-10 object-cover" />
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#66635C]">
                Tip: Direct HTTPS URLs, bundled presets, or owner-uploaded images keep your menu crisp and fast.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Offer Badge (e.g., Bestseller, 20% Off)"
                value={foodForm.offerBadge}
                onChange={(e) => setFoodForm({ ...foodForm, offerBadge: e.target.value })}
                className="h-10 px-3 border border-[#E5E0D5] text-sm"
              />
              <div className="flex gap-2">
                <input
                  placeholder="Dish Video URL (optional MP4/WebM)"
                  value={foodForm.videoUrl}
                  onChange={(e) => setFoodForm({ ...foodForm, videoUrl: e.target.value })}
                  className="flex-1 min-w-0 h-10 px-3 border border-[#E5E0D5] text-sm"
                />
                <input
                  ref={foodVideoInputRef}
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    void handleFoodVideoUpload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingFoodVideo}
                  onClick={() => foodVideoInputRef.current?.click()}
                  className="px-3 h-10 border border-[#111111] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {uploadingFoodVideo ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Video</span>
                </button>
              </div>
            </div>
            {foodForm.videoUrl && (
              <video
                src={foodForm.videoUrl}
                controls
                muted
                playsInline
                className="w-full max-h-40 object-cover border border-[#E5E0D5]"
              />
            )}

            <div className="flex flex-wrap gap-4 text-xs text-[#1A1A1A]">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={foodForm.isVeg}
                  onChange={(e) => setFoodForm({ ...foodForm, isVeg: e.target.checked })}
                />
                Vegetarian
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={foodForm.isAvailable}
                  onChange={(e) => setFoodForm({ ...foodForm, isAvailable: e.target.checked })}
                />
                Available
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={foodForm.isFeatured}
                  onChange={(e) => setFoodForm({ ...foodForm, isFeatured: e.target.checked })}
                />
                Featured
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={foodForm.isPopular}
                  onChange={(e) => setFoodForm({ ...foodForm, isPopular: e.target.checked })}
                />
                Popular
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E0D5]">
              <button
                type="button"
                onClick={() => setFoodModalOpen(false)}
                className="px-4 h-10 border border-[#E5E0D5] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 h-10 bg-[#111111] text-[#D6AD60] text-xs font-semibold cursor-pointer"
              >
                {editingFood ? 'Update Dish' : 'Add Dish'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-[#E5E0D5] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E0D5] pb-3">
              <div>
                <p className="font-mono text-sm font-semibold text-[#111111]">
                  {selectedOrder.orderNumber}
                </p>
                <p className="text-xs text-[#66635C]">{toDateLabel(selectedOrder.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-[#66635C] hover:text-[#111111] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-1 text-[#1A1A1A]">
              <p>
                <strong>Customer:</strong> {selectedOrder.customerName} ({selectedOrder.customerPhone})
              </p>
              <p>
                <strong>Address:</strong> {selectedOrder.address}, {selectedOrder.city} -{' '}
                {selectedOrder.postalCode}
              </p>
              {selectedOrder.instructions && (
                <p>
                  <strong>Instructions:</strong> {selectedOrder.instructions}
                </p>
              )}
            </div>
            <div className="divide-y divide-[#E5E0D5] border-y border-[#E5E0D5]">
              {selectedOrder.items.map((item) => (
                <div key={item.productId} className="py-2.5 flex justify-between text-xs">
                  <span>
                    {item.quantity}× {item.name}
                  </span>
                  <span className="font-mono">₹{item.lineTotal}</span>
                </div>
              ))}
            </div>
            <div className="text-xs space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono">₹{selectedOrder.subtotal}</span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-[#1F7A4C]">
                  <span>Discount ({selectedOrder.couponCode})</span>
                  <span className="font-mono">-₹{selectedOrder.discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-mono">₹{selectedOrder.deliveryCharge}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax</span>
                <span className="font-mono">₹{selectedOrder.taxAmount}</span>
              </div>
              <div className="flex justify-between font-semibold text-sm pt-2 border-t border-[#E5E0D5]">
                <span>Grand Total</span>
                <span className="font-mono">₹{selectedOrder.grandTotal}</span>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Change Owner Password Modal */}
      {pwModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleChangePassword}
            className="w-full max-w-sm bg-white border border-[#E5E0D5] p-6 space-y-4 text-sm"
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D5] pb-3">
              <h3 className="font-display text-xl font-semibold text-[#111111]">Change Password</h3>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="text-[#66635C] hover:text-[#111111] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="password"
              required
              placeholder="Current password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              className="w-full h-10 px-3 border border-[#E5E0D5]"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New password (min 6 chars)"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full h-10 px-3 border border-[#E5E0D5]"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Confirm new password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full h-10 px-3 border border-[#E5E0D5]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="px-4 h-9 border border-[#E5E0D5] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pwBusy}
                className="px-4 h-9 bg-[#111111] text-[#D6AD60] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {pwBusy ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
