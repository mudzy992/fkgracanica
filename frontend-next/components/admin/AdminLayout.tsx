'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { LayoutDashboard, Menu, LogOut, X } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { hasAnyPermission } from '../../lib/permissions';
import { isPremiumModulesEnabled } from '../../lib/feature-flags';
import { ADMIN_NAV_GROUPS, isAdminNavItemVisible } from './admin-nav';
import { getAdminRouteRule } from '../../lib/admin-route-permissions';
import { ThemeToggle } from '../public/ThemeToggle';
import { Button } from '../ui/button';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/admin';
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const premiumEnabled = isPremiumModulesEnabled();

  const visibleGroups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            isAdminNavItemVisible(item, { premiumEnabled }) &&
            !!user &&
            (item.perms.length === 0 || hasAnyPermission(user.permissions, item.perms)),
        ),
      })).filter((group) => group.items.length > 0),
    [premiumEnabled, user],
  );

  const accessiblePaths = useMemo(
    () => visibleGroups.flatMap((group) => group.items.map((item) => item.to)),
    [visibleGroups],
  );
  const currentRule = getAdminRouteRule(pathname);
  const routeDenied = !!(
    user &&
    currentRule &&
    currentRule.permissions.length &&
    !hasAnyPermission(user.permissions, currentRule.permissions)
  );

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(`/prijava?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (routeDenied) {
      router.replace(accessiblePaths.find((path) => path !== pathname) ?? '/admin/profil');
    }
  }, [accessiblePaths, isLoading, pathname, routeDenied, router, user]);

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

  if (isLoading || !user || routeDenied) {
    return (
      <main className="min-h-dvh bg-background p-6" aria-busy="true" aria-label="Provjera sesije">
        <div className="mx-auto max-w-7xl animate-pulse space-y-4">
          <div className="h-12 rounded-2xl bg-surface-deep" />
          <div className="h-64 rounded-2xl bg-surface-deep" />
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-background text-text">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-surface/80 px-4 backdrop-blur lg:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Zatvori meni' : 'Otvori meni'}
            aria-expanded={open}
            aria-controls="admin-navigation"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          <Link href="/admin" className="flex items-center gap-2 font-display font-bold text-primary-light">
            <LayoutDashboard className="h-5 w-5" />
            FK Admin
          </Link>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          {logoutError ? <span role="alert" className="text-xs text-danger">{logoutError}</span> : null}
          <ThemeToggle compact />
          <span className="hidden text-xs text-text-muted sm:inline">
            {`${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.email}
          </span>
          <Button variant="ghost" size="sm" onClick={() => void handleLogout()} disabled={logoutPending}>
            <LogOut className="h-4 w-4" />
            {logoutPending ? 'Odjava…' : 'Odjava'}
          </Button>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside
          id="admin-navigation"
          className={`${open ? 'flex' : 'hidden'} w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-surface/60 p-4 backdrop-blur lg:flex`}
        >
          <nav aria-label="Administratorska navigacija" className="space-y-6">
            {visibleGroups.map((group) => (
              <div key={group.label}>
                <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                  {group.label}
                </p>
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const active = pathname === item.to;
                    return (
                      <li key={item.to}>
                        <Link
                          href={item.to}
                          aria-current={active ? 'page' : undefined}
                          className={`flex rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                            active
                              ? 'bg-primary text-white shadow-[var(--shadow-premium)]'
                              : 'text-text-muted hover:bg-surface-deep hover:text-text'
                          }`}
                          onClick={() => setOpen(false)}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="mt-auto pt-6">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-surface-deep p-4">
              <p className="text-xs font-semibold">FK Gračanica</p>
              <p className="mt-1 text-xs text-text-muted">Administracijski panel kluba</p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
