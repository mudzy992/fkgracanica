'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl, mediaUrl } from '../../../lib/media';

const TiptapNewsEditor = dynamic(
  () => import('./TiptapNewsEditor').then((mod) => mod.TiptapNewsEditor),
  {
    ssr: false,
    loading: () => (
      <div
        aria-busy="true"
        aria-label="Učitavanje editora vijesti"
        className="min-h-[22rem] animate-pulse rounded-xl border border-[var(--border-subtle)] bg-surface-deep"
      />
    ),
  },
);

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
  return (
    <TiptapNewsEditor
      value={value}
      onChange={onChange}
      canBrowseMedia={canBrowseMedia}
    />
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
