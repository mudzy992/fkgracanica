'use client';

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getApiUrl } from './media';
import { usePublicLanguage } from '../components/public/PublicLanguageProvider';

export type User = {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  permissions: string[];
};

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchMe(): Promise<User | null> {
  try {
    // The BFF reads the httpOnly cookie and attaches the bearer token server-side.
    const res = await fetch(`${getApiUrl()}/auth/me`, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as User;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { language } = usePublicLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const bootstrap = useCallback(async () => {
    const u = await fetchMe();
    setUser(u);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      await res.json().catch(() => ({}));
      throw new Error(language === 'en' ? 'Sign-in failed. Check your details and try again.' : 'Prijava nije uspjela. Provjerite podatke i pokušajte ponovo.');
    }
    const data = (await res.json()) as { user: User };
    setUser(data.user);
    return data.user;
  }, [language]);

  const logout = useCallback(async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (!res.ok) {
      await res.json().catch(() => ({}));
      throw new Error(language === 'en' ? 'Sign-out failed. Please try again.' : 'Odjava nije uspjela. Pokušajte ponovo.');
    }
    setUser(null);
    window.location.href = '/prijava';
  }, [language]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, isAuthenticated: !!user, login, logout }),
    [user, isLoading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children as React.ReactElement}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
