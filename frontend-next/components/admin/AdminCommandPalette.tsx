'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import {
  buildCommandPaletteItems,
  filterCommandPaletteItems,
} from '../../lib/rbac';
import { ADMIN_NAV_GROUPS, NEXT_ADMIN_ROUTES } from './admin-nav';

type AdminCommandPaletteProps = {
  permissions: readonly string[];
  premiumEnabled: boolean;
};

export function AdminCommandPalette({
  permissions,
  premiumEnabled,
}: AdminCommandPaletteProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const allItems = useMemo(
    () =>
      buildCommandPaletteItems(ADMIN_NAV_GROUPS, permissions, {
        premiumEnabled,
        allowedRoutes: NEXT_ADMIN_ROUTES,
      }),
    [permissions, premiumEnabled],
  );

  const filtered = useMemo(
    () => filterCommandPaletteItems(allItems, query),
    [allItems, query],
  );

  const safeActiveIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === 'Escape' && open) {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  if (allItems.length === 0) return null;

  function selectDestination(to: string, external?: boolean) {
    setOpen(false);
    if (external) {
      window.location.href = to;
      return;
    }
    router.push(to);
  }

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filtered.length > 0) setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (event.key === 'Enter' && filtered[safeActiveIndex]) {
      event.preventDefault();
      const chosen = filtered[safeActiveIndex];
      selectDestination(chosen.to, chosen.external);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-2.5 text-xs text-text-muted transition hover:border-primary/40 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        aria-label="Brza navigacija (Ctrl+K)"
      >
        <Search className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden md:inline">Brza navigacija</span>
        <kbd className="hidden rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-mono text-text-muted sm:inline">
          ⌘K
        </kbd>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Brza navigacija kroz admin panel"
        >
          <button
            type="button"
            aria-label="Zatvori brzu navigaciju"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-surface shadow-2xl">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-3 py-2.5">
              <Search className="h-4 w-4 text-text-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Pretraži sekcije (npr. vijesti, postavke, korisnici)…"
                aria-label="Pretraži dostupne admin sekcije"
                className="flex-1 bg-transparent text-sm text-text outline-none placeholder:text-text-muted"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Zatvori brzu navigaciju"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-text-muted hover:bg-surface-deep hover:text-text"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ul
              role="listbox"
              aria-label="Dostupne destinacije"
              className="max-h-80 overflow-y-auto p-2"
            >
              {filtered.length === 0 ? (
                <li className="px-3 py-6 text-center text-xs text-text-muted">
                  Nema dostupnih rezultata za &ldquo;{query}&rdquo;.
                </li>
              ) : (
                filtered.map((item, index) => {
                  const active = index === safeActiveIndex;
                  return (
                    <li key={`${item.group}:${item.to}`} role="option" aria-selected={active}>
                      <button
                        type="button"
                        onClick={() => selectDestination(item.to, item.external)}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                          active
                            ? 'bg-primary/15 text-primary-light font-medium'
                            : 'text-text hover:bg-surface-deep'
                        }`}
                      >
                        <div>
                          <span className="block">{item.label}</span>
                          <span className="text-[11px] text-text-muted">{item.group}</span>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
