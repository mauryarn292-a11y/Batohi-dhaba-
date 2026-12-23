import { FormEvent, useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/platform';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'login' | 'signup' | 'admin-setup';
  defaultRole?: Exclude<UserRole, 'super_admin'>;
  onSuccess?: (role: UserRole) => void;
}

export function AuthModal({
  isOpen,
  onClose,
  defaultTab = 'login',
  defaultRole = 'customer',
  onSuccess,
}: AuthModalProps) {
  const { bootstrap, login, signup, setupAdmin } = useAuth();
  const [tab, setTab] = useState<'login' | 'signup' | 'admin-setup'>(defaultTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Exclude<UserRole, 'super_admin'>>(defaultRole);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTab(defaultTab === 'admin-setup' && !bootstrap.needsAdminSetup ? 'login' : defaultTab);
      setRole(defaultRole);
      setError('');
    }
  }, [isOpen, defaultTab, defaultRole, bootstrap.needsAdminSetup]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let user;
      if (tab === 'login') {
        user = await login(email, password);
      } else if (tab === 'signup') {
        user = await signup({ name, email, phone, password, role });
      } else {
        user = await setupAdmin({ name, email, phone, password });
      }
      onSuccess?.(user.role);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in or create account"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-surface border border-line-gold rounded-2xl p-6 sm:p-7 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              {tab === 'login'
                ? 'Welcome Back'
                : tab === 'signup'
                  ? 'Create Account'
                  : 'First-Run Admin Setup'}
            </h2>
            <p className="text-xs text-muted mt-1">
              {tab === 'login'
                ? 'Sign in to order food, track deliveries, or manage your dashboard.'
                : tab === 'signup'
                  ? 'Join as a Customer, Restaurant Owner, or Delivery Partner.'
                  : 'Claim the initial Super Admin account for this platform.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="w-9 h-9 rounded-full border border-line-gold text-muted hover:text-gold flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex gap-1 p-1 bg-canvas border border-line rounded-full">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
              tab === 'login' ? 'bg-gold text-gold-ink' : 'text-muted hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
              tab === 'signup' ? 'bg-gold text-gold-ink' : 'text-muted hover:text-ink'
            }`}
          >
            Sign Up
          </button>
          {bootstrap.needsAdminSetup && (
            <button
              type="button"
              onClick={() => {
                setTab('admin-setup');
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                tab === 'admin-setup'
                  ? 'bg-gold text-gold-ink'
                  : 'text-gold/85 hover:text-gold'
              }`}
            >
              Setup Admin
            </button>
          )}
        </div>

        {tab === 'admin-setup' && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-gold-soft border border-gold/35 text-xs text-ink/90">
            <ShieldCheck className="w-4 h-4 text-gold shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              One-time setup: once claimed, this setup locks permanently. Only
              configure passwords you control.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab !== 'login' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="block text-xs font-medium text-ink">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Rohit Maurya"
                className="w-full h-11 px-4 rounded-xl border border-line-gold bg-canvas text-sm text-ink placeholder:text-muted/65 focus:border-gold focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-medium text-ink">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full h-11 px-4 rounded-xl border border-line-gold bg-canvas text-sm text-ink placeholder:text-muted/65 focus:border-gold focus:outline-none"
            />
          </div>

          {tab !== 'login' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-phone" className="block text-xs font-medium text-ink">
                Phone Number
              </label>
              <input
                id="auth-phone"
                type="tel"
                required={tab === 'signup'}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full h-11 px-4 rounded-xl border border-line-gold bg-canvas text-sm text-ink placeholder:text-muted/65 focus:border-gold focus:outline-none tabular-nums"
              />
            </div>
          )}

          {tab === 'signup' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-role" className="block text-xs font-medium text-ink">
                Account Type
              </label>
              <select
                id="auth-role"
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as Exclude<UserRole, 'super_admin'>)
                }
                className="w-full h-11 px-3.5 rounded-xl border border-line-gold bg-canvas text-sm text-ink focus:border-gold focus:outline-none"
              >
                <option value="customer">Customer (Order &amp; Reserve Tables)</option>
                <option value="restaurant_owner">Restaurant Owner (Register &amp; Manage Restaurant)</option>
                <option value="delivery_partner">Delivery Partner (Deliver Orders)</option>
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-medium text-ink">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={tab === 'admin-setup' ? 8 : 6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                tab === 'admin-setup'
                  ? 'Minimum 8 characters'
                  : 'Minimum 6 characters'
              }
              className="w-full h-11 px-4 rounded-xl border border-line-gold bg-canvas text-sm text-ink placeholder:text-muted/65 focus:border-gold focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 text-sm font-semibold text-gold-ink bg-gold hover:bg-gold-hover disabled:opacity-60 rounded-full transition-colors cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : tab === 'login'
                ? 'Sign In'
                : tab === 'signup'
                  ? 'Create Account'
                  : 'Claim Super Admin'}
          </button>
        </form>
      </div>
    </div>
  );
}
