'use client';

import { useEffect, useState } from 'react';
import type React from 'react';
import QRCode from 'qrcode';
import { Button } from '../../../components/ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl } from '../../../lib/media';
import type { OrderFilter } from '../../../lib/ticketing-admin-model';

export type Tab = 'orders' | 'season' | 'settings' | 'payments';
export const TABS: { key: Tab; label: string }[] = [
  { key: 'orders', label: 'Narudžbe' },
  { key: 'season', label: 'Sezonske karte' },
  { key: 'settings', label: 'Postavke' },
  { key: 'payments', label: 'Online plaćanje' },
];
export const FILTERS: { key: OrderFilter; label: string }[] = [
  { key: 'all', label: 'Sve' },
  { key: 'pending', label: 'Na čekanju' },
  { key: 'paid', label: 'Plaćeno' },
  { key: 'refund', label: 'Povrati' },
  { key: 'closed', label: 'Zatvoreno' },
];

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() },
    cache: 'no-store',
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text || `Greška ${response.status}`);
  return (text ? JSON.parse(text) : null) as T;
}
export function errorMessage(cause: unknown, fallback: string) {
  return cause instanceof Error ? cause.message : fallback;
}
export function dateTime(value?: string) {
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
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-dialog-title"
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
      >
        <header className="mb-4 flex items-center justify-between">
          <h2 id="ticket-dialog-title" className="font-display text-xl font-semibold">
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
export function Field({
  label,
  value,
  onChange,
  type = 'text',
  ...props
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label className="block text-sm">
      {label}
      <input
        type={type}
        value={value}
        min={props.min}
        max={props.max}
        step={props.step}
        placeholder={props.placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
      />
    </label>
  );
}
export function TicketQr({ value }: { value: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(value, { width: 180, margin: 1 })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
    };
  }, [value]);
  return src ? (
    <img src={src} alt="QR kod ulaznice" className="mx-auto h-36 w-36 rounded-lg bg-white p-1" />
  ) : (
    <p className="text-xs text-text-muted">Priprema QR koda…</p>
  );
}
