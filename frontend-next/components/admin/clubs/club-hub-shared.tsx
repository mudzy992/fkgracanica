'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import type { ClubRecord } from '../../../lib/club-admin-model';

export type Club = ClubRecord & { players?: Player[]; stadiumRel?: Stadium | null };
export type Player = {
  id: string;
  firstName: string;
  lastName: string;
  position?: string | null;
  number?: number | null;
  photoPath?: string | null;
  bio?: string | null;
  isActive: boolean;
  clubId?: string | null;
};
export type Stadium = {
  id?: string;
  name: string;
  address?: string | null;
  city?: string | null;
  capacity?: number | null;
  description?: string | null;
  imagePath?: string | null;
};
export type Slot = {
  id: string;
  slotIndex: number;
  lineRole: string;
  isBench: boolean;
  playerId?: string | null;
  player?: Player | null;
  benchOrder?: number | null;
};
export type Squad = { formation: { def: number; mid: number; fwd: number }; slots: Slot[] };
export type Stats = {
  season?: { id: string; name: string } | null;
  standing?: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    points: number;
    form?: string;
  } | null;
  totals?: {
    appearances: number;
    goals: number;
    assists: number;
    yellowCards: number;
    redCards: number;
  };
  players?: {
    id: string;
    firstName: string;
    lastName: string;
    number?: number | null;
    position?: string | null;
    stats?: { appearances: number; goals: number; assists: number; minutes: number } | null;
  }[];
};
export type Asset = {
  id: string;
  filename: string;
  originalPath: string;
  thumbPath?: string | null;
};
export type Tab = 'basic' | 'stadium' | 'players' | 'formation' | 'stats';
export const CLUBS_KEY = ['admin', 'clubs'] as const;
export const POSITION_LABELS: Record<string, string> = {
  GK: 'Golman',
  DEF: 'Odbrana',
  MID: 'Vezni red',
  FWD: 'Napad',
};

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  return response.json() as Promise<T>;
}

export function ImagePathField({
  label,
  value,
  onChange,
  canBrowse,
}: {
  label: string;
  value: string;
  onChange: (path: string) => void;
  canBrowse: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const assets = useQuery({
    queryKey: ['club-image-picker', search],
    enabled: open && canBrowse,
    queryFn: async () => {
      const query = new URLSearchParams({ page: '1', limit: '48' });
      if (search.trim()) query.set('search', search.trim());
      const response = await fetch(`${getApiUrl()}/media/assets?${query}`, {
        headers: getAuthHeader(),
        cache: 'no-store',
      });
      if (!response.ok)
        throw new Error('Medijska biblioteka nije dostupna. Putanju možete unijeti ručno.');
      const result = await response.json();
      return (Array.isArray(result) ? result : (result.data ?? result.items ?? [])) as Asset[];
    },
  });
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium">
        {label}
        <div className="mt-1 flex gap-2">
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="Putanja ili URL slike"
            className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
          {canBrowse ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setSearch('');
                setOpen(true);
              }}
            >
              Mediji
            </Button>
          ) : null}
          {value ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange('')}>
              Ukloni
            </Button>
          ) : null}
        </div>
      </label>
      {value ? (
        <img
          src={mediaUrl(value, 'medium')}
          alt={`Pregled: ${label}`}
          className="max-h-40 w-full rounded-xl bg-surface-deep object-contain p-2"
        />
      ) : null}
      {open ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="club-media-title"
            className="flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background"
          >
            <header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4">
              <h2 id="club-media-title" className="font-semibold">
                Odaberi sliku
              </h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
                Zatvori
              </Button>
            </header>
            <div className="space-y-3 overflow-y-auto p-4">
              <input
                type="search"
                aria-label="Pretraži medije"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Pretraži fajlove…"
                className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
              {assets.isError ? (
                <p role="alert" className="text-sm text-danger">
                  {assets.error.message}
                </p>
              ) : assets.isLoading ? (
                <p className="py-5 text-sm text-text-muted">Učitavanje…</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(assets.data ?? []).map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        onChange(asset.originalPath);
                        setOpen(false);
                      }}
                      className="overflow-hidden rounded-xl border border-[var(--border-subtle)] text-left hover:border-primary"
                    >
                      <img
                        src={mediaUrl(asset.thumbPath ?? asset.originalPath, 'thumb')}
                        alt={asset.filename}
                        className="aspect-square w-full object-contain p-2"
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

export function SlotGroup({
  title,
  slots,
  players,
  pending,
  onAssign,
}: {
  title: string;
  slots: Slot[];
  players: Player[];
  pending: boolean;
  onAssign: (slot: Slot, playerId: string | null) => void;
}) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {slots.map((slot) => (
        <label key={slot.id} className="grid grid-cols-[5rem_1fr] items-center gap-2 text-xs">
          <span className="text-text-muted">
            {slot.isBench
              ? `Klupa ${(slot.benchOrder ?? slot.slotIndex) + 1}`
              : `${POSITION_LABELS[slot.lineRole] ?? slot.lineRole} ${slot.slotIndex + 1}`}
          </span>
          <select
            aria-label={`${title} ${slot.slotIndex + 1}`}
            value={slot.playerId ?? ''}
            disabled={pending}
            onChange={(event) => onAssign(slot, event.target.value || null)}
            className="min-h-9 rounded-lg border border-[var(--border-subtle)] bg-surface-deep px-2 text-sm"
          >
            <option value="">Slobodno</option>
            {players
              .filter((player) => player.isActive || player.id === slot.playerId)
              .map((player) => (
                <option key={player.id} value={player.id}>
                  {player.number ? `#${player.number} ` : ''}
                  {player.firstName} {player.lastName}
                </option>
              ))}
          </select>
        </label>
      ))}
    </div>
  );
}
