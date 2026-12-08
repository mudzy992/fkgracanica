'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { mediaUrl } from '@/lib/media';
import { AuthProvider, useAuth } from '@/lib/auth';
import { buildPublicNav, hasPublicStaffAccess, shouldUsePublicShell, type CmsMenuItem, type PublicNavItem } from '@/lib/public-site';
import { PublicAccountMenu } from './PublicAccountMenu';
import { PUBLIC_FONT_FACES } from './public-fonts';
import { PwaInstallBanner } from './PwaInstallBanner';
import { ThemeToggle } from './ThemeToggle';
import { applyTheme, readStoredTheme, PUBLIC_THEME_ENABLED } from '@/lib/theme';
import { usePublicLanguage } from './PublicLanguageProvider';
import { localizeCmsValue } from '@/lib/cms-localization';
import { SHELL_I18N } from '@/lib/public-shell-i18n';

type PublicSettings = Record<string, string>;
type CmsMenu = { items?: CmsMenuItem[] };
type CmsSitePage = { sections?: Array<{ widgetType: string; config?: Record<string, unknown> }> };

// Preserve existing English labels where the CMS menu supplies only Bosnian.
const existingEnglishFooterLabels: Record<string, string> = { '/o-klubu': 'About the club', '/muzej': 'Museum', '/clanstvo': 'Membership', '/ulaznice': 'Tickets', '/kontakt': 'Contact' };

