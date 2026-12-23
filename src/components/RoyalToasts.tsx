import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';

export function RoyalToasts() {
  const { toasts, dismissToast } = useRoyalApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 w-full max-w-sm px-4 sm:px-0 pointer-events-none"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? XCircle
              : Info;
        const accent =
          toast.type === 'success'
            ? 'border-[#D6AD60] bg-[#111111] text-[#FAF9F6]'
            : toast.type === 'error'
              ? 'border-[#A63232] bg-[#1C1212] text-[#FAF9F6]'
              : 'border-[#2E2C27] bg-[#1C1C1C] text-[#FAF9F6]';
        const iconColor =
          toast.type === 'success'
            ? 'text-[#D6AD60]'
            : toast.type === 'error'
              ? 'text-[#E06C6C]'
              : 'text-[#D6AD60]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 border shadow-xl text-sm ${accent}`}
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
            <p className="flex-1 leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-white/50 hover:text-white transition-colors cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
