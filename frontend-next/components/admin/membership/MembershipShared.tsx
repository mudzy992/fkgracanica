'use client';

import { useEffect, useState } from 'react';
import type React from 'react';
import QRCode from 'qrcode';
import { Button } from '../../../components/ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl } from '../../../lib/media';
import {
  membershipName,
  membershipStatusLabel,
  type MembershipRow,
} from '../../../lib/membership-admin-model';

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
export function date(value?: string | null) {
  return value ? new Date(value).toLocaleDateString('bs-BA') : '—';
}
export function message(cause: unknown, fallback: string) {
  return cause instanceof Error ? cause.message : fallback;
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
        aria-labelledby="membership-dialog-title"
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
      >
        <header className="mb-4 flex items-center justify-between">
          <h2 id="membership-dialog-title" className="font-display text-xl font-semibold">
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
export function MembershipQr({ value }: { value: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(value, { width: 200, margin: 1, errorCorrectionLevel: 'M' })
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
    <img
      src={src}
      alt="QR kod članske kartice"
      className="h-40 w-40 rounded-xl border border-[var(--border-subtle)] bg-white p-2"
    />
  ) : (
    <p className="text-xs text-text-muted">QR kod se priprema…</p>
  );
}
export function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char,
  );
}
export function MembershipCardExport({ memberships }: { memberships: MembershipRow[] }) {
  const [busy, setBusy] = useState(false);
  const cards = memberships.filter((item) => item.card?.qrCode);
  const run = async (mode: 'print' | 'download') => {
    const printWindow = mode === 'print' ? window.open('about:blank', '_blank') : null;
    if (mode === 'print' && !printWindow) return;
    setBusy(true);
    try {
      const items = await Promise.all(
        cards.map(async (item) => ({
          item,
          qr: await QRCode.toDataURL(item.card!.qrCode, { width: 220, margin: 1 }),
        })),
      );
      const html = `<!doctype html><html lang="bs"><head><meta charset="utf-8"><title>Članske kartice</title><style>body{font:14px Arial,sans-serif;margin:24px;color:#111}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px}.card{display:flex;justify-content:space-between;align-items:center;gap:12px;border:2px solid #173c80;border-radius:16px;padding:18px;break-inside:avoid}.card h2{font-size:16px;margin:0 0 10px}.card p{margin:5px 0}.card img{width:116px;height:116px}@media print{body{margin:8mm}.grid{grid-template-columns:repeat(2,1fr)}} </style></head><body><h1>Članske kartice · FK Gračanica</h1><div class="grid">${items.map(({ item, qr }) => `<article class="card"><div><h2>${escapeHtml(membershipName(item.user))}</h2><p>${escapeHtml(item.card!.cardNumber)}</p><p>Status: ${escapeHtml(membershipStatusLabel(item.status))}</p><p>Važi do: ${escapeHtml(date(item.endDate))}</p></div><img alt="QR članske kartice" src="${qr}"></article>`).join('')}</div></body></html>`;
      if (mode === 'print' && printWindow) {
        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
      } else {
        const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `clanske-kartice-${Date.now()}.html`;
        anchor.click();
        URL.revokeObjectURL(url);
      }
    } catch (cause) {
      printWindow?.close();
      window.alert(message(cause, 'Izvoz članskih kartica nije uspio.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        variant="outline"
        disabled={!cards.length || busy}
        onClick={() => void run('print')}
      >
        Print kartice ({cards.length})
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={!cards.length || busy}
        onClick={() => void run('download')}
      >
        HTML export ({cards.length})
      </Button>
    </div>
  );
}
export function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-text-muted">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}