async function getPublicJson<T>(path: string): Promise<T> {
  const response = await fetch(`/api/backend/${path}`, { cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Shell request ${path}: HTTP ${response.status}`);
  return await response.json() as T;
}

function recordPublicVisit() {
  try {
    if (window.sessionStorage.getItem('fk_visit_sent') === '1') return;
  } catch { /* Storage may be disabled; still attempt the anonymous request. */ }

  let visitorId: string;
  try {
    visitorId = window.localStorage.getItem('fk_visitor_id') || '';
    if (!visitorId) {
      const bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      visitorId = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
      window.localStorage.setItem('fk_visitor_id', visitorId);
    }
  } catch {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    visitorId = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  try {
    window.sessionStorage.setItem('fk_visit_sent', '1');
  } catch { /* The stable visitor id still deduplicates on the analytics backend. */ }
  void fetch('/api/backend/public-analytics/visit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ platform: 'web', visitorId }),
    keepalive: true,
  }).catch(() => undefined);
}

function isCurrentPath(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '/';
  useEffect(() => {
    const admin = pathname === '/admin' || pathname.startsWith('/admin/');
    applyTheme(admin || PUBLIC_THEME_ENABLED ? readStoredTheme() : 'dark');
  }, [pathname]);
  if (!shouldUsePublicShell(pathname)) return children;
  return <AuthProvider><PublicShellContent pathname={pathname}>{children}</PublicShellContent></AuthProvider>;
}

function PublicShellContent({ children, pathname }: { children: React.ReactNode; pathname: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [latestRelease, setLatestRelease] = useState<{version: string} | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { user } = useAuth();
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const { language, toggleLanguage } = usePublicLanguage();
  const shellTranslations = SHELL_I18N[language];
  const shellText = language === 'en'
    ? { skip: 'Skip to content', search: 'Search', tickets: 'Tickets', openMenu: 'Open menu', closeMenu: 'Close menu', join: 'Become a member', clubTagline: 'Official club website', quickLinks: ['About the club', 'Museum', 'Membership', 'Tickets', 'Contact'], rights: 'All rights reserved.' }
    : { skip: 'Preskoči na sadržaj', search: 'Pretraga', tickets: 'Ulaznice', openMenu: 'Otvori meni', closeMenu: 'Zatvori meni', join: 'Postani član', clubTagline: 'Zvanična stranica kluba', quickLinks: ['O klubu', 'Muzej', 'Članstvo', 'Ulaznice', 'Kontakt'], rights: 'Sva prava zadržana.' };
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [moduleFlags, setModuleFlags] = useState<PublicSettings | null>(null);
  const [cmsMenu, setCmsMenu] = useState<CmsMenu | null>(null);
  const [sitePage, setSitePage] = useState<CmsSitePage | null>(null);

  useEffect(() => {
    let active = true;
    // Independent requests mirror the Vite queries: a failing optional resource
    // must not erase a previous successful result or block the other resources.
    void getPublicJson<PublicSettings>('settings/public').then(data => { if (active) setSettings(data); }).catch(() => undefined);
    void getPublicJson<PublicSettings>('settings/module-flags').then(data => { if (active) setModuleFlags(data); }).catch(() => undefined);
    void getPublicJson<CmsMenu>('cms/menus/main').then(data => { if (active) setCmsMenu(data); }).catch(() => undefined);
    void getPublicJson<CmsSitePage>('cms/pages/site').then(data => { if (active) setSitePage(data); }).catch(() => undefined);
    void fetch('/api/public/latest-android', { cache: 'no-store', signal: AbortSignal.timeout(10000) })
      .then(response => { if (!response.ok) throw new Error(`Android release: HTTP ${response.status}`); return response.json() as Promise<{version: string} | null>; })
      .then(data => { if (active) setLatestRelease(data); }).catch(() => undefined);
    recordPublicVisit();
    return () => { active = false; };
  }, [pathname]);

  const navItems = useMemo(() => buildPublicNav(cmsMenu?.items, moduleFlags, language), [cmsMenu?.items, moduleFlags, language]);
  const crestUrl = settings?.['club.crestUrl'];
  const clubName = settings?.['club.name'] ?? 'FK Gračanica';
  const tagline = settings?.['club.tagline'];
  const footerConfig = localizeCmsValue(sitePage?.sections?.find((section) => section.widgetType === 'footer-about')?.config, language) as Record<string, unknown> | undefined;
  const footerAbout = typeof footerConfig?.text === 'string' ? footerConfig.text : undefined;

  useEffect(() => {
    if (!crestUrl) return;
    const href = mediaUrl(crestUrl, 'thumb');
    if (!href) return;
    let icon = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!icon) {
      icon = document.createElement('link');
      icon.rel = 'icon';
      document.head.appendChild(icon);
    }
    icon.href = href;
    icon.type = 'image/png';
  }, [crestUrl]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!menuOpen || !dialog) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-modal-initial-focus]')?.focus();
    return () => {
      document.body.style.overflow = previous;
      if (dialog.open) dialog.close();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);
  const onDialogKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Escape') { event.preventDefault(); closeMenu(); return; }
    if (event.key !== 'Tab') return;
    const dialog = event.currentTarget;
    const elements = Array.from(dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter(el => el.tabIndex >= 0 && el.getClientRects().length > 0 && !el.closest('[inert], [aria-hidden="true"]'));
    const first = elements[0], last = elements.at(-1);
    if (!first || !last) { event.preventDefault(); dialog.focus(); }
    else if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  };
  const logo = (light = false) => crestUrl ? (
    <Link href="/" className="font-display flex items-center gap-2.5">
      <Image src={mediaUrl(crestUrl, 'thumb') ?? ''} alt={clubName} width={40} height={40} className="h-9 w-9 object-contain transition-transform hover:scale-105 lg:h-10 lg:w-10" />
      <div className="hidden sm:block"><span className={`text-base font-bold tracking-wide lg:text-lg ${light ? 'text-white' : 'text-primary-light'}`}>{clubName}</span></div>
    </Link>
  ) : <Link href="/" className={`font-display text-lg font-bold lg:text-xl ${light ? 'text-white' : 'text-primary-light'}`}>{clubName}</Link>;
  const languageButton = <button type="button" onClick={toggleLanguage} aria-label={`${shellTranslations['actions.language']}: ${language === 'bs' ? 'EN' : 'BS'}`} className="rounded-lg px-2 py-1 text-xs font-semibold uppercase tracking-wide text-text-muted hover:bg-surface hover:text-text">{language === 'bs' ? 'EN' : 'BS'}</button>;
  const nav = (mobile = false) => navItems.map((item: PublicNavItem) => {
    const active = !item.external && isCurrentPath(pathname, item.href);
    const classes = mobile
      ? `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] w-full whitespace-normal text-left !text-base !normal-case !tracking-normal ${active ? 'nav-link-active text-primary-light' : 'text-text hover:bg-surface'}`
      : `whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-white/70 transition-all hover:bg-white/5 hover:text-white lg:px-3 lg:py-2 ${active ? 'border border-primary/40 bg-primary/20 text-white' : ''}`;
    return item.external ? <a key={`${item.href}:${item.label}`} href={item.href} target="_blank" rel="noreferrer" onClick={mobile ? closeMenu : undefined} className="rounded-lg px-3 py-2 text-sm font-medium text-text hover:bg-surface">{item.label}</a>
      : <Link key={`${item.href}:${item.label}`} href={item.href} aria-current={active ? 'page' : undefined} onClick={mobile ? closeMenu : undefined} className={classes}>{item.label}</Link>;
  });
  const iconButton = 'inline-flex items-center justify-center gap-2 rounded-lg text-[15px] sm:text-[16px] lg:text-[16px] xl:text-[15px] font-bold leading-none tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 hover:bg-surface text-text h-9 w-9 sm:h-10 sm:w-10 md:h-8 md:w-8 lg:h-11 lg:w-11 xl:h-10 xl:w-10';

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <style>{PUBLIC_FONT_FACES}</style>
      <a href="#sadrzaj" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">{shellText.skip}</a>
      <header className={`fixed top-0 z-40 w-full transition-all duration-500 ${scrolled ? 'border-b border-[var(--border-subtle)] bg-background/95 shadow-lg shadow-primary/5 backdrop-blur-xl' : 'border-b border-transparent bg-transparent'}`}>
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:h-16 lg:gap-4">
          {logo(true)}
          <nav aria-label={language === 'en' ? 'Main navigation' : 'Glavna navigacija'} className="hidden items-center gap-0.5 whitespace-nowrap xl:flex xl:gap-1">{nav()}</nav>
          <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
            <div className="hidden sm:block">{languageButton}</div>
            <div className="hidden shrink-0 lg:block"><PublicAccountMenu /></div>
            {PUBLIC_THEME_ENABLED && <ThemeToggle compact />}
            <Link href="/pretraga" aria-label={shellTranslations['nav.search']} className={iconButton}><Search aria-hidden className="h-5 w-5" /></Link>
            <button ref={menuButtonRef} type="button" className={`${iconButton} lg:hidden`} aria-label={shellTranslations['nav.openMenu']} aria-expanded={menuOpen} aria-controls="public-mobile-navigation" onClick={() => setMenuOpen(true)}><Menu aria-hidden className="h-5 w-5" /></button>
          </div>
        </div>
      </header>
      {menuOpen && <dialog ref={dialogRef} id="public-mobile-navigation" aria-modal="true" aria-labelledby="public-menu-title" className="fixed inset-0 m-0 h-[100dvh] w-screen max-h-none max-w-none overflow-hidden border-0 bg-transparent p-0 text-text backdrop:bg-black/40" onCancel={(event) => {event.preventDefault(); closeMenu();}} onKeyDown={onDialogKeyDown}>
        <button type="button" tabIndex={-1} className="absolute inset-0" aria-label={shellTranslations['actions.close']} onClick={closeMenu} />
        <div className="absolute right-0 top-0 flex h-full w-[min(100%,20rem)] flex-col overflow-hidden bg-background shadow-xl">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4"><div id="public-menu-title" className="font-semibold text-text">{shellTranslations['footer.menu']}</div><button type="button" data-modal-initial-focus className={iconButton} onClick={closeMenu} aria-label={shellTranslations['actions.close']}><X aria-hidden className="h-5 w-5" /></button></div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <div className="mb-6 flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">{logo(true)}{tagline && <p className="text-xs text-text-muted">{tagline}</p>}</div>
            <nav aria-label={language === 'en' ? 'Mobile navigation' : 'Mobilna navigacija'} className="flex flex-col gap-1">{nav(true)}<div className="mt-2">{languageButton}</div>{PUBLIC_THEME_ENABLED && <ThemeToggle />}</nav>
            <div className="mt-6 border-t border-[var(--border-subtle)] pt-4 lg:hidden"><PublicAccountMenu mobile onNavigate={closeMenu} /></div>
          </div>
        </div>
      </dialog>}
      <div id="sadrzaj" tabIndex={-1} className="min-w-0 flex-1 pt-16 focus:outline-none">{children}</div>
      <footer className="relative border-t border-white/10 bg-surface pt-16 pb-10">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary-light/40 to-transparent" />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 md:grid-cols-3">
            <div className="space-y-4">{logo()}{tagline && <p className="text-sm text-text-muted">{tagline}</p>}{footerAbout && <p className="text-xs leading-relaxed text-text-muted">{footerAbout}</p>}</div>
            <div><h3 className="font-display text-sm font-bold uppercase tracking-wider text-primary-light">{language === 'en' ? 'Quick links' : 'Brzi linkovi'}</h3><nav aria-label={language === 'en' ? 'Quick links' : 'Brze poveznice'}><ul className="mt-4 space-y-2 text-sm">{navItems.filter(item => !item.external).slice(0, 6).map(item => <li key={`${item.href}:${item.label}`}><Link href={item.href} className="text-text-muted transition hover:text-white">{language === 'en' ? (existingEnglishFooterLabels[item.href] ?? item.label) : item.label}</Link></li>)}</ul></nav></div>
            <div><h3 className="font-display text-sm font-bold uppercase tracking-wider text-primary-light">{language === 'en' ? 'Contact' : 'Kontakt'}</h3><ul className="mt-4 space-y-2 text-sm text-text-muted">{settings?.['contact.email'] && <li><a href={`mailto:${settings['contact.email']}`} className="hover:text-primary-light">{settings['contact.email']}</a></li>}{settings?.['contact.phone'] && <li>{settings['contact.phone']}</li>}{settings?.['contact.address'] && <li>{settings['contact.address']}</li>}</ul></div>
          </div>
          {latestRelease && <div className="mt-10 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"><p className="text-sm text-white">{language === 'en' ? `Android app v${latestRelease.version}` : `Android aplikacija v${latestRelease.version}`}</p><Link href="/aplikacija" className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-light">{language === 'en' ? 'Guide and download' : 'Uputstvo i preuzimanje'}</Link></div>}
          <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between"><p>© {new Date().getFullYear()} {clubName}</p>{user && hasPublicStaffAccess(user.permissions) && <Link href="/admin" className="hover:text-primary-light">{language === 'en' ? 'Dashboard' : 'Administracija'}</Link>}</div>
        </div>
      </footer>
      <PwaInstallBanner />
    </div>
  );
}
