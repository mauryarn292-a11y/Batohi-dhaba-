import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { PublicUser, UserRole } from '../types/platform';

interface BootstrapStatus {
  needsAdminSetup: boolean;
  envPasscodeSet: boolean;
  hasAdmin: boolean;
}

interface AuthContextValue {
  user: PublicUser | null;
  bootstrap: BootstrapStatus;
  loadingBootstrap: boolean;
  refreshBootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<PublicUser>;
  signup: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: Exclude<UserRole, 'super_admin'>;
  }) => Promise<PublicUser>;
  setupAdmin: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<PublicUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [bootstrap, setBootstrap] = useState<BootstrapStatus>({
    needsAdminSetup: false,
    envPasscodeSet: false,
    hasAdmin: false,
  });
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<BootstrapStatus>('/api/auth/bootstrap-status');
      setBootstrap(data);
    } catch {
      // Ignore transient failure
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: PublicUser }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
    );
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const signup = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
      role: Exclude<UserRole, 'super_admin'>;
    }) => {
      const res = await apiRequest<{ token: string; user: PublicUser }>(
        '/api/auth/signup',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      setAuthToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [],
  );

  const setupAdmin = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
    }) => {
      const res = await apiRequest<{ token: string; user: PublicUser }>(
        '/api/auth/setup-admin',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      setAuthToken(res.token);
      setUser(res.user);
      await refreshBootstrap();
      return res.user;
    },
    [refreshBootstrap],
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/auth/me');
      setUser(res.user);
    } catch {
      logout();
    }
  }, [logout, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        bootstrap,
        loadingBootstrap,
        refreshBootstrap,
        login,
        signup,
        setupAdmin,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
