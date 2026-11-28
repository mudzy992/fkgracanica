'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const LINKS = [
  { href: '/', label: 'Početna' },
  { href: '/vijesti', label: 'Vijesti' },
  { href: '/tim', label: 'Prvi tim' },
  { href: '/liga', label: 'Liga' },
  { href: '/o-klubu', label: 'Klub' },
  { href: '/galerija', label: 'Galerija' },
  { href: '/sponzori', label: 'Partneri' },
  { href: '/kontakt', label: 'Kontakt' },
];

function isCurrentPath(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '/';
  const [menuOpen, setMenuOpen] = useState(false);

  // Admin and sign-in have dedicated, uncluttered application shells.
  if (pathname.startsWith('/admin') || pathname === '/prijava' || pathname === '/platforma') return children;

  return (
    <div className="flex min-h-dvh flex-col bg-background text-text">
      <a href="#sadrzaj" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Preskoči na sadržaj
      </a>
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-background/90 shadow-lg shadow-black/10 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="FK Gračanica — početna" className="flex shrink-0 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl border border-primary/30 bg-primary/15 font-display text-lg font-black text-primary-light">G</span>
            <span className="leading-tight">
              <span className="block font-display text-sm font-bold tracking-wide text-text sm:text-base">FK GRAČANICA</span>
              <span className="hidden text-[10px] uppercase tracking-[0.18em] text-text-muted sm:block">Zvanična stranica kluba</span>
            </span>
          </Link>

          <nav aria-label="Glavna navigacija" className="hidden items-center gap-1 xl:flex">
            {LINKS.map((item) => {
              const active = isCurrentPath(pathname, item.href);
              return (
                <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${active ? 'bg-primary/15 text-primary-light' : 'text-text-muted hover:bg-surface-deep hover:text-text'}`}>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/ulaznice" className="hidden min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-[var(--shadow-premium)] transition hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:inline-flex">
              Ulaznice
            </Link>
            <button type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-text hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary xl:hidden"
              aria-label={menuOpen ? 'Zatvori navigaciju' : 'Otvori navigaciju'} aria-expanded={menuOpen} aria-controls="public-mobile-navigation"
              onClick={() => setMenuOpen((open) => !open)}>
              {menuOpen ? <X aria-hidden className="h-5 w-5" /> : <Menu aria-hidden className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav id="public-mobile-navigation" aria-label="Mobilna navigacija" className="border-t border-[var(--border-subtle)] bg-surface px-4 py-3 xl:hidden">
            <div className="mx-auto grid max-w-7xl gap-1 sm:grid-cols-2">
              {LINKS.map((item) => {
                const active = isCurrentPath(pathname, item.href);
                return <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}
                  className={`min-h-11 rounded-lg px-3 py-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${active ? 'bg-primary/15 text-primary-light' : 'text-text-muted hover:bg-surface-deep hover:text-text'}`}
                  onClick={() => setMenuOpen(false)}>{item.label}</Link>;
              })}
              <Link href="/clanstvo" className="min-h-11 rounded-lg px-3 py-3 text-sm font-semibold text-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" onClick={() => setMenuOpen(false)}>Postani član</Link>
              <Link href="/ulaznice" className="min-h-11 rounded-lg px-3 py-3 text-sm font-semibold text-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" onClick={() => setMenuOpen(false)}>Ulaznice</Link>
            </div>
          </nav>
        ) : null}
      </header>

      <div id="sadrzaj" className="min-w-0 flex-1">{children}</div>

      <footer className="border-t border-[var(--border-subtle)] bg-surface-deep">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <Link href="/" className="font-display font-bold tracking-wide text-text">FK GRAČANICA</Link>
            <p className="mt-2 max-w-xl text-sm leading-6 text-text-muted">Zvanična digitalna platforma FK Gračanica — vijesti, prvi tim, takmičenja i život kluba.</p>
          </div>
          <nav aria-label="Brze poveznice" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-text-muted">
            {[{ href: '/o-klubu', label: 'O klubu' }, { href: '/muzej', label: 'Muzej' }, { href: '/clanstvo', label: 'Članstvo' }, { href: '/ulaznice', label: 'Ulaznice' }, { href: '/kontakt', label: 'Kontakt' }].map((item) => (
              <Link key={item.href} href={item.href} className="rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary hover:text-text">{item.label}</Link>
            ))}
          </nav>
          <p className="text-xs text-text-muted md:col-span-2">© {new Date().getFullYear()} FK Gračanica. Sva prava zadržana.</p>
        </div>
      </footer>
    </div>
  );
}
