'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, LayoutDashboard, LogOut, Menu, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { isAdminCommandPaletteEnabled, isPremiumModulesEnabled } from '../../lib/feature-flags';
import { getAdminRouteRule } from '../../lib/admin-route-permissions';
import {
  evaluateAdminAccess,
  filterNavGroupsForPermissions,
  isExclusiveGateScanner,
} from '../../lib/rbac';
import { ADMIN_NAV_GROUPS, NEXT_ADMIN_ROUTES } from './admin-nav';
import { NotificationBell } from './NotificationBell';
import { ThemeToggle } from '../public/ThemeToggle';
import { Button } from '../ui/button';

const LazyAdminCommandPalette = dynamic(
  () => import('./AdminCommandPalette').then((mod) => mod.AdminCommandPalette),
  { ssr: false },
);

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/admin';
  const router = useRouter();
  const { user, authError, isLoading, logout, refreshUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const premiumEnabled = isPremiumModulesEnabled();

  const currentRule = useMemo(() => getAdminRouteRule(pathname), [pathname]);

  const access = useMemo(
    () =>
      evaluateAdminAccess({
        user,
        authError,
        isLoading,
        pathname,
        rule: currentRule,
        premiumEnabled,
      }),
    [authError, currentRule, isLoading, pathname, premiumEnabled, user],
  );

  const visibleGroups = useMemo(
    () =>
      user
        ? filterNavGroupsForPermissions(ADMIN_NAV_GROUPS, user.permissions, {
            premiumEnabled,
            allowedRoutes: NEXT_ADMIN_ROUTES,
          })
        : [],
    [premiumEnabled, user],
  );

  useEffect(() => {
    if (access.status === 'unauthenticated' || access.status === 'member-denied') {
      router.replace(access.redirectTo);
      return;
    }
    if (access.status === 'forbidden' && access.redirectTo !== pathname) {
      router.replace(access.redirectTo);
    }
  }, [access, pathname, router]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  async function handleLogout() {
    setLogoutError(null);
    setLogoutPending(true);
    try {
      await logout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Odjava nije uspjela.');
    } finally {
      setLogoutPending(false);
    }
  }

  // FAIL-CLOSED state 1: Auth loading or redirecting unauthenticated session
  if (access.status === 'loading' || access.status === 'unauthenticated') {
    return (
      <main className="min-h-dvh bg-background p-6" aria-busy="true" aria-label="Provjera sesije">
        <div className="mx-auto max-w-7xl animate-pulse space-y-4">
          <div className="h-12 rounded-2xl bg-surface-deep" />
          <div className="h-64 rounded-2xl bg-surface-deep" />
        </div>
      </main>
    );
  }

  // FAIL-CLOSED state 2: Backend /auth/me failure or network error — NEVER render admin UI
  if (access.status === 'error') {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-6">
        <section
          role="alert"
          className="w-full max-w-md rounded-2xl border border-danger/30 bg-surface p-6 text-center shadow-xl"
        >
          <AlertTriangle className="mx-auto h-10 w-10 text-danger" aria-hidden="true" />
          <h1 className="mt-3 font-display text-xl font-bold text-text">
            Pristup privremeno blokiran
          </h1>
          <p className="mt-2 text-sm text-text-muted">{access.message}</p>
          <p className="mt-1 text-xs text-text-muted">
            Iz sigurnosnih razloga administratorski interfejs se ne prikazuje bez potvrđene sesije.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button type="button" onClick={() => void refreshUser()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Pokušaj ponovo
            </Button>
            <Button variant="ghost" type="button" onClick={() => router.replace('/prijava')}>
              Prijava
            </Button>
          </div>
        </section>
      </main>
    );
  }

  // FAIL-CLOSED state 3: Authenticated Član (0 staff permissions) — blocked from ALL /admin/*
  if (access.status === 'member-denied') {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-6">
        <section
          role="alert"
          className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 text-center shadow-xl"
        >
          <ShieldAlert className="mx-auto h-10 w-10 text-warning" aria-hidden="true" />
          <h1 className="mt-3 font-display text-xl font-bold text-text">
            Pristup admin panelu nije dozvoljen
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Vaš korisnički račun nema administratorske dozvole. Za pregled članstva i ulaznica
            koristite članski portal.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-light"
            >
              Povratak na početnu
            </Link>
            <Button
              variant="ghost"
              type="button"
              onClick={() => void handleLogout()}
              disabled={logoutPending}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Odjava
            </Button>
          </div>
        </section>
      </main>
    );
  }

  // FAIL-CLOSED state 4: Missing route permission, feature disabled, or unmapped /admin/* route
  if (access.status === 'forbidden') {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-6">
        <section
          role="alert"
          className="w-full max-w-md rounded-2xl border border-danger/30 bg-surface p-6 text-center shadow-xl"
        >
          <ShieldAlert className="mx-auto h-10 w-10 text-danger" aria-hidden="true" />
          <h1 className="mt-3 font-display text-xl font-bold text-text">
            Nemate dozvolu za ovu stranicu
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            {access.reason === 'unmapped'
              ? 'Tražena administratorska ruta nije prepoznata.'
              : access.reason === 'feature-disabled'
                ? 'Ovaj modul trenutno nije uključen.'
                : 'Vaša uloga nema potrebnu dozvolu za pristup ovom modulu.'}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link
              href={access.redirectTo}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-light"
            >
              Nazad na dozvoljeni ekran
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // Allowed state — guaranteed authenticated staff user with validated route permissions
  const staffUser = user!;
  const commandPaletteEnabled = isAdminCommandPaletteEnabled();
  const isRedarGateMode =
    isExclusiveGateScanner(staffUser.permissions) && pathname === '/admin/scan';

  return (
    <div className="min-h-dvh bg-background text-text">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-surface/85 px-3 backdrop-blur sm:px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {!isRedarGateMode ? (
            <button
              type="button"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] lg:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? 'Zatvori meni' : 'Otvori meni'}
              aria-expanded={open}
              aria-controls="admin-navigation"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          ) : null}
          <Link
            href={access.landingPath}
            className="flex items-center gap-2 truncate font-display font-bold text-primary-light"
          >
            <LayoutDashboard className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">FK Admin</span>
          </Link>
          <span className="hidden rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary-light sm:inline-flex">
            {access.profile}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {logoutError ? (
            <span role="alert" className="text-xs text-danger">
              {logoutError}
            </span>
          ) : null}
          {!isRedarGateMode ? (
            <>
              {commandPaletteEnabled ? (
                <LazyAdminCommandPalette
                  permissions={staffUser.permissions}
                  premiumEnabled={premiumEnabled}
                />
              ) : null}
              <NotificationBell />
            </>
          ) : null}
          <ThemeToggle compact />
          <span className="hidden max-w-40 truncate text-xs text-text-muted xl:inline">
            {`${staffUser.firstName ?? ''} ${staffUser.lastName ?? ''}`.trim() || staffUser.email}
          </span>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Odjava"
            onClick={() => void handleLogout()}
            disabled={logoutPending}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{logoutPending ? 'Odjava…' : 'Odjava'}</span>
          </Button>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {!isRedarGateMode ? (
          <aside
            id="admin-navigation"
            className={`${
              open ? 'fixed inset-y-14 left-0 z-40 flex shadow-2xl lg:static lg:shadow-none' : 'hidden'
            } w-64 shrink-0 flex-col overflow-y-auto border-r border-[var(--border-subtle)] bg-surface/95 p-4 backdrop-blur lg:flex lg:bg-surface/60`}
          >
            <nav aria-label="Administratorska navigacija" className="space-y-6">
              {visibleGroups.map((group) => (
                <div key={group.label}>
                  <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                    {group.label}
                  </p>
                  <ul className="space-y-1">
                    {group.items.map((item) => {
                      const active =
                        pathname === item.to ||
                        (item.to !== '/admin' &&
                          item.to !== '/' &&
                          pathname.startsWith(`${item.to}/`));
                      return (
                        <li key={item.to}>
                          {item.external ? (
                            <a
                              href={item.to}
                              onClick={() => setOpen(false)}
                              className="block rounded-xl px-3 py-2 text-sm text-text-muted transition hover:bg-surface-deep hover:text-text"
                            >
                              {item.label}
                            </a>
                          ) : (
                            <Link
                              href={item.to}
                              onClick={() => setOpen(false)}
                              aria-current={active ? 'page' : undefined}
                              className={`block rounded-xl px-3 py-2 text-sm transition ${
                                active
                                  ? 'bg-primary/15 font-semibold text-primary-light'
                                  : 'text-text-muted hover:bg-surface-deep hover:text-text'
                              }`}
                            >
                              {item.label}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </aside>
        ) : null}

        <main
          className={`min-w-0 flex-1 ${isRedarGateMode ? 'p-3 sm:p-4' : 'p-4 lg:p-6'}`}
          data-admin-role-profile={access.profile}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
