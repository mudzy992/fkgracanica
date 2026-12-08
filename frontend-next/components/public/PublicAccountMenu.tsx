'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LayoutDashboard, LogOut, User } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { hasPublicStaffAccess } from '@/lib/public-site';
import { usePublicLanguage } from './PublicLanguageProvider';
import { SHELL_I18N } from '@/lib/public-shell-i18n';

export function PublicAccountMenu({ onNavigate, mobile = false }: { onNavigate?: () => void; mobile?: boolean }) {
  const { user, isLoading, logout } = useAuth();
  const { language } = usePublicLanguage();
  const text = language === 'en'
    ? { login: 'Sign in', accountMenu: 'Account menu', account: 'My account', administration: 'Administration', logout: 'Sign out', logoutFailed: 'Sign out failed.' }
    : { login: 'Prijavi se', accountMenu: 'Meni korisničkog računa', account: 'Moj račun', administration: 'Administracija', logout: 'Odjava', logoutFailed: 'Odjava nije uspjela.' };
  const translations = SHELL_I18N[language];
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const isStaff = hasPublicStaffAccess(user?.permissions);
  const initials = user
    ? `${user.firstName?.trim().charAt(0) ?? ''}${user.lastName?.trim().charAt(0) ?? ''}`.trim().toLocaleUpperCase() || user.email.slice(0, 1).toLocaleUpperCase()
    : '';

  useEffect(() => {
    if (!open || mobile) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, mobile]);

  if (isLoading) return null;
  if (!user) {
    return (
      <Link href="/prijava" onClick={onNavigate} className={`inline-flex items-center justify-center gap-2 rounded-lg text-[15px] sm:text-[16px] lg:text-[16px] xl:text-[15px] font-bold leading-none tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 bg-primary text-white hover:bg-primary-light hover:text-background shrink-0 whitespace-nowrap ${mobile ? 'h-9 px-4 sm:h-10 sm:px-5 lg:h-11 lg:px-6 xl:h-10 xl:px-5 w-full' : 'h-8 px-3 text-[14px] font-semibold xl:h-7 xl:px-2.5 xl:text-[13px]'} `}>
        {translations['nav.login']}
      </Link>
    );
  }

  const menuClass = mobile
    ? 'mt-3 space-y-1'
    : 'absolute right-0 z-50 mt-2 min-w-48 rounded-xl border border-[var(--border-subtle)] bg-background p-1 shadow-xl';
  const menuItems = (
    <div className={menuClass} role="menu" aria-label={text.accountMenu}>
      <Link href="/clanstvo" role="menuitem" onClick={() => { setOpen(false); onNavigate?.(); }} className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm text-text hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
        <User aria-hidden className="h-4 w-4" /> {translations['nav.myAccount']}
      </Link>
      {isStaff ? (
        <Link href="/admin" role="menuitem" onClick={() => { setOpen(false); onNavigate?.(); }} className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm text-text hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          <LayoutDashboard aria-hidden className="h-4 w-4" /> {translations['footer.dashboard']}
        </Link>
      ) : null}
      <button type="button" role="menuitem" onClick={() => {
        setError('');
        void logout().then(() => { setOpen(false); onNavigate?.(); }).catch((reason: unknown) => {
          setError(reason instanceof Error ? reason.message : text.logoutFailed);
        });
      }} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-text hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
        <LogOut aria-hidden className="h-4 w-4" /> {translations['actions.logout']}
      </button>
      {error ? <p role="alert" className="px-3 py-2 text-xs text-danger">{error}</p> : null}
    </div>
  );

  if (mobile) {
    const displayName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.email;
    return (
      <div>
        <div className="flex min-h-11 items-center gap-3">
          <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary-light">{initials}</span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-text">{displayName}</span>
            <span className="block truncate text-xs text-text-muted">{user.email}</span>
          </span>
        </div>
        {menuItems}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="menu" aria-label={`${translations['nav.myAccount']}: ${initials}`} onClick={() => setOpen((value) => !value)} className="grid h-11 w-11 place-items-center rounded-full border border-[var(--border-subtle)] bg-surface text-xs font-semibold text-text hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
        {initials}
      </button>
      {open ? menuItems : null}
    </div>
  );
}
