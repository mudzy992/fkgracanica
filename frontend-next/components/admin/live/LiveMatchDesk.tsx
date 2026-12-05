'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Socket } from 'socket.io-client';
import { Wifi, WifiOff } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { browserRealtimeConfig } from '../../../lib/live-realtime';
import { useAuth } from '../../../lib/auth';
import { getApiUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import {
  buildLiveActions,
  buildLiveEventPayload,
  createLiveSingleFlightGuard,
  deriveLiveConnectionState,
  eventLabel,
  LIVE_EVENT_TYPES,
  type LiveSocketState,
} from '../../../lib/live-admin-model';
import { MatchLineupManager } from './MatchLineupManager';

type Player = { id: string; firstName: string; lastName: string; number?: number | null };
type Lineup = {
  playerId: string;
  clubId: string;
  isStarter?: boolean;
  player?: Player;
  club?: { name: string };
};
type LiveEvent = {
  id: string;
  type: string;
  minute: number;
  teamSide?: string | null;
  player?: Player | null;
  relatedPlayer?: Player | null;
  description?: string | null;
};
type LiveComment = { id: string; message: string; minute?: number | null; createdAt?: string };
type Match = {
  id: string;
  status: string;
  matchPeriod?: string | null;
  liveBreak?: string | null;
  minute: number;
  clockStartedAt?: string | null;
  stoppageFirstHalf?: number;
  stoppageSecondHalf?: number;
  stoppageExtraFirst?: number;
  stoppageExtraSecond?: number;
  homeScore: number;
  awayScore: number;
  penaltyHomeScore?: number;
  penaltyAwayScore?: number;
  homeClubId: string;
  awayClubId: string;
  homeClub?: { id: string; name: string };
  awayClub?: { id: string; name: string };
  scheduledAt: string;
  venue?: string | null;
  liveStreamUrl?: string | null;
  lineup?: Lineup[];
  events?: LiveEvent[];
  liveComments?: LiveComment[];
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
const key = (id: string) => ['admin', 'live-match', id] as const;
const halfForPeriod = (period?: string | null): 1 | 2 | 3 | 4 | null =>
  period === 'FIRST_HALF'
    ? 1
    : period === 'SECOND_HALF'
      ? 2
      : period === 'EXTRA_FIRST'
        ? 3
        : period === 'EXTRA_SECOND'
          ? 4
          : null;

export function LiveMatchDesk() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'live.manage');
  const canManageMatches = hasPermission(user?.permissions, 'matches.manage');
  const qc = useQueryClient();
  const [teamSide, setTeamSide] = useState<'home' | 'away'>('home');
  const [playerId, setPlayerId] = useState('');
  const [relatedPlayerId, setRelatedPlayerId] = useState('');
  const [eventType, setEventType] = useState<string>('GOAL');
  const [minute, setMinute] = useState('');
  const [description, setDescription] = useState('');
  const [comment, setComment] = useState('');
  const [stream, setStream] = useState<string | null>(null);
  const [stoppage, setStoppage] = useState('3');
  const [homePenaltyPlayer, setHomePenaltyPlayer] = useState('');
  const [awayPenaltyPlayer, setAwayPenaltyPlayer] = useState('');
  const [error, setError] = useState('');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [socketState, setSocketState] = useState<LiveSocketState>('reconnecting');
  const submitGuardRef = useRef(createLiveSingleFlightGuard({ dedupeWindowMs: 1200 }));

  const query = useQuery({
    queryKey: key(id),
    queryFn: () => api<Match>(`/matches/${id}`),
    enabled: !!id,
    refetchInterval: 5000,
  });

  useEffect(() => {
    if (!id) return;
    const handleOnline = () => {
      setIsOnline(true);
      void qc.invalidateQueries({ queryKey: key(id) });
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let cancelled = false;
    let socket: Socket | undefined;
    const invalidateMatch = () => void qc.invalidateQueries({ queryKey: key(id) });
    void (async () => {
      try {
        const { io } = await import('socket.io-client');
        if (cancelled) return;
        const { url, path } = browserRealtimeConfig();
        socket = io(url, {
          path,
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 10000,
        });
        socket.on('connect', () => {
          setSocketState('connected');
          socket?.emit('match:join', { matchId: id });
          invalidateMatch();
        });
        socket.on('disconnect', () => setSocketState('reconnecting'));
        socket.on('connect_error', () => setSocketState('reconnecting'));
        socket.on('match:event', invalidateMatch);
        socket.on('match:score', invalidateMatch);
        socket.on('match:status', invalidateMatch);
        socket.on('match:comment', invalidateMatch);
      } catch {
        if (!cancelled) setSocketState('reconnecting');
      }
    })();

    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (socket) {
        socket.emit('match:leave', { matchId: id });
        socket.disconnect();
      }
    };
  }, [id, qc]);

  const connectionState = deriveLiveConnectionState(isOnline, socketState);
  const match = query.data;
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: key(id) });
    await qc.invalidateQueries({ queryKey: ['admin', 'matches'] });
  };
  const clock = useMutation({
    mutationFn: (path: string) => api(`/live/matches/${id}/${path}`, { method: 'POST' }),
    onSuccess: refresh,
  });
  const addEvent = useMutation({
    mutationFn: (override?: { type: string; teamSide: 'home' | 'away'; playerId: string }) => {
      const payload = buildLiveEventPayload(
        override ?? {
          type: eventType,
          teamSide,
          minute,
          playerId,
          relatedPlayerId,
          description,
        },
      );
      return api(`/live/matches/${id}/events`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: async () => {
      setPlayerId('');
      setRelatedPlayerId('');
      setMinute('');
      setDescription('');
      await refresh();
    },
  });
  const addComment = useMutation({
    mutationFn: () =>
      api(`/live/matches/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ message: comment.trim() }),
      }),
    onSuccess: async () => {
      setComment('');
      await refresh();
    },
  });
  const setStreamMutation = useMutation({
    mutationFn: () =>
      api(`/live/matches/${id}/stream`, {
        method: 'PATCH',
        body: JSON.stringify({ url: stream?.trim() || null }),
      }),
    onSuccess: refresh,
  });
  const setStoppageMutation = useMutation({
    mutationFn: () =>
      api(`/live/matches/${id}/stoppage`, {
        method: 'POST',
        body: JSON.stringify({
          half: halfForPeriod(match?.matchPeriod),
          minutes: Number(stoppage),
        }),
      }),
    onSuccess: refresh,
  });
  const act = async (
    actionKey: string,
    fn: () => Promise<unknown>,
    confirmText?: string,
  ) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setError('');
    try {
      await submitGuardRef.current.run(actionKey, fn);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Akcija nije uspjela.');
    }
  };
  if (!canManage && !canManageMatches)
    return (
      <Card className="mx-auto max-w-2xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Vaša uloga nema pravo upravljanja utakmicama uživo.
        </p>
        <Button
          className="mt-4"
          size="sm"
          variant="outline"
          onClick={() => router.push('/admin/live')}
        >
          Nazad na Live
        </Button>
      </Card>
    );
  if (query.isLoading)
    return (
      <div aria-busy="true" className="mx-auto max-w-7xl animate-pulse space-y-4">
        <div className="h-20 rounded-2xl bg-surface-deep" />
        <div className="h-80 rounded-2xl bg-surface-deep" />
      </div>
    );
  if (query.isError || !match)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <p role="alert" className="text-sm text-danger">
          Utakmica nije pronađena ili nije moguće učitati podatke.
        </p>
        <Button className="mt-3" size="sm" variant="outline" onClick={() => void query.refetch()}>
          Pokušaj ponovo
        </Button>
        <Button
          className="ml-2 mt-3"
          size="sm"
          variant="ghost"
          onClick={() => router.push('/admin/live')}
        >
          Nazad
        </Button>
      </Card>
    );
  const actions = buildLiveActions(match);
  const homePlayers = (match.lineup ?? []).filter((x) => x.clubId === match.homeClubId && x.player);
  const awayPlayers = (match.lineup ?? []).filter((x) => x.clubId === match.awayClubId && x.player);
  const players = teamSide === 'home' ? homePlayers : awayPlayers;
  const half = halfForPeriod(match.matchPeriod);
  const periodLabel = match.matchPeriod?.replaceAll('_', ' ') ?? 'Nije pokrenuto';
  const lastMinute = minute || String(match.minute ?? 0);
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="ghost" onClick={() => router.push('/admin/live')}>
          ← Live
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-bold">
            {match.homeClub?.name ?? 'Domaćin'} – {match.awayClub?.name ?? 'Gost'}
          </h1>
          <p className="text-sm text-text-muted">
            {new Date(match.scheduledAt).toLocaleString('bs-BA')} ·{' '}
            {match.venue || 'Lokacija nije navedena'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              connectionState === 'ONLINE'
                ? 'bg-emerald-500/15 text-emerald-500'
                : connectionState === 'OFFLINE'
                  ? 'bg-danger/15 text-danger'
                  : 'bg-warning/15 text-warning'
            }`}
          >
            {connectionState === 'OFFLINE' ? (
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {connectionState === 'ONLINE'
              ? 'Povezano'
              : connectionState === 'OFFLINE'
                ? 'Van mreže'
                : 'Ponovno povezivanje…'}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${match.status === 'LIVE' ? 'bg-red-500/15 text-red-600' : 'bg-surface-deep text-text-muted'}`}
          >
            {match.status}
            {match.matchPeriod ? ` · ${periodLabel}` : ''}
          </span>
          {canManage && match.status === 'FINISHED' ? (
            <Button
              size="sm"
              variant="outline"
              className="min-h-12"
              onClick={() => router.push(`/admin/matches/${id}/report`)}
            >
              Izvještaj
            </Button>
          ) : null}
        </div>
      </header>
      {error ||
      clock.error ||
      addEvent.error ||
      addComment.error ||
      setStreamMutation.error ||
      setStoppageMutation.error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error ||
            clock.error?.message ||
            addEvent.error?.message ||
            addComment.error?.message ||
            setStreamMutation.error?.message ||
            setStoppageMutation.error?.message}
        </p>
      ) : null}
      <Card className="overflow-hidden bg-gradient-to-r from-slate-950 to-slate-800 p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-300">
              {match.matchPeriod === 'PENALTIES' ? 'Penali' : `Minuta ${match.minute ?? 0}`}
            </p>
            <p className="mt-1 font-display text-4xl font-bold tabular-nums">
              {match.homeScore} : {match.awayScore}
              {match.matchPeriod === 'PENALTIES' ? (
                <span className="ml-2 text-xl text-amber-300">
                  ({match.penaltyHomeScore ?? 0}:{match.penaltyAwayScore ?? 0})
                </span>
              ) : null}
            </p>
            <p className="mt-1 text-sm text-slate-300">
              {match.homeClub?.name} — {match.awayClub?.name}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canManage
              ? actions.map((action) => (
                  <Button
                    key={action.key}
                    size="sm"
                    className="min-h-12 px-4 text-sm font-semibold"
                    variant={action.confirm ? 'danger' : 'default'}
                    disabled={clock.isPending || !isOnline}
                    onClick={() =>
                      void act(
                        `clock:${action.path}`,
                        () => clock.mutateAsync(action.path),
                        action.confirm
                          ? 'Završiti utakmicu? Izvještaj će biti poslan na odobrenje.'
                          : undefined,
                      )
                    }
                  >
                    {action.label}
                  </Button>
                ))
              : null}
          </div>
        </div>
        {canManage && half && match.status === 'LIVE' ? (
          <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-white/15 pt-3">
            <label className="text-xs">
              Nadoknada za poluvrijeme {half}
              <input
                type="number"
                min={1}
                max={15}
                value={stoppage}
                onChange={(e) => setStoppage(e.target.value)}
                className="mt-1 block h-12 w-24 rounded-lg border border-white/20 bg-white/10 px-3 text-white"
              />
            </label>
            <Button
              size="sm"
              variant="outline"
              className="min-h-12 px-4"
              disabled={
                !isOnline ||
                setStoppageMutation.isPending ||
                Number(stoppage) < 1 ||
                Number(stoppage) > 15
              }
              onClick={() =>
                void act(`stoppage:${half}:${stoppage}`, () => setStoppageMutation.mutateAsync())
              }
            >
              Postavi nadoknadu
            </Button>
          </div>
        ) : null}
      </Card>
      {canManage && match.matchPeriod === 'PENALTIES' ? (
        <Card className="space-y-4 border-primary/30 bg-primary/5 p-5">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Izvođenje penala
            </p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums">
              {match.penaltyHomeScore ?? 0} : {match.penaltyAwayScore ?? 0}
            </p>
            <p className="text-sm text-text-muted">
              Regularni rezultat {match.homeScore}:{match.awayScore}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                side: 'home' as const,
                clubId: match.homeClubId,
                name: match.homeClub?.name ?? 'Domaćin',
                player: homePenaltyPlayer,
                set: setHomePenaltyPlayer,
              },
              {
                side: 'away' as const,
                clubId: match.awayClubId,
                name: match.awayClub?.name ?? 'Gost',
                player: awayPenaltyPlayer,
                set: setAwayPenaltyPlayer,
              },
            ].map((team) => {
              const teamPlayers = (match.lineup ?? []).filter(
                (slot) => slot.clubId === team.clubId && slot.player,
              );
              return (
                <div
                  key={team.side}
                  className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-background p-3"
                >
                  <h3 className="text-center text-sm font-semibold">{team.name}</h3>
                  <select
                    aria-label={`Izvođač penala: ${team.name}`}
                    value={team.player}
                    onChange={(event) => team.set(event.target.value)}
                    className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  >
                    <option value="">Odaberi izvođača</option>
                    {teamPlayers.map((slot) => (
                      <option key={slot.playerId} value={slot.playerId}>
                        {slot.player?.firstName} {slot.player?.lastName}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      className="min-h-12"
                      disabled={!team.player || addEvent.isPending || !isOnline}
                      onClick={() =>
                        void act(`penalty:scored:${team.side}:${team.player}`, () =>
                          addEvent.mutateAsync({
                            type: 'PENALTY_SCORED',
                            teamSide: team.side,
                            playerId: team.player,
                          }),
                        )
                      }
                    >
                      Gol
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-12"
                      disabled={!team.player || addEvent.isPending || !isOnline}
                      onClick={() =>
                        void act(`penalty:missed:${team.side}:${team.player}`, () =>
                          addEvent.mutateAsync({
                            type: 'PENALTY_MISSED',
                            teamSide: team.side,
                            playerId: team.player,
                          }),
                        )
                      }
                    >
                      Promašaj
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}
      {canManage ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
          <Card className="space-y-4 p-5">
            <div>
              <h2 className="font-semibold">Novi događaj</h2>
              <p className="text-sm text-text-muted">
                Događaji se odmah odražavaju na semafor i javni live feed.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                Ekipa
                <select
                  value={teamSide}
                  onChange={(e) => {
                    setTeamSide(e.target.value as 'home' | 'away');
                    setPlayerId('');
                    setRelatedPlayerId('');
                  }}
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                >
                  <option value="home">{match.homeClub?.name ?? 'Domaćin'}</option>
                  <option value="away">{match.awayClub?.name ?? 'Gost'}</option>
                </select>
              </label>
              <label className="text-sm">
                Vrsta
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                >
                  {LIVE_EVENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {eventLabel(type)}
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
                  <option value="">Bez igrača</option>
                  {players.map((slot) => (
                    <option key={slot.playerId} value={slot.playerId}>
                      {slot.player?.number ? `#${slot.player.number} ` : ''}
                      {slot.player?.firstName} {slot.player?.lastName}
                    </option>
                  ))}
                </select>
              </label>
              {eventType === 'SUBSTITUTION' ? (
                <label className="text-sm">
                  Drugi igrač (ulazi)
                  <select
                    value={relatedPlayerId}
                    onChange={(e) => setRelatedPlayerId(e.target.value)}
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  >
                    <option value="">Odaberi igrača</option>
                    {players
                      .filter((p) => p.playerId !== playerId)
                      .map((slot) => (
                        <option key={slot.playerId} value={slot.playerId}>
                          {slot.player?.firstName} {slot.player?.lastName}
                        </option>
                      ))}
                  </select>
                </label>
              ) : null}
              <label className="text-sm">
                Minuta (opcionalno)
                <input
                  type="number"
                  min={0}
                  max={130}
                  value={minute}
                  onChange={(e) => setMinute(e.target.value)}
                  placeholder={lastMinute}
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
              </label>
              <label className="text-sm sm:col-span-2">
                Napomena
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={500}
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
              </label>
            </div>
            <Button
              className="min-h-12 w-full text-sm font-semibold sm:w-auto sm:px-6"
              disabled={
                !isOnline ||
                match.status !== 'LIVE' ||
                addEvent.isPending ||
                (eventType !== 'VAR' && !playerId) ||
                (eventType === 'SUBSTITUTION' && !relatedPlayerId)
              }
              onClick={() =>
                void act(
                  `event:${eventType}:${teamSide}:${playerId}:${relatedPlayerId}:${lastMinute}:${description.trim()}`,
                  () => addEvent.mutateAsync(undefined),
                )
              }
            >
              {addEvent.isPending ? 'Slanje…' : 'Dodaj događaj'}
            </Button>
            {match.status !== 'LIVE' ? (
              <p className="text-xs text-text-muted">
                Događaje je moguće dodavati samo dok je utakmica aktivna.
              </p>
            ) : null}
          </Card>
          <Card className="space-y-4 p-5">
            <div>
              <h2 className="font-semibold">Prijenos i komentar</h2>
              <p className="text-sm text-text-muted">
                YouTube link i kratke komentatorske napomene.
              </p>
            </div>
            <label className="block text-sm">
              YouTube prijenos
              <input
                value={stream ?? match.liveStreamUrl ?? ''}
                onChange={(e) => setStream(e.target.value)}
                placeholder="https://youtube.com/watch?v=…"
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            <Button
              size="sm"
              variant="outline"
              className="min-h-12"
              disabled={setStreamMutation.isPending || !isOnline}
              onClick={() => void act(`stream:${stream ?? ''}`, () => setStreamMutation.mutateAsync())}
            >
              {setStreamMutation.isPending ? 'Spremanje…' : 'Sačuvaj link'}
            </Button>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void act(`comment:${comment.trim()}`, () => addComment.mutateAsync());
              }}
            >
              <input
                required
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Napiši komentar…"
                className="min-h-12 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
              <Button
                type="submit"
                size="sm"
                className="min-h-12 px-4"
                disabled={!comment.trim() || addComment.isPending || !isOnline}
              >
                Pošalji
              </Button>
            </form>
            <ul className="max-h-48 space-y-2 overflow-y-auto">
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
                <li className="text-sm text-text-muted">Još nema komentara.</li>
              ) : null}
            </ul>
          </Card>
        </div>
      ) : null}
      {canManageMatches ? <MatchLineupManager key={match.id} match={match} /> : null}
      <Card className="overflow-hidden p-0">
        <header className="border-b border-[var(--border-subtle)] p-4">
          <h2 className="font-semibold">Hronologija utakmice</h2>
        </header>
        <div className="divide-y divide-[var(--border-subtle)]">
          {[...(match.events ?? [])]
            .sort((a, b) => a.minute - b.minute)
            .map((e) => (
              <div key={e.id} className="flex items-start gap-3 p-3 text-sm">
                <span className="w-10 shrink-0 font-semibold text-primary">{e.minute}&apos;</span>
                <div>
                  <p className="font-medium">
                    {eventLabel(e.type)}
                    {e.teamSide
                      ? ` · ${e.teamSide === 'home' ? match.homeClub?.name : match.awayClub?.name}`
                      : ''}
                  </p>
                  <p className="text-xs text-text-muted">
                    {e.player ? `${e.player.firstName} ${e.player.lastName}` : ''}
                    {e.relatedPlayer
                      ? ` → ${e.relatedPlayer.firstName} ${e.relatedPlayer.lastName}`
                      : ''}
                    {e.description ? ` · ${e.description}` : ''}
                  </p>
                </div>
              </div>
            ))}
          {!match.events?.length ? (
            <p className="p-5 text-center text-sm text-text-muted">
              Još nema zabilježenih događaja.
            </p>
          ) : null}
        </div>
      </Card>
    </main>
  );
}
