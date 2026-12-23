import { Home, ShoppingCart, Sparkles, User, UtensilsCrossed } from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';

interface MobileBottomBarProps {
  chatOpen: boolean;
  onOpenChat: () => void;
}

export function MobileBottomBar({ chatOpen, onOpenChat }: MobileBottomBarProps) {
  const { route, navigate, cartCount, user } = useRoyalApp();
  if (route === 'admin') return null;

  const isMenuActive = route === 'menu' || route === 'categories' || route === 'food-detail';
  const isAccountActive =
    route === 'login' ||
    route === 'register' ||
    route === 'profile' ||
    route === 'orders' ||
    route === 'track-order' ||
    route === 'wishlist';

  const items: Array<{
    key: string;
    label: string;
    icon: typeof Home;
    active: boolean;
    badge?: number;
    onClick: () => void;
    highlight?: boolean;
  }> = [
    {
      key: 'home',
      label: 'Home',
      icon: Home,
      active: !chatOpen && route === 'home',
      onClick: () => navigate('home'),
    },
    {
      key: 'menu',
      label: 'Menu',
      icon: UtensilsCrossed,
      active: !chatOpen && isMenuActive,
      onClick: () => navigate('menu'),
    },
    {
      key: 'ai-chat',
      label: 'AI Chat',
      icon: Sparkles,
      active: chatOpen,
      highlight: true,
      onClick: onOpenChat,
    },
    {
      key: 'cart',
      label: 'Cart',
      icon: ShoppingCart,
      active: !chatOpen && (route === 'cart' || route === 'checkout'),
      badge: cartCount,
      onClick: () => navigate('cart'),
    },
    {
      key: 'account',
      label: user ? 'Me' : 'Login',
      icon: User,
      active: !chatOpen && isAccountActive,
      onClick: () => navigate(user ? 'profile' : 'login'),
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#520814]/96 backdrop-blur-lg border-t border-[#F5B700]/30 mobile-safe-bottom"
    >
      <div className="grid grid-cols-5 h-15">
        {items.map((item) => {
          const Icon = item.icon;
          const colorClass = item.active
            ? 'text-[#F5B700]'
            : 'text-[#FAF3E6]/78 active:text-[#F5B700]';

          if (item.highlight) {
            return (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
                aria-label="Open AI Dish Assistant"
                className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold tracking-wide cursor-pointer text-[#F5B700]"
              >
                <span
                  className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition-transform ${
                    item.active
                      ? 'bg-[#FAF3E6] text-[#8B0D22] scale-105'
                      : 'bg-[#F5B700] text-[#1D0F0E] shadow-[0_4px_14px_rgba(245,183,0,0.4)]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <span className="leading-none mt-0.5">{item.label}</span>
              </button>
            );
          }

          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium tracking-wide cursor-pointer ${colorClass}`}
            >
              {item.active && (
                <span className="absolute top-0 w-8 h-[2px] rounded-full bg-[#F5B700]" />
              )}
              <span className="relative">
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F5B700] text-[#1D0F0E] font-mono text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
