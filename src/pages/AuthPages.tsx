import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';
import { ROYAL_IMAGES } from '../data/royalSeed';
import { RoyalBrandMark } from '../components/RoyalBrandMark';

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message : String(err);

  if (code.includes('auth/operation-not-allowed') || msg.includes('operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Authentication. Please use Google Sign-In, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
  }
  if (code.includes('auth/invalid-credential') || code.includes('auth/wrong-password')) {
    return 'Invalid email address or password. Please try again.';
  }
  if (code.includes('auth/user-not-found')) {
    return 'No account found with this email address. Please create an account first.';
  }
  if (code.includes('auth/email-already-in-use')) {
    return 'An account already exists with this email. Please sign in instead.';
  }
  if (code.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (code.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in window was closed before completing.';
  }
  if (code.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (code.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  return 'Unable to complete request right now. Please try again.';
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.38l4.01-3.1z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.62l4.01 3.1C6.22 6.87 8.87 4.76 12 4.76z" />
    </svg>
  );
}

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-h-[calc(100vh-110px)] grid grid-cols-1 lg:grid-cols-12 bg-[#160508]">
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#2C0B12] border-r border-[#F5B700]/20 text-[#FAF3E6] flex-col justify-between p-12 overflow-hidden">
        <img
          src={ROYAL_IMAGES.realExteriorNight}
          alt="Batohi Dhaba highway entrance"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#160508] via-[#2C0B12]/75 to-[#160508]/45" />
        <div className="relative z-10">
          <RoyalBrandMark inverted />
        </div>
        <div className="relative z-10 space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B700]">
            Customer Account Portal
          </p>
          <h2 className="font-poster text-4xl font-extrabold uppercase leading-[0.98] text-[#FAF3E6]">
            Orders, Reservations &amp; Privacy Controls.
          </h2>
          <p className="text-xs text-[#FAF3E6]/78 leading-relaxed max-w-sm">
            Sign in to manage orders, track live status, save delivery addresses, control privacy preferences, and access your account rights.
          </p>
          <div className="pt-4 border-t border-[#F5B700]/20 flex items-center gap-2 text-xs text-[#F5B700]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Protected by Firebase Authentication</span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md rounded-2xl border border-[#F5B700]/28 bg-[#2C0B12]/90 p-7 sm:p-9 space-y-6 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.65)]">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#F5B700] font-bold">
              Batohi Dhaba
            </p>
            <h1 className="font-poster text-3xl font-extrabold uppercase tracking-wide text-[#FAF3E6]">
              {title}
            </h1>
            <p className="text-xs text-[#FAF3E6]/72 leading-relaxed">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}

export function LoginPage() {
  const { signInWithGoogle, signInWithEmail, sendPasswordReset, navigate, user, isAdmin } =
    useRoyalApp();
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  if (user) {
    return (
      <AuthShell title="Signed In" subtitle={`Signed in as ${user.email || user.displayName}.`}>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => navigate(isAdmin ? 'admin' : 'profile')}
            className="w-full h-12 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{isAdmin ? 'Open Admin Dashboard' : 'Go to My Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('menu')}
            className="w-full h-11 rounded-xl border border-[#FAF3E6]/30 text-[#FAF3E6] text-xs uppercase tracking-widest cursor-pointer"
          >
            Continue Exploring Menu
          </button>
        </div>
      </AuthShell>
    );
  }

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
      navigate('profile');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signInWithEmail(email, password);
      navigate('profile');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setResetSent(false);
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setResetSent(true);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'forgot') {
    return (
      <AuthShell
        title="Reset Password"
        subtitle="Enter your registered email address to receive a secure password reset link."
      >
        <div className="space-y-4">
          {resetSent && (
            <div className="p-3.5 rounded-xl border border-[#2AA362]/50 bg-[#103828]/50 text-xs text-[#9CEBC6] flex items-start gap-2.5 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                If an account exists for <strong>{email}</strong>, a password reset link has been sent. Please check your inbox and spam folder.
              </span>
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-xl border border-[#F87171]/50 bg-[#3B1018] text-xs text-[#FECACA] leading-relaxed">
              {error}
            </div>
          )}
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-[#F5B700] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Registered Email Address"
                className="w-full h-12 rounded-xl pl-10 pr-4 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] placeholder:text-[#FAF3E6]/45 focus:outline-none focus:border-[#F5B700]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full h-12 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Sending Link...' : 'Send Password Reset Link'}
            </button>
          </form>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setResetSent(false);
            }}
            className="w-full h-10 text-xs text-[#FAF3E6]/80 hover:text-[#F5B700] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Welcome Back"
      subtitle="Sign in with Google or your registered email to access your orders, reservations, and privacy settings."
    >
      <div className="space-y-5">
        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full h-12 rounded-xl border border-[#F5B700]/40 bg-[#160508] hover:bg-[#1E080D] text-[#FAF3E6] text-sm font-medium flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3 text-[11px] uppercase tracking-widest text-[#FAF3E6]/55">
          <span className="flex-1 h-px bg-[#FAF3E6]/15" />
          <span>Or email</span>
          <span className="flex-1 h-px bg-[#FAF3E6]/15" />
        </div>

        {error && (
          <div className="p-3.5 rounded-xl border border-[#F87171]/50 bg-[#3B1018] text-xs text-[#FECACA] leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-[#F5B700] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full h-12 rounded-xl pl-10 pr-4 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] placeholder:text-[#FAF3E6]/45 focus:outline-none focus:border-[#F5B700]"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-[#F5B700] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full h-12 rounded-xl pl-10 pr-11 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] placeholder:text-[#FAF3E6]/45 focus:outline-none focus:border-[#F5B700]"
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#FAF3E6]/60 hover:text-[#F5B700] cursor-pointer"
              aria-label="Toggle password"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setMode('forgot');
                setError('');
              }}
              className="text-xs text-[#F5B700] hover:underline cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-12 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <span>{busy ? 'Signing in...' : 'Sign In'}</span>
            {!busy && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <p className="text-[11px] text-[#FAF3E6]/65 text-center leading-relaxed">
          Logging out never deletes your account. You remain in full control of your data.
        </p>

        <p className="text-xs text-[#FAF3E6]/75 text-center">
          New to Batohi Dhaba?{' '}
          <button
            type="button"
            onClick={() => navigate('register')}
            className="text-[#F5B700] font-semibold underline underline-offset-4 cursor-pointer"
          >
            Create an account
          </button>
        </p>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { signInWithGoogle, registerWithEmail, navigate } = useRoyalApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false); // Unticked by default for DPDP compliance
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    if (!consent) {
      setError('Please tick the privacy & terms consent box before creating your account.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
      navigate('profile');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (!consent) {
      setError('Please accept the Privacy Policy & Terms consent checkbox to continue.');
      return;
    }
    setBusy(true);
    try {
      await registerWithEmail(name, email, password, phone, consent);
      navigate('profile');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create Account"
      subtitle="Join Batohi Dhaba for order tracking, saved contact details, table reservations, and full privacy controls."
    >
      <div className="space-y-5">
        {error && (
          <div className="p-3.5 rounded-xl border border-[#F87171]/50 bg-[#3B1018] text-xs text-[#FECACA] leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <User className="w-4 h-4 text-[#F5B700] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full h-12 rounded-xl pl-10 pr-4 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] placeholder:text-[#FAF3E6]/45 focus:outline-none focus:border-[#F5B700]"
            />
          </div>
          <div className="relative">
            <Phone className="w-4 h-4 text-[#F5B700] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile Number (optional)"
              className="w-full h-12 rounded-xl pl-10 pr-4 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] placeholder:text-[#FAF3E6]/45 focus:outline-none focus:border-[#F5B700]"
            />
          </div>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#F5B700] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full h-12 rounded-xl pl-10 pr-4 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] placeholder:text-[#FAF3E6]/45 focus:outline-none focus:border-[#F5B700]"
            />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#F5B700] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 characters)"
              className="w-full h-12 rounded-xl pl-10 pr-4 bg-[#160508] border border-[#FAF3E6]/22 text-sm text-[#FAF3E6] placeholder:text-[#FAF3E6]/45 focus:outline-none focus:border-[#F5B700]"
            />
          </div>

          {/* Unticked DPDP Notice & Consent Checkbox */}
          <label className="flex items-start gap-2.5 text-[11px] text-[#FAF3E6]/82 leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-[#F5B700] shrink-0"
            />
            <span>
              I agree to the{' '}
              <button
                type="button"
                onClick={() => navigate('terms')}
                className="text-[#F5B700] underline cursor-pointer"
              >
                Terms &amp; Conditions
              </button>{' '}
              and consent to Batohi Dhaba collecting my name, email, phone (optional), and order details solely to manage my account and fulfill requests, as described in the{' '}
              <button
                type="button"
                onClick={() => navigate('privacy')}
                className="text-[#F5B700] underline cursor-pointer"
              >
                Privacy Policy
              </button>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={busy || !consent}
            className="w-full h-12 rounded-xl bg-[#F5B700] hover:bg-[#FFC928] text-[#1D0F0E] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <span>{busy ? 'Creating Account...' : 'Create Account'}</span>
            {!busy && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="flex items-center gap-3 text-[11px] uppercase tracking-widest text-[#FAF3E6]/55">
          <span className="flex-1 h-px bg-[#FAF3E6]/15" />
          <span>Or</span>
          <span className="flex-1 h-px bg-[#FAF3E6]/15" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy || !consent}
          className="w-full h-11 rounded-xl border border-[#F5B700]/40 bg-[#160508] hover:bg-[#1E080D] text-[#FAF3E6] text-xs font-medium flex items-center justify-center gap-3 disabled:opacity-50 cursor-pointer"
        >
          <GoogleIcon />
          <span>Sign up with Google</span>
        </button>

        <p className="text-xs text-[#FAF3E6]/75 text-center">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => navigate('login')}
            className="text-[#F5B700] font-semibold underline underline-offset-4 cursor-pointer"
          >
            Sign in
          </button>
        </p>
      </div>
    </AuthShell>
  );
}
