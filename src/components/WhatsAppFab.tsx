import { MessageCircle, Sparkles } from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';

interface WhatsAppFabProps {
  onOpenChat: () => void;
  chatOpen: boolean;
}

export function WhatsAppFab({ onOpenChat, chatOpen }: WhatsAppFabProps) {
  const { settings, route } = useRoyalApp();
  if (route === 'admin' || chatOpen) return null;

  const waHref = `https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
    `Hello ${settings.name}, I have an enquiry regarding menu dishes or an order.`,
  )}`;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 md:right-5 z-30 flex flex-col items-end gap-2.5">
      <button
        type="button"
        onClick={onOpenChat}
        aria-label="Ask AI Dish Assistant"
        className="hidden md:inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] border border-[#1D0F0E]/10 shadow-xl text-xs font-bold transition-transform hover:-translate-y-0.5 cursor-pointer"
      >
        <Sparkles className="w-4 h-4" aria-hidden="true" />
        <span>Ask AI About Dishes</span>
      </button>

      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact BATOHI DHABA on WhatsApp"
        className="inline-flex items-center gap-2 px-3.5 md:px-4 py-2.5 rounded-full bg-[#520814] hover:bg-[#8B0D22] text-[#F5B700] border border-[#F5B700]/45 shadow-xl text-xs font-bold transition-transform hover:-translate-y-0.5"
      >
        <MessageCircle className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
}
