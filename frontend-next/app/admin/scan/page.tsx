'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { getApiUrl } from '../../../lib/media';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import { Card, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';

type ScanResult = Record<string, unknown>;

export default function ScanPage() {
  const { user } = useAuth();
  const canScan =
    hasPermission(user?.permissions, 'admissions.scan') ||
    hasPermission(user?.permissions, 'ticketing.manage');
  const [qr, setQr] = useState('');
  const [mode, setMode] = useState<'validate' | 'inspect'>('validate');

  const scan = useMutation({
    mutationFn: async () => {
      const path = mode === 'validate' ? '/ticketing/validate' : '/ticketing/inspect';
      const res = await fetch(`${getApiUrl()}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ qrCode: qr }),
      });
      const j = (await res.json().catch(() => ({}))) as ScanResult;
      if (!res.ok) throw new Error((j as { message?: string }).message || 'Greška');
      return j;
    },
  });

  const resultEntries = scan.data
    ? Object.entries(scan.data).filter(([, value]) => value !== null && value !== undefined)
    : [];

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="font-display text-2xl font-bold">Skeniranje ulaznica</h1>
        <p className="mt-1 text-sm text-text-muted">QR validacija i pregled ulaznica na ulazu.</p>
        {!canScan ? <p className="mt-2 text-xs text-danger">Nemate dozvolu za skeniranje ulaznica.</p> : null}
      </div>

      <Card className="p-4">
        <div className="mb-3 flex gap-2">
          <Button
            variant={mode === 'validate' ? 'premium' : 'outline'}
            size="sm"
            onClick={() => setMode('validate')}
          >
            Validiraj
          </Button>
          <Button
            variant={mode === 'inspect' ? 'premium' : 'outline'}
            size="sm"
            onClick={() => setMode('inspect')}
          >
            Pregledaj
          </Button>
        </div>
        <input
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-accent"
          placeholder="QR kod (ručni unos)"
          value={qr}
          onChange={(e) => setQr(e.target.value)}
        />
        <Button
          className="mt-3 w-full"
          variant="premium"
          disabled={!canScan || !qr || scan.isPending}
          onClick={() => scan.mutate()}
        >
          {scan.isPending ? 'Provjera…' : mode === 'validate' ? 'Validiraj ulaz' : 'Pregledaj'}
        </Button>
      </Card>

      {scan.data ? (
        <Card className="border-primary/20 bg-primary/10 p-4">
          <CardTitle className="text-sm">Rezultat provjere</CardTitle>
          <dl className="mt-3 space-y-1.5 text-sm">
            {resultEntries.map(([key, value]) => (
              <div key={key} className="flex justify-between gap-4 border-b border-[var(--border-subtle)]/50 pb-1 last:border-0">
                <dt className="text-text-muted">{key}</dt>
                <dd className="font-medium text-right">
                  {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      ) : null}
      {scan.isError ? (
        <Card className="border-danger/20 bg-danger/10 p-4">
          <p className="text-sm text-danger">{(scan.error as Error).message}</p>
        </Card>
      ) : null}
    </div>
  );
}
