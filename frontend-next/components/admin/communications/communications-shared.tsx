'use client';

import type React from 'react';
import { Button } from '../../../components/ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl } from '../../../lib/media';

export type Tab = 'contact' | 'newsletter' | 'email-log';
export type NewsletterTab = 'subscribers' | 'campaigns';
export type PageMeta = { total: number; page: number; limit: number; totalPages: number };
export type PageData<T> = { data: T[]; meta: PageMeta };
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() },
    cache: 'no-store',
  });
  const body = await response.text();
  if (!response.ok) throw new Error(body || `Greška ${response.status}`);
  return (body ? JSON.parse(body) : null) as T;
}
export function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
export function date(value: string) {
  return value ? new Date(value).toLocaleString('bs-BA') : '—';
}
export function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
    >
      {children}
    </p>
  );
}
export function Pager({
  meta,
  onChange,
  disabled,
}: {
  meta?: PageMeta;
  onChange: (page: number) => void;
  disabled?: boolean;
}) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <nav
      aria-label="Paginacija"
      className="flex items-center justify-between border-t border-[var(--border-subtle)] p-3 text-sm"
    >
      <span>
        Stranica {meta.page} od {meta.totalPages} · ukupno {meta.total}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={disabled || meta.page <= 1}
          onClick={() => onChange(meta.page - 1)}
        >
          Prethodna
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={disabled || meta.page >= meta.totalPages}
          onClick={() => onChange(meta.page + 1)}
        >
          Sljedeća
        </Button>
      </div>
    </nav>
  );
}
