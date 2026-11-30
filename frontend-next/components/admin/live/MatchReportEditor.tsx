'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import { eventLabel, LIVE_EVENT_TYPES } from '../../../lib/live-admin-model';

type Player = { id: string; firstName: string; lastName: string; number?: number | null };
type Lineup = { playerId: string; clubId: string; player?: Player };
type Match = {
  id: string;
  status: string;
  reportStatus?: string;
  minute: number;
  homeScore: number;
  awayScore: number;
  homeClubId: string;
  awayClubId: string;
  homeClub?: { name: string };
  awayClub?: { name: string };
  scheduledAt: string;
  events?: {
    id: string;
    type: string;
    minute: number;
    teamSide?: string | null;
    player?: Player | null;
    relatedPlayer?: Player | null;
    description?: string | null;
  }[];
  liveComments?: { id: string; minute?: number | null; message: string }[];
  lineup?: Lineup[];
};
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() },
    cache: 'no-store',
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text || `Greška ${response.status}`);
  return (text ? JSON.parse(text) : null) as T;
}
const statusLabel = (status?: string) =>
  status === 'APPROVED' ? 'Odobren' : status === 'PENDING_APPROVAL' ? 'Čeka odobrenje' : 'Nacrt';

export function MatchReportEditor() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'live.manage');
  const qc = useQueryClient();
  const [minute, setMinute] = useState('0');
  const [side, setSide] = useState<'home' | 'away'>('home');
  const [type, setType] = useState('GOAL');
  const [playerId, setPlayerId] = useState('');
  const [relatedPlayerId, setRelatedPlayerId] = useState('');
  const [description, setDescription] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const matchQuery = useQuery({
    queryKey: ['admin', 'live-match', id],
    queryFn: () => api<Match>(`/matches/${id}`),
    enabled: !!id,
  });
  const match = matchQuery.data;
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ['admin', 'live-match', id] });
    await qc.invalidateQueries({ queryKey: ['admin', 'matches'] });
  };
  const addEvent = useMutation({
    mutationFn: () =>
      api(`/live/matches/${id}/report/events`, {
        method: 'POST',
        body: JSON.stringify({
          type,
          minute: Number(minute),
          teamSide: side,
          playerId: playerId || undefined,
          relatedPlayerId: relatedPlayerId || undefined,
          description: description.trim() || undefined,
        }),
      }),
    onSuccess: async () => {
      setPlayerId('');
      setRelatedPlayerId('');
      setDescription('');
      await refresh();
    },
  });
  const deleteEvent = useMutation({
    mutationFn: (eventId: string) =>
      api(`/live/matches/${id}/report/events/${eventId}`, { method: 'DELETE' }),
    onSuccess: refresh,
  });
  const addComment = useMutation({
    mutationFn: () =>
      api(`/live/matches/${id}/report/comments`, {
        method: 'POST',
        body: JSON.stringify({ message: comment.trim(), minute: Number(minute) }),
      }),
    onSuccess: async () => {
      setComment('');
      await refresh();
    },
  });
  const submit = useMutation({
    mutationFn: () => api(`/live/matches/${id}/report/submit`, { method: 'POST' }),
    onSuccess: refresh,
  });
  const act = async (action: () => Promise<unknown>) => {
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Akcija nije uspjela.');
    }
  };
  if (!canManage)
    return (
      <Card className="mx-auto max-w-2xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Za uređivanje izvještaja potrebna je dozvola live.manage.
        </p>
      </Card>
    );
  if (matchQuery.isLoading)
    return (
      <div aria-busy="true" className="mx-auto max-w-5xl animate-pulse space-y-4">
        <div className="h-24 rounded-2xl bg-surface-deep" />
        <div className="h-64 rounded-2xl bg-surface-deep" />
      </div>
    );
  if (matchQuery.isError || !match)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <p role="alert" className="text-sm text-danger">
          Utakmica ili izvještaj nisu pronađeni.
        </p>
        <Button
          className="mt-3"
          size="sm"
          variant="outline"
          onClick={() => void matchQuery.refetch()}
        >
          Pokušaj ponovo
        </Button>
      </Card>
    );
  if (match.status !== 'FINISHED')
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-semibold">Utakmica nije završena</h1>
        <p className="mt-2 text-sm text-text-muted">
          Izvještaj se uređuje nakon završetka utakmice.
        </p>
        <Button className="mt-3" size="sm" onClick={() => router.push(`/admin/live/${id}`)}>
          Otvori komentatorski pult
        </Button>
      </Card>
    );
  if (match.reportStatus === 'APPROVED')
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-semibold">Izvještaj je odobren</h1>
        <p className="mt-2 text-sm text-text-muted">Odobren izvještaj je zaključan za izmjene.</p>
        <Button
          className="mt-3"
          size="sm"
          variant="outline"
          onClick={() => router.push('/admin/live')}
        >
          Nazad na Live centar
        </Button>
      </Card>
    );
  const players = (match.lineup ?? []).filter(
    (entry) =>
      entry.clubId === (side === 'home' ? match.homeClubId : match.awayClubId) && entry.player,
  );
  const playerRequired = type !== 'VAR';
  const busy =
    addEvent.isPending || deleteEvent.isPending || addComment.isPending || submit.isPending;
  return (
    <main className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="ghost" onClick={() => router.push(`/admin/live/${id}`)}>
          ← Komentatorski pult
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-bold">Izvještaj utakmice</h1>
          <p className="text-sm text-text-muted">
            {match.homeClub?.name} {match.homeScore}:{match.awayScore} {match.awayClub?.name}
          </p>
        </div>
        <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-700">
          {statusLabel(match.reportStatus)}
        </span>
      </header>
      {error || addEvent.error || deleteEvent.error || addComment.error || submit.error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error ||
            addEvent.error?.message ||
            deleteEvent.error?.message ||
            addComment.error?.message ||
            submit.error?.message}
        </p>
      ) : null}
      <Card className="flex flex-wrap items-end justify-between gap-4 p-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-text-muted">Rezultat završnice</p>
          <p className="font-display text-3xl font-bold">
            {match.homeScore} : {match.awayScore}
          </p>
          <p className="text-sm text-text-muted">
            {match.homeClub?.name} — {match.awayClub?.name}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs">
            Minuta događaja
            <input
              type="number"
              min={0}
              max={130}
              value={minute}
              onChange={(e) => setMinute(e.target.value)}
              className="mt-1 block h-10 w-24 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
          {match.reportStatus !== 'PENDING_APPROVAL' ? (
            <Button
              disabled={submit.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    'Poslati izvještaj na odobrenje? Nakon slanja može biti pregledan u Live centru.',
                  )
                )
                  void act(() => submit.mutateAsync());
              }}
            >
              {submit.isPending ? 'Slanje…' : 'Pošalji na odobrenje'}
            </Button>
          ) : (
            <span className="text-xs text-text-muted">
              Izvještaj je već na čekanju; može se urediti prije odobrenja.
            </span>
          )}
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <div>
            <h2 className="font-semibold">Dodaj događaj u izvještaj</h2>
            <p className="text-sm text-text-muted">
              Unos događaja ponovo računa konačni rezultat iz izvještajnih zapisa.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              Ekipa
              <select
                value={side}
                onChange={(e) => {
                  setSide(e.target.value as 'home' | 'away');
                  setPlayerId('');
                  setRelatedPlayerId('');
                }}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              >
                <option value="home">{match.homeClub?.name}</option>
                <option value="away">{match.awayClub?.name}</option>
              </select>
            </label>
            <label className="text-sm">
              Vrsta događaja
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              >
                {LIVE_EVENT_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {eventLabel(item)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Igrač
              <select
                value={playerId}
                onChange={(e) => setPlayerId(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              >
                <option value="">Odaberi igrača</option>
                {players.map((entry) => (
                  <option key={entry.playerId} value={entry.playerId}>
                    {entry.player?.firstName} {entry.player?.lastName}
                  </option>
                ))}
              </select>
            </label>
            {type === 'SUBSTITUTION' ? (
              <label className="text-sm">
                Igrač koji ulazi
                <select
                  value={relatedPlayerId}
                  onChange={(e) => setRelatedPlayerId(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                >
                  <option value="">Odaberi igrača</option>
                  {players
                    .filter((p) => p.playerId !== playerId)
                    .map((entry) => (
                      <option key={entry.playerId} value={entry.playerId}>
                        {entry.player?.firstName} {entry.player?.lastName}
                      </option>
                    ))}
                </select>
              </label>
            ) : null}
            <label className="text-sm sm:col-span-2">
              Opis (opcionalno)
              <input
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
          </div>
          <Button
            disabled={
              busy ||
              Number(minute) < 0 ||
              Number(minute) > 130 ||
              !Number.isInteger(Number(minute)) ||
              (playerRequired && !playerId) ||
              (type === 'SUBSTITUTION' && !relatedPlayerId)
            }
            onClick={() => void act(() => addEvent.mutateAsync())}
          >
            Dodaj događaj
          </Button>
        </Card>
        <Card className="space-y-4 p-5">
          <div>
            <h2 className="font-semibold">Komentar izvještaja</h2>
            <p className="text-sm text-text-muted">Komentari su vezani za odabranu minutu.</p>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void act(() => addComment.mutateAsync());
            }}
          >
            <input
              required
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Napiši komentar…"
              className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
            <Button type="submit" size="sm" disabled={busy || !comment.trim()}>
              Dodaj
            </Button>
          </form>
          <ul className="max-h-56 space-y-2 overflow-y-auto">
            {(match.liveComments ?? []).map((c) => (
              <li
                key={c.id}
                className="rounded-xl border border-[var(--border-subtle)] p-2 text-sm"
              >
                {c.minute != null ? (
                  <strong className="mr-1 text-primary">{c.minute}&apos;</strong>
                ) : null}
                {c.message}
              </li>
            ))}
            {!match.liveComments?.length ? (
              <li className="text-sm text-text-muted">Nema komentara u izvještaju.</li>
            ) : null}
          </ul>
        </Card>
      </div>
      <Card className="overflow-hidden p-0">
        <header className="border-b border-[var(--border-subtle)] p-4">
          <h2 className="font-semibold">Događaji</h2>
        </header>
        <div className="divide-y divide-[var(--border-subtle)]">
          {[...(match.events ?? [])]
            .sort((a, b) => a.minute - b.minute)
            .map((event) => (
              <div key={event.id} className="flex items-start justify-between gap-3 p-3 text-sm">
                <div>
                  <strong className="mr-2 text-primary">{event.minute}&apos;</strong>
                  {eventLabel(event.type)}
                  {event.teamSide
                    ? ` · ${event.teamSide === 'home' ? match.homeClub?.name : match.awayClub?.name}`
                    : ''}
                  <p className="text-xs text-text-muted">
                    {event.player ? `${event.player.firstName} ${event.player.lastName}` : ''}
                    {event.relatedPlayer
                      ? ` → ${event.relatedPlayer.firstName} ${event.relatedPlayer.lastName}`
                      : ''}
                    {event.description ? ` · ${event.description}` : ''}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        'Obrisati zapis iz izvještaja? Ova radnja se ne može poništiti.',
                      )
                    )
                      void act(() => deleteEvent.mutateAsync(event.id));
                  }}
                >
                  Obriši
                </Button>
              </div>
            ))}
          {!match.events?.length ? (
            <p className="p-6 text-center text-sm text-text-muted">Nema događaja u izvještaju.</p>
          ) : null}
        </div>
      </Card>
    </main>
  );
}
