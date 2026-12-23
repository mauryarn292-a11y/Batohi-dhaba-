import { useState } from 'react';
import { CalendarDays, Menu, ShoppingBag, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

const NAV_LINKS = [
  { href: '#top', label: 'Showcase' },
  { href: '#craft', label: 'The Craft' },
  { href: '#heat', label: 'Spice Level' },
  { href: '#menu', label: 'Menu' },
  { href: '#gallery', label: 'Gallery' },
  { href: '#visit', label: 'Visit' },
];

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenReserve: () => void;
}

export function Navbar({ cartCount, onOpenCart, onOpenReserve }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#050505]/92 backdrop-blur-md border-b border-line">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        <a
          href="#top"
          aria-label="Batohi Dhaba Home"
          className="whitespace-nowrap shrink-0"
        >
          <BrandMark />
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-xs font-medium tracking-[0.06em] uppercase text-muted"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-gold transition-colors whitespace-nowrap shrink-0 relative py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 after:bg-gold hover:after:w-full after:transition-all"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenReserve}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-ink border border-line-gold bg-surface hover:border-gold hover:text-gold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarDays className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
            Book Table
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open cart (${cartCount} items)`}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-[0.05em] text-gold-ink bg-gold hover:bg-gold-hover rounded-full transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cart</span>
            <span className="font-mono">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-line-gold bg-surface text-gold hover:bg-gold-soft transition-colors cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-line bg-surface">
          <nav
            aria-label="Mobile navigation"
            className="px-5 py-4 flex flex-col gap-1"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-3 text-sm font-medium uppercase tracking-[0.06em] text-ink hover:text-gold border-b border-line/70"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenReserve();
              }}
              className="mt-3 inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-bold uppercase tracking-[0.06em] text-gold-ink bg-gold hover:bg-gold-hover rounded-full transition-colors cursor-pointer"
            >
              <CalendarDays className="w-4 h-4" aria-hidden="true" />
              Book a Table
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
