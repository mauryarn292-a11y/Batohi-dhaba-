import { useState } from 'react';
import { Bell, ChevronRight, Menu, Shield, ShoppingCart, User, X } from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import type { AppRoute } from '../types/royal';
import { RoyalBrandMark } from './RoyalBrandMark';

const NAV_LINKS: Array<{ route: AppRoute; label: string }> = [
  { route: 'home', label: 'Home' },
  { route: 'menu', label: 'Menu' },
  { route: 'categories', label: 'Categories' },
  { route: 'offers', label: 'Offers' },
  { route: 'about', label: 'About' },
];

export function RoyalNavbar() {
  const {
    route,
    navigate,
    cartCount,
    user,
    hasAdminAccess,
    settings,
    contentBlocks,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useRoyalApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const announcement = contentBlocks.announcement_bar;

  const go = (target: AppRoute, param: string | null = null) => {
    setDrawerOpen(false);
    setNotifOpen(false);
    navigate(target, param);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#520814]/95 backdrop-blur-md">
        {/* Top Utility Promo Bar (live CMS announcement_bar) */}
        <div className="hidden sm:block border-b border-[#F5B700]/20 bg-[#36050D]">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 h-9 flex items-center justify-between gap-4 text-[11px]">
            {announcement?.isActive ? (
              <p className="text-[#FAF3E6]/90 truncate">
                <span className="text-[#F5B700] font-semibold">{announcement.title}</span>
                {announcement.body ? (
                  <span className="text-[#FAF3E6]/72"> — {announcement.body}</span>
                ) : null}
              </p>
            ) : (
              <p className="text-[#FAF3E6]/82 truncate">
                <span className="text-[#F5B700] font-semibold">{settings.name}</span> · 100% Pure Veg · Open 24 Hours · Sawaiya Hasan, NH-30
              </p>
            )}
            <div className="flex items-center gap-4 shrink-0 text-[#FAF3E6]/80">
              <button
                type="button"
                onClick={() => go('orders')}
                className="hidden md:inline hover:text-[#F5B700] transition-colors cursor-pointer"
              >
                Track Order
              </button>
              <button
                type="button"
                onClick={() => go('contact')}
                className="hidden md:inline hover:text-[#F5B700] transition-colors cursor-pointer"
              >
                Contact
              </button>
              <button
                type="button"
                onClick={() => go((announcement?.isActive && announcement.ctaRoute) || 'menu')}
                className="inline-flex items-center gap-1 px-3 py-1 bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] font-bold rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{(announcement?.isActive && announcement.ctaLabel) || 'Order Now'}</span>
                <ChevronRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Navigation Row */}
        <div className="border-b border-[#F5B700]/22">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-6">
            <button
              type="button"
              onClick={() => go('home')}
              className="cursor-pointer whitespace-nowrap shrink-0 text-left"
            >
              <RoyalBrandMark inverted />
            </button>

            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
              {NAV_LINKS.map((link) => {
                const active = route === link.route;
                return (
                  <button
                    key={link.route}
                    type="button"
                    onClick={() => go(link.route)}
                    className={`relative py-1 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active ? 'text-[#F5B700]' : 'text-[#FAF3E6]/88 hover:text-[#F5B700]'
                    }`}
                  >
                    {link.label}
                    {active && (
                      <span className="absolute left-0 right-0 -bottom-1 h-[2px] bg-[#F5B700]" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {hasAdminAccess && (
                <button
                  type="button"
                  onClick={() => go('admin')}
                  className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    route === 'admin'
                      ? 'border-[#F5B700] bg-[#F5B700] text-[#1D0F0E]'
                      : 'border-[#F5B700]/50 text-[#F5B700] hover:bg-[#8B0D22]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  Admin
                </button>
              )}

              {user && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((v) => !v)}
                    aria-label={`Notifications (${unreadNotificationCount} unread)`}
                    className="relative w-9 h-9 rounded-lg inline-flex items-center justify-center border border-[#F5B700]/35 hover:border-[#F5B700] text-[#F5B700] bg-[#36050D] cursor-pointer"
                  >
                    <Bell className="w-4 h-4" aria-hidden="true" />
                    {unreadNotificationCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#F5B700] text-[#1D0F0E] text-[10px] font-bold font-mono flex items-center justify-center">
                        {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-11 w-[calc(100vw-24px)] sm:w-80 max-w-sm rounded-2xl border border-[#F5B700]/35 bg-[#2C0B12] shadow-2xl z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-[#F5B700]/20 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#F5B700]">
                          Alerts &amp; Offers
                        </span>
                        {unreadNotificationCount > 0 && (
                          <button
                            type="button"
                            onClick={() => void markAllNotificationsRead()}
                            className="text-[11px] text-[#FAF3E6]/75 hover:text-[#F5B700] cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-[#FAF3E6]/10">
                        {notifications.length === 0 ? (
                          <p className="p-5 text-center text-xs text-[#FAF3E6]/65">No alerts yet.</p>
                        ) : (
                          notifications.slice(0, 8).map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                void markNotificationRead(n.id);
                                if (n.orderId) go('track-order', n.orderId);
                                else if (n.targetRoute) go(n.targetRoute as AppRoute);
                                else setNotifOpen(false);
                              }}
                              className={`w-full text-left px-4 py-3 hover:bg-[#3A0F18] transition-colors cursor-pointer ${
                                n.isRead ? 'opacity-65' : 'bg-[#F5B700]/8'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-semibold text-[#F5B700]">
                                  {n.category || 'Order'}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-[#FAF3E6] mt-0.5 line-clamp-1">
                                {n.title}
                              </p>
                              <p className="text-[11px] text-[#FAF3E6]/75 line-clamp-2 mt-0.5">
                                {n.message}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => go('profile')}
                        className="w-full py-2.5 text-xs font-semibold text-[#F5B700] border-t border-[#F5B700]/20 hover:bg-[#3A0F18] cursor-pointer"
                      >
                        View all in Account
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => go(user ? 'profile' : 'login')}
                aria-label={user ? 'Customer account' : 'Sign in'}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#FAF3E6]/90 hover:text-[#F5B700] transition-colors cursor-pointer whitespace-nowrap"
              >
                <User className="w-4 h-4 text-[#F5B700]" aria-hidden="true" />
                <span>{user ? 'Account' : 'Login'}</span>
              </button>

              <button
                type="button"
                onClick={() => go('cart')}
                aria-label={`Shopping cart (${cartCount} items)`}
                className="relative inline-flex items-center gap-2 h-10 px-3.5 rounded-lg bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Cart</span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-full bg-[#8B0D22] text-[#FAF3E6]">
                  {cartCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu drawer"
                className="lg:hidden w-10 h-10 rounded-lg inline-flex items-center justify-center border border-[#F5B700]/40 text-[#F5B700] hover:bg-[#8B0D22] cursor-pointer"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div className="absolute inset-0 bg-black/80" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 ml-auto w-72 max-w-[85vw] h-full bg-[#36050D] text-[#FAF3E6] border-l border-[#F5B700]/30 flex flex-col">
            <div className="h-16 px-5 border-b border-[#F5B700]/22 flex items-center justify-between">
              <RoyalBrandMark inverted compact />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu drawer"
                className="w-9 h-9 rounded-lg inline-flex items-center justify-center border border-[#F5B700]/40 text-[#F5B700] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-5 py-6 space-y-1">
              {[
                ...NAV_LINKS,
                { route: 'contact' as AppRoute, label: 'Contact & Maps' },
                { route: 'orders' as AppRoute, label: 'My Orders' },
                { route: 'wishlist' as AppRoute, label: 'Wishlist' },
                { route: 'faq' as AppRoute, label: 'FAQ' },
                {
                  route: user ? ('profile' as AppRoute) : ('login' as AppRoute),
                  label: user ? 'My Account' : 'Login / Register',
                },
                ...(hasAdminAccess ? [{ route: 'admin' as AppRoute, label: 'Admin Dashboard' }] : []),
              ].map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => go(item.route)}
                  className={`w-full text-left px-3 py-3 text-sm font-semibold border-b border-[#FAF3E6]/10 transition-colors cursor-pointer ${
                    route === item.route
                      ? 'text-[#F5B700]'
                      : 'text-[#FAF3E6]/88 hover:text-[#F5B700]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
