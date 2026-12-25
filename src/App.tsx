import { useState, lazy, Suspense } from 'react';
import { RoyalErrorBoundary } from './components/RoyalErrorBoundary';
import { RoyalAppProvider, useRoyalApp } from './context/RoyalAppContext';
import { RoyalNavbar } from './components/RoyalNavbar';
import { RoyalFooter } from './components/RoyalFooter';
import { WhatsAppFab } from './components/WhatsAppFab';
import { RoyalToasts } from './components/RoyalToasts';
import { MobileBottomBar } from './components/MobileBottomBar';
import { DishChatbotDrawer } from './components/DishChatbotDrawer';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { HomePage } from './pages/HomePage';
import { CategoriesPage, MenuPage } from './pages/MenuPage';
import { FoodDetailPage } from './pages/FoodDetailPage';
import { CartPage, CheckoutPage } from './pages/CartAndCheckoutPages';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import {
  OrdersPage,
  OrderTrackingPage,
  ProfilePage,
  WishlistPage,
} from './pages/AccountPages';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  OffersPage,
} from './pages/InfoPages';
import { PolicyPage } from './pages/PolicyPage';
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
import { POLICY_SLUGS, type PolicySlug } from './data/policyDefaults';

function RoyalRouter() {
  const {
    route,
    routeParam,
    isAdmin,
    cmsPreviewMode,
    setCmsPreviewMode,
    draftSiteConfig,
    adminPublishSiteConfig,
    navigate,
  } = useRoyalApp();
  const [chatOpen, setChatOpen] = useState(false);
  const isAdminRoute = route === 'admin';

  const renderPage = () => {
    if (POLICY_SLUGS.includes(route as PolicySlug)) {
      return <PolicyPage slug={route as PolicySlug} />;
    }
    switch (route) {
      case 'home':
        return <HomePage />;
      case 'menu':
        return <MenuPage />;
      case 'categories':
        return <CategoriesPage />;
      case 'food-detail':
        return <FoodDetailPage productId={routeParam} />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'login':
        return <LoginPage />;
      case 'register':
        return <RegisterPage />;
      case 'profile':
        return <ProfilePage />;
      case 'orders':
        return <OrdersPage />;
      case 'track-order':
        return <OrderTrackingPage />;
      case 'wishlist':
        return <WishlistPage />;
      case 'offers':
        return <OffersPage />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'faq':
        return <FaqPage />;
      case 'admin':
        return (
          <Suspense fallback={<div className="p-10 text-center text-sm">Loading admin…</div>}>
            <AdminDashboardPage />
          </Suspense>
        );
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#160508] text-[#FAF3E6]">
      {!isAdminRoute && isAdmin && cmsPreviewMode && (
        <div className="sticky top-0 z-50 bg-[#F5B700] text-[#1D0F0E] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold shadow-md">
          <span>DRAFT PREVIEW MODE — Showing unpublished website changes (only visible to you)</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="px-3 h-7 rounded bg-[#1D0F0E] text-[#F5B700] cursor-pointer"
            >
              Back to Editor
            </button>
            <button
              type="button"
              onClick={() => void adminPublishSiteConfig(draftSiteConfig, 'Published from Preview')}
              className="px-3 h-7 rounded bg-[#15803D] text-white cursor-pointer"
            >
              Publish Live
            </button>
            <button
              type="button"
              onClick={() => setCmsPreviewMode(false)}
              className="px-3 h-7 rounded border border-[#1D0F0E]/40 text-[#1D0F0E] cursor-pointer"
            >
              Exit Preview
            </button>
          </div>
        </div>
      )}
      {!isAdminRoute && <RoyalNavbar />}
      <main className={`flex-1 ${!isAdminRoute ? 'pb-16 md:pb-0' : ''}`}>{renderPage()}</main>
      {!isAdminRoute && <RoyalFooter />}
      {!isAdminRoute && (
        <WhatsAppFab chatOpen={chatOpen} onOpenChat={() => setChatOpen(true)} />
      )}
      {!isAdminRoute && (
        <MobileBottomBar chatOpen={chatOpen} onOpenChat={() => setChatOpen(true)} />
      )}
      {!isAdminRoute && (
        <DishChatbotDrawer open={chatOpen} onClose={() => setChatOpen(false)} />
      )}
      {!isAdminRoute && <CookieConsentBanner />}
      <RoyalToasts />
    </div>
  );
}

export default function App() {
  return (
    <RoyalErrorBoundary>
      <RoyalAppProvider>
        <RoyalRouter />
      </RoyalAppProvider>
    </RoyalErrorBoundary>
  );
}
