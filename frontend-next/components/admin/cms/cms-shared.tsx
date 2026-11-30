'use client';

import type React from 'react';
import { Button } from '../../../components/ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl } from '../../../lib/media';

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
export function err(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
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
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
      <button
        type="button"
        aria-label="Zatvori"
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cms-modal-title"
        className="relative z-10 max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
      >
        <header className="mb-4 flex items-center justify-between">
          <h2 id="cms-modal-title" className="font-display text-xl font-semibold">
            {title}
          </h2>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Zatvori
          </Button>
        </header>
        {children}
      </section>
    </div>
  );
}
export function MetaField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="block text-sm">
      {label}
      <input
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 disabled:opacity-60"
      />
    </label>
  );
}
