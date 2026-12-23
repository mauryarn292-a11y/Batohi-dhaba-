import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';

const COOKIE_STORAGE_KEY = 'batohi_cookie_consent';

export type CookieConsentValue = 'accepted' | 'rejected';

export function CookieConsentBanner() {
  const { navigate } = useRoyalApp();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const check = () => {
      try {
        const stored = window.localStorage.getItem(COOKIE_STORAGE_KEY);
        setVisible(!stored);
      } catch {
        setVisible(false);
      }
    };
    check();
    window.addEventListener('batohi:cookie-reset', check);
    return () => window.removeEventListener('batohi:cookie-reset', check);
  }, []);

  const handleChoice = (choice: CookieConsentValue) => {
    try {
      window.localStorage.setItem(COOKIE_STORAGE_KEY, choice);
      window.dispatchEvent(new CustomEvent('batohi:cookie-choice', { detail: choice }));
    } catch {
      // ignore storage restrictions
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie Consent"
      className="fixed bottom-16 md:bottom-5 inset-x-3 md:inset-x-auto md:left-5 z-40 md:max-w-md rounded-2xl border border-[#F5B700]/40 bg-[#2C0B12]/98 backdrop-blur-md p-5 shadow-[0_24px_60px_-10px_rgba(0,0,0,0.8)] space-y-3"
    >
      <div className="flex items-start gap-3">
        <Cookie className="w-5 h-5 text-[#F5B700] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-xs leading-relaxed">
          <p className="font-bold text-[#FAF3E6]">Cookie &amp; Privacy Notice</p>
          <p className="text-[#FAF3E6]/78">
            Essential browser storage keeps your sign-in session and cart working. Non-essential analytics or tracking cookies remain <strong>blocked</strong> unless you choose Accept.{' '}
            <button
              type="button"
              onClick={() => navigate('cookie-policy')}
              className="text-[#F5B700] underline cursor-pointer"
            >
              Read Cookie Policy
            </button>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => handleChoice('rejected')}
          className="flex-1 h-10 rounded-xl border border-[#FAF3E6]/35 hover:border-[#F5B700] text-xs font-bold text-[#FAF3E6] cursor-pointer"
        >
          Reject Non-Essential
        </button>
        <button
          type="button"
          onClick={() => handleChoice('accepted')}
          className="flex-1 h-10 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-xs font-bold text-[#1D0F0E] cursor-pointer"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
