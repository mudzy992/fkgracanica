'use client';

import { useRef, useState } from 'react';
import type React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl, mediaUrl } from '../../../lib/media';

export type Category = { id: string; name: string; slug: string };
export type Gallery = { id: string; title: string };
export type Match = {
  id: string;
  scheduledAt: string;
  homeClub?: { name: string };
  awayClub?: { name: string };
};
export type Player = { id: string; firstName: string; lastName: string; number?: number | null };
export type Asset = {
  id: string;
  filename: string;
  originalPath: string;
  thumbPath?: string | null;
};
export const NEWS_KEY = ['admin', 'news'] as const;

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  return response.json() as Promise<T>;
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      {hint ? <span className="ml-2 text-xs text-text-muted">{hint}</span> : null}
      <div className="mt-1">{children}</div>
    </label>
  );
}

export function CoverPicker({
  value,
  onChange,
  canBrowse,
}: {
  value: string;
  onChange: (path: string) => void;
  canBrowse: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const mediaQuery = useQuery({
    queryKey: ['news-editor', 'cover-assets', search],
    enabled: open && canBrowse,
    queryFn: async (): Promise<Asset[]> => {
      const query = new URLSearchParams({ page: '1', limit: '48' });
      if (search.trim()) query.set('search', search.trim());
      const response = await fetch(`${getApiUrl()}/media/assets?${query}`, {
        headers: getAuthHeader(),
        cache: 'no-store',
      });
      if (!response.ok)
        throw new Error('Medijska biblioteka zahtijeva media.read. Putanju možete unijeti ručno.');
      const data = await response.json();
      return Array.isArray(data) ? data : (data.data ?? data.items ?? []);
    },
  });
  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          aria-label="Putanja naslovne slike"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Putanja slike iz medijske biblioteke"
          className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm"
        />
        {canBrowse ? (
          <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
            Odaberi medij
          </Button>
        ) : null}
        {value ? (
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange('')}>
            Ukloni
          </Button>
        ) : null}
      </div>
      {value ? (
        <img
          src={mediaUrl(value, 'medium')}
          alt="Pregled naslovne slike"
          className="max-h-64 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep object-contain"
        />
      ) : null}
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-cover-title"
            className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background"
          >
            <header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4">
              <h2 id="news-cover-title" className="font-semibold">
                Odaberi naslovnu sliku
              </h2>
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
                Zatvori
              </Button>
            </header>
            <div className="space-y-3 overflow-y-auto p-4">
              <input
                type="search"
                aria-label="Pretraži medijsku biblioteku"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Pretraži fajlove…"
                className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
              {mediaQuery.isError ? (
                <p role="alert" className="text-sm text-danger">
                  {mediaQuery.error.message}
                </p>
              ) : mediaQuery.isLoading ? (
                <p className="py-6 text-sm text-text-muted">Učitavanje slika…</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {(mediaQuery.data ?? []).map((asset) => (
                    <button
                      type="button"
                      key={asset.id}
                      onClick={() => {
                        onChange(asset.originalPath);
                        setOpen(false);
                      }}
                      className="overflow-hidden rounded-xl border border-[var(--border-subtle)] text-left hover:border-primary"
                    >
                      <img
                        src={mediaUrl(asset.thumbPath ?? asset.originalPath, 'thumb')}
                        alt={asset.filename}
                        className="aspect-square w-full object-cover"
                      />
                      <span className="block truncate p-2 text-xs">{asset.filename}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export function RichContentEditor({
  value,
  onChange,
  canBrowseMedia,
}: {
  value: string;
  onChange: (html: string) => void;
  canBrowseMedia: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaSearch, setMediaSearch] = useState('');
  const [insertError, setInsertError] = useState('');
  const assetsQuery = useQuery({
    queryKey: ['news-editor', 'body-assets', mediaSearch],
    enabled: mediaOpen && canBrowseMedia,
    queryFn: async (): Promise<Asset[]> => {
      const query = new URLSearchParams({ page: '1', limit: '48' });
      if (mediaSearch.trim()) query.set('search', mediaSearch.trim());
      const response = await fetch(`${getApiUrl()}/media/assets?${query}`, {
        headers: getAuthHeader(),
        cache: 'no-store',
      });
      if (!response.ok) throw new Error('Medijska biblioteka zahtijeva media.read.');
      const data = await response.json();
      return Array.isArray(data) ? data : (data.data ?? data.items ?? []);
    },
  });
  const insertHtml = (html: string) => {
    const input = ref.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    onChange(`${value.slice(0, start)}${html}${value.slice(end)}`);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + html.length, start + html.length);
    });
  };
  const wrapSelection = (tag: string) => {
    const input = ref.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const selected = value.slice(start, end) || 'tekst';
    const insert = `<${tag}>${selected}</${tag}>`;
    onChange(`${value.slice(0, start)}${insert}${value.slice(end)}`);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + tag.length + 2, start + tag.length + 2 + selected.length);
    });
  };
  const makeList = (tag: 'ul' | 'ol') => {
    const input = ref.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const lines = (value.slice(start, end) || 'Stavka')
      .split('\n')
      .map((line) => `<li>${line}</li>`)
      .join('');
    insertHtml(`<${tag}>${lines}</${tag}>`);
  };
  const insertImage = (path: string, alt: string) => {
    const src = mediaUrl(path) ?? path;
    try {
      const parsed = new URL(src, window.location.origin);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('unsafe scheme');
    } catch {
      setInsertError('Unesite ispravan URL slike.');
      return;
    }
    insertHtml(
      `<img src="${src.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}" alt="${alt.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}" />`,
    );
    setMediaOpen(false);
  };
  const insertLink = () => {
    const url = window.prompt('URL linka:', 'https://');
    if (!url?.trim()) return;
    let parsed: URL;
    try {
      parsed = new URL(url.trim());
    } catch {
      setInsertError('Unesite ispravan URL linka.');
      return;
    }
    if (!['https:', 'http:', 'mailto:'].includes(parsed.protocol)) {
      setInsertError('Dozvoljeni su samo http, https ili mailto linkovi.');
      return;
    }
    const input = ref.current;
    const selected = input ? value.slice(input.selectionStart, input.selectionEnd) : '';
    setInsertError('');
    insertHtml(
      `<a href="${url.trim().replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">${selected || 'link'}</a>`,
    );
  };
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
      <div
        className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)] bg-surface/50 p-2"
        aria-label="Alati za formatiranje"
      >
        <Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('strong')}>
          <strong>B</strong>
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('em')}>
          <em>I</em>
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('u')}>
          U
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('h2')}>
          H2
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('h3')}>
          H3
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => makeList('ul')}>
          • Lista
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => makeList('ol')}>
          1. Lista
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => wrapSelection('blockquote')}
        >
          Citat
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={insertLink}>
          Link
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setMediaOpen(true)}>
          Slika
        </Button>
      </div>
      {insertError ? (
        <p role="alert" className="px-3 py-2 text-sm text-danger">
          {insertError}
        </p>
      ) : null}
      <textarea
        ref={ref}
        required
        minLength={10}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={18}
        aria-label="Sadržaj vijesti"
        className="w-full resize-y bg-background p-4 font-mono text-sm leading-relaxed outline-none"
        placeholder="Napišite vijest. Označite tekst pa koristite alate za formatiranje i umetanje medija."
      />
      {mediaOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-body-media-title"
            className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background"
          >
            <header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4">
              <h2 id="news-body-media-title" className="font-semibold">
                Umetni sliku u sadržaj
              </h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setMediaOpen(false)}>
                Zatvori
              </Button>
            </header>
            <div className="space-y-3 overflow-y-auto p-4">
              <div className="flex gap-2">
                <input
                  type="search"
                  aria-label="Pretraži medije za sadržaj"
                  value={mediaSearch}
                  onChange={(event) => setMediaSearch(event.target.value)}
                  placeholder="Pretraži medije…"
                  className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const url = window.prompt('URL slike:', 'https://');
                    if (url?.trim()) insertImage(url.trim(), '');
                  }}
                >
                  URL slike
                </Button>
              </div>
              {!canBrowseMedia ? (
                <p className="text-sm text-text-muted">
                  Za pregled biblioteke potrebna je media.read. Možete umetnuti URL slike.
                </p>
              ) : null}
              {assetsQuery.isError ? (
                <p role="alert" className="text-sm text-danger">
                  {assetsQuery.error.message}
                </p>
              ) : null}
              {assetsQuery.isLoading ? (
                <p className="text-sm text-text-muted">Učitavanje…</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(assetsQuery.data ?? []).map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => insertImage(asset.originalPath, asset.filename)}
                      className="overflow-hidden rounded-xl border border-[var(--border-subtle)] text-left hover:border-primary"
                    >
                      <img
                        src={mediaUrl(asset.thumbPath ?? asset.originalPath, 'thumb')}
                        alt={asset.filename}
                        className="aspect-square w-full object-cover"
                      />
                      <span className="block truncate p-2 text-xs">{asset.filename}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  error,
}: {
  label: string;
  options: { id: string; label: string }[];
  value: string[];
  onChange: (ids: string[]) => void;
  error?: string;
}) {
  return (
    <Field label={label} hint="Ctrl/Cmd za više">
      <select
        multiple
        value={value}
        onChange={(event) =>
          onChange(Array.from(event.currentTarget.selectedOptions, (option) => option.value))
        }
        className="min-h-24 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-2 py-2 text-sm"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <span role="alert" className="mt-1 block text-xs text-danger">
          {error}
        </span>
      ) : null}
    </Field>
  );
}
