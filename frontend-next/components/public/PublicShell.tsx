'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { mediaUrl } from '@/lib/media';
import { AuthProvider } from '@/lib/auth';
import { buildPublicNav, isPublicModuleEnabled, shouldUsePublicShell, type CmsMenuItem, type PublicNavItem } from '@/lib/public-site';
import { PublicAccountMenu } from './PublicAccountMenu';
import { PwaInstallBanner } from './PwaInstallBanner';
import { ThemeToggle } from './ThemeToggle';
import { applyTheme, readStoredTheme, PUBLIC_THEME_ENABLED } from '@/lib/theme';
import { usePublicLanguage } from './PublicLanguageProvider';
import { localizeCmsValue } from '@/lib/cms-localization';

type PublicSettings = Record<string, string>;
type CmsMenu = { items?: CmsMenuItem[] };
type CmsSitePage = { sections?: Array<{ widgetType: string; config?: Record<string, unknown> }> };

const FOOTER_LINKS = [
  { href: '/o-klubu', label: 'O klubu' },
  { href: '/muzej', label: 'Muzej' },
  { href: '/clanstvo', label: 'Članstvo' },
  { href: '/ulaznice', label: 'Ulaznice' },
  { href: '/kontakt', label: 'Kontakt' },
];

async function getPublicJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`/api/backend/${path}`, { cache: 'no-store', credentials: 'same-origin' });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch {
    return null;
  }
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
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const { language, toggleLanguage } = usePublicLanguage();
  const shellText = language === 'en'
    ? { skip: 'Skip to content', search: 'Search', tickets: 'Tickets', openMenu: 'Open navigation', closeMenu: 'Close navigation', join: 'Become a member', clubTagline: 'Official club website', quickLinks: ['About the club', 'Museum', 'Membership', 'Tickets', 'Contact'], rights: 'All rights reserved.' }
    : { skip: 'Preskoči na sadržaj', search: 'Pretraga', tickets: 'Ulaznice', openMenu: 'Otvori navigaciju', closeMenu: 'Zatvori navigaciju', join: 'Postani član', clubTagline: 'Zvanična stranica kluba', quickLinks: ['O klubu', 'Muzej', 'Članstvo', 'Ulaznice', 'Kontakt'], rights: 'Sva prava zadržana.' };
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [moduleFlags, setModuleFlags] = useState<PublicSettings | null>(null);
  const [cmsMenu, setCmsMenu] = useState<CmsMenu | null>(null);
  const [sitePage, setSitePage] = useState<CmsSitePage | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      getPublicJson<PublicSettings>('settings/public'),
      getPublicJson<PublicSettings>('settings/module-flags'),
      getPublicJson<CmsMenu>('cms/menus/main'),
      getPublicJson<CmsSitePage>('cms/pages/site'),
    ]).then(([publicSettings, flags, menu, page]) => {
      if (!active) return;
      setSettings(publicSettings);
      setModuleFlags(flags);
      setCmsMenu(menu);
      setSitePage(page);
    });
    recordPublicVisit();
    return () => { active = false; };
  }, [pathname]);

  const navItems = useMemo(() => buildPublicNav(cmsMenu?.items, moduleFlags, language), [cmsMenu?.items, moduleFlags, language]);
  const crestUrl = settings?.['club.crestUrl'];
  const clubName = settings?.['club.name'] || 'FK Gračanica';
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
  }, [crestUrl]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-text">
      <a href="#sadrzaj" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        {shellText.skip}
      </a>
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-background/90 shadow-lg shadow-black/10 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label={`${clubName} — ${language === 'en' ? 'home' : 'početna'}`} className="flex shrink-0 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            {crestUrl ? (
              <Image src={mediaUrl(crestUrl, 'thumb') ?? ''} alt="" width={40} height={40} priority className="h-10 w-10 rounded-xl object-contain" />
            ) : (
              <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl border border-primary/30 bg-primary/15 font-display text-lg font-black text-primary-light">G</span>
            )}
            <span className="leading-tight">
              <span className="block font-display text-sm font-bold tracking-wide text-text sm:text-base">{clubName.toLocaleUpperCase('bs-BA')}</span>
              <span className="hidden text-[10px] uppercase tracking-[0.18em] text-text-muted sm:block">{tagline || shellText.clubTagline}</span>
            </span>
          </Link>

          <nav aria-label={language === 'en' ? 'Main navigation' : 'Glavna navigacija'} className="hidden items-center gap-1 xl:flex">
            {navItems.map((item: PublicNavItem) => {
              const active = !item.external && isCurrentPath(pathname, item.href);
              const className = `rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${active ? 'bg-primary/15 text-primary-light' : 'text-text-muted hover:bg-surface-deep hover:text-text'}`;
              return item.external ? (
                <a key={`${item.href}:${item.label}`} href={item.href} target="_blank" rel="noreferrer" className={className}>{item.label}</a>
              ) : (
                <Link key={`${item.href}:${item.label}`} href={item.href} aria-current={active ? 'page' : undefined} className={className}>{item.label}</Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {isPublicModuleEnabled(moduleFlags, '/ulaznice') ? (
              <Link href="/ulaznice" className="hidden min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-[var(--shadow-premium)] transition hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:inline-flex">
                {shellText.tickets}
              </Link>
            ) : null}
            <button type="button" onClick={toggleLanguage} aria-label={language === 'bs' ? 'Change language to English' : 'Promijeni jezik na bosanski'} aria-pressed={language === 'en'} className="hidden h-11 min-w-11 items-center justify-center rounded-xl px-2 text-xs font-bold tracking-wide text-text-muted hover:bg-surface-deep hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:inline-flex">
              {language === 'bs' ? 'EN' : 'BS'}
            </button>
            {PUBLIC_THEME_ENABLED && <ThemeToggle compact className="hidden sm:inline-flex" />}
            <Link href="/pretraga" aria-label={shellText.search} className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-text-muted hover:bg-surface-deep hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              <Search aria-hidden className="h-5 w-5" />
            </Link>
            <div className="hidden lg:block"><PublicAccountMenu /></div>
            <button ref={menuButtonRef} type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-text hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary xl:hidden"
              aria-label={menuOpen ? shellText.closeMenu : shellText.openMenu} aria-expanded={menuOpen} aria-controls="public-mobile-navigation"
              onClick={() => setMenuOpen((open) => !open)}>
              {menuOpen ? <X aria-hidden className="h-5 w-5" /> : <Menu aria-hidden className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav id="public-mobile-navigation" aria-label={language === 'en' ? 'Mobile navigation' : 'Mobilna navigacija'} className="border-t border-[var(--border-subtle)] bg-surface px-4 py-3 xl:hidden">
            <div className="mx-auto grid max-w-7xl gap-1 sm:grid-cols-2">
              {navItems.map((item: PublicNavItem) => {
                const active = !item.external && isCurrentPath(pathname, item.href);
                const className = `min-h-11 rounded-lg px-3 py-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${active ? 'bg-primary/15 text-primary-light' : 'text-text-muted hover:bg-surface-deep hover:text-text'}`;
                return item.external ? (
                  <a key={`${item.href}:${item.label}`} href={item.href} target="_blank" rel="noreferrer" className={className} onClick={() => setMenuOpen(false)}>{item.label}</a>
                ) : (
                  <Link key={`${item.href}:${item.label}`} href={item.href} aria-current={active ? 'page' : undefined} className={className} onClick={() => setMenuOpen(false)}>{item.label}</Link>
                );
              })}
              {isPublicModuleEnabled(moduleFlags, '/clanstvo') ? <Link href="/clanstvo" className="min-h-11 rounded-lg px-3 py-3 text-sm font-semibold text-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" onClick={() => setMenuOpen(false)}>{shellText.join}</Link> : null}
              {isPublicModuleEnabled(moduleFlags, '/ulaznice') ? <Link href="/ulaznice" className="min-h-11 rounded-lg px-3 py-3 text-sm font-semibold text-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" onClick={() => setMenuOpen(false)}>{shellText.tickets}</Link> : null}
              <button type="button" onClick={toggleLanguage} aria-label={language === 'bs' ? 'Change language to English' : 'Promijeni jezik na bosanski'} aria-pressed={language === 'en'} className="min-h-11 rounded-lg px-3 py-3 text-left text-sm font-semibold text-text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:hidden">
                {language === 'bs' ? 'English' : 'Bosanski'}
              </button>
              {PUBLIC_THEME_ENABLED && <ThemeToggle className="sm:hidden" />}
            </div>
            <div className="mx-auto mt-3 max-w-7xl border-t border-[var(--border-subtle)] pt-3 lg:hidden">
              <PublicAccountMenu mobile onNavigate={() => setMenuOpen(false)} />
            </div>
          </nav>
        ) : null}
      </header>

      <div id="sadrzaj" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">{children}</div>

      <footer className="border-t border-[var(--border-subtle)] bg-surface-deep">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <Link href="/" className="font-display font-bold tracking-wide text-text">{clubName.toLocaleUpperCase('bs-BA')}</Link>
            <p className="mt-2 max-w-xl text-sm leading-6 text-text-muted">{footerAbout || (language === 'en' ? `The official digital platform of ${clubName} — news, first team, competitions and club life.` : `Zvanična digitalna platforma ${clubName} — vijesti, prvi tim, takmičenja i život kluba.`)}</p>
          </div>
          <nav aria-label={language === 'en' ? 'Quick links' : 'Brze poveznice'} className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-text-muted">
            {FOOTER_LINKS.filter((item) => isPublicModuleEnabled(moduleFlags, item.href)).map((item) => {
              const labelIndex = FOOTER_LINKS.findIndex((link) => link.href === item.href);
              return <Link key={item.href} href={item.href} className="rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary hover:text-text">{shellText.quickLinks[labelIndex] ?? item.label}</Link>;
            })}
          </nav>
          <p className="text-xs text-text-muted md:col-span-2">© {new Date().getFullYear()} {clubName}. {shellText.rights}</p>
        </div>
      </footer>
      <PwaInstallBanner />
    </div>
  );
}
