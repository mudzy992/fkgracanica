'use client';

import type React from 'react';
import { Button } from '../../../components/ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl } from '../../../lib/media';
import type { ClubOption } from '../../../lib/competition-admin-model';

export type Round = {
  id: string;
  number: number;
  name?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  _count?: { matches: number };
};
export type MatchRecord = {
  id: string;
  homeClubId: string;
  awayClubId: string;
  homeClub?: ClubOption;
  awayClub?: ClubOption;
  venue?: string | null;
  scheduledAt: string;
  status: string;
  homeScore: number;
  awayScore: number;
  roundId?: string | null;
};
export type Mode = 'competition' | 'season' | 'edition' | 'round' | 'match' | null;
export const ROOT = ['admin', 'competitions'] as const;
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
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="competition-dialog-title"
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
      >
        <header className="mb-4 flex items-center justify-between">
          <h2 id="competition-dialog-title" className="font-display text-xl font-semibold">
            {title}
          </h2>
          <Button type="button" size="sm" variant="ghost" onClick={close}>
            Zatvori
          </Button>
        </header>
        {children}
      </section>
    </div>
  );
}
export function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
    >
      {children}
    </p>
  );
}
export function LoadingRows() {
  return (
    <div aria-busy="true" className="space-y-3 p-4">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-deep" />
      ))}
    </div>
  );
}
