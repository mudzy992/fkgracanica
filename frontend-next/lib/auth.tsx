'use client';

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AUTH_LOGOUT_STORAGE_KEY,
  AUTH_STATUS_EVENT,
  broadcastLogoutAcrossTabs,
} from './auth-sync';
import { shouldRevalidateSessionOnStatus } from './rbac';
import { usePublicLanguage } from '../components/public/PublicLanguageProvider';

export type User = {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  roles?: string[];
  permissions: string[];
};

type FetchMeResult =
  | { kind: 'ok'; user: User }
  | { kind: 'unauthenticated' }
  | { kind: 'error'; message: string };

type AuthContextValue = {
  user: User | null;
  authError: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const FOCUS_REVALIDATE_THROTTLE_MS = 15_000;

async function fetchMe(): Promise<FetchMeResult> {
  try {
    // The BFF validates cookies server-side and returns null for guests.
    const res = await fetch('/api/auth/me', { cache: 'no-store' });
    if (res.status === 401) {
      return { kind: 'unauthenticated' };
    }
    if (!res.ok) {
      return {
        kind: 'error',
        message: `Provjera sesije nije uspjela (HTTP ${res.status}).`,
      };
    }
    const payload = (await res.json()) as User | null;
    if (payload === null) return { kind: 'unauthenticated' };
    if (!payload || typeof payload.id !== 'string' || !Array.isArray(payload.permissions)) {
      return {
        kind: 'error',
        message: 'Neispravan odgovor servisa za autentifikaciju.',
      };
    }
    return { kind: 'ok', user: payload };
  } catch {
    return {
      kind: 'error',
      message: 'Nije moguće kontaktirati servis za provjeru sesije.',
    };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { language } = usePublicLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const lastValidatedAtRef = useRef(0);
  const inFlightRef = useRef<Promise<User | null> | null>(null);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    if (inFlightRef.current) return inFlightRef.current;

    const task = (async () => {
      const result = await fetchMe();
      lastValidatedAtRef.current = Date.now();
      if (result.kind === 'ok') {
        setUser(result.user);
        setAuthError(null);
        return result.user;
      }
      if (result.kind === 'unauthenticated') {
        setUser(null);
        setAuthError(null);
        return null;
      }
      // Fail-closed: clear user on verification error so protected routes never render stale state.
      setUser(null);
      setAuthError(result.message);
      return null;
    })();

    inFlightRef.current = task;
    try {
      return await task;
    } finally {
      inFlightRef.current = null;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // Mid-session RBAC/session sync:
  // 1) Revalidate /auth/me when tab regains focus/visibility (catches mid-session role/permission changes).
  // 2) React immediately to 401 (clear session) and 403 (revalidate live DB permissions via /auth/me).
  // 3) Sync logout across open browser tabs via localStorage event.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const maybeRevalidate = () => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastValidatedAtRef.current < FOCUS_REVALIDATE_THROTTLE_MS) return;
      void refreshUser();
    };

    const onAuthStatus = (event: Event) => {
      const status = (event as CustomEvent<{ status?: number }>).detail?.status;
      const action = shouldRevalidateSessionOnStatus(status);
      if (action === 'logout') {
        setUser(null);
        setAuthError(null);
      } else if (action === 'refresh-me') {
        void refreshUser();
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === AUTH_LOGOUT_STORAGE_KEY) {
        setUser(null);
        setAuthError(null);
      }
    };

    window.addEventListener('focus', maybeRevalidate);
    document.addEventListener('visibilitychange', maybeRevalidate);
    window.addEventListener(AUTH_STATUS_EVENT, onAuthStatus);
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('focus', maybeRevalidate);
      document.removeEventListener('visibilitychange', maybeRevalidate);
      window.removeEventListener(AUTH_STATUS_EVENT, onAuthStatus);
      window.removeEventListener('storage', onStorage);
    };
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        await res.json().catch(() => ({}));
        throw new Error(
          language === 'en'
            ? 'Sign-in failed. Check your details and try again.'
            : 'Prijava nije uspjela. Provjerite podatke i pokušajte ponovo.',
        );
      }
      const data = (await res.json()) as { user: User };
      lastValidatedAtRef.current = Date.now();
      setUser(data.user);
      setAuthError(null);
      return data.user;
    },
    [language],
  );

  const logout = useCallback(async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (!res.ok) {
      await res.json().catch(() => ({}));
      throw new Error(
        language === 'en'
          ? 'Sign-out failed. Please try again.'
          : 'Odjava nije uspjela. Pokušajte ponovo.',
      );
    }
    setUser(null);
    setAuthError(null);
    broadcastLogoutAcrossTabs();
    window.location.href = '/prijava';
  }, [language]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authError,
      isLoading,
      isAuthenticated: !!user,
      login,
      logout,
      refreshUser,
    }),
    [user, authError, isLoading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children as React.ReactElement}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
