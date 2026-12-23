import { CalendarDays, Home, ShoppingBag, UtensilsCrossed } from 'lucide-react';

interface MobileBottomNavProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenReserve: () => void;
}

export function MobileBottomNav({
  cartCount,
  onOpenCart,
  onOpenReserve,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-line grid grid-cols-4 items-center shadow-[0_-6px_24px_rgba(31,24,21,0.06)]"
    >
      <a
        href="#top"
        className="flex flex-col items-center justify-center gap-0.5 h-full text-[#C83E28] active:scale-95 transition-transform"
      >
        <Home className="w-5 h-5" aria-hidden="true" />
        <span className="text-[11px] font-semibold">Home</span>
      </a>

      <a
        href="#menu"
        className="flex flex-col items-center justify-center gap-0.5 h-full text-muted hover:text-[#C83E28] active:scale-95 transition-transform"
      >
        <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
        <span className="text-[11px] font-medium">Menu</span>
      </a>

      <button
        type="button"
        onClick={onOpenReserve}
        className="flex flex-col items-center justify-center gap-0.5 h-full text-muted hover:text-[#C83E28] active:scale-95 transition-transform cursor-pointer"
      >
        <CalendarDays className="w-5 h-5" aria-hidden="true" />
        <span className="text-[11px] font-medium">Reserve</span>
      </button>

      <button
        type="button"
        onClick={onOpenCart}
        aria-label={`Open cart (${cartCount} items)`}
        className="relative flex flex-col items-center justify-center gap-0.5 h-full text-muted hover:text-[#C83E28] active:scale-95 transition-transform cursor-pointer"
      >
        <span className="relative">
          <ShoppingBag className="w-5 h-5" aria-hidden="true" />
          {cartCount > 0 && (
            <span className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C83E28] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          )}
        </span>
        <span className="text-[11px] font-medium">Cart</span>
      </button>
    </nav>
  );
}
