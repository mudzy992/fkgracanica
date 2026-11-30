'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import type {
  CalendarSeason,
  ClubOption,
  SeasonEdition,
} from '../../../lib/competition-admin-model';
import { MatchDialog, RoundDialog } from './CompetitionsDialogs';
import {
  api,
  Dialog,
  ErrorBox,
  LoadingRows,
  ROOT,
  type MatchRecord,
  type Round,
} from './competitions-shared';

export function EditionAdminPage() {
  const params = useParams<{ id: string; editionId: string }>();
  const seasonId = params.id;
  const editionId = params.editionId;
  const router = useRouter();
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'competitions.manage');
  const canManageMatches = hasPermission(user?.permissions, 'matches.manage');
  const canRead = canManage || canManageMatches;
  const qc = useQueryClient();
  const [roundId, setRoundId] = useState('');
  const [mode, setMode] = useState<'round' | 'match' | null>(null);
  const [editingRound, setEditingRound] = useState<Round | null>(null);
  const [editingMatch, setEditingMatch] = useState<MatchRecord | null>(null);
  const [error, setError] = useState('');
  const [impact, setImpact] = useState<{ round: Round; data: Record<string, number> } | null>(null);
  const season = useQuery({
    queryKey: [...ROOT, 'season', seasonId],
    queryFn: () => api<CalendarSeason>(`/seasons/${seasonId}`),
    enabled: canRead,
  });
  const editions = useQuery({
    queryKey: [...ROOT, 'season', seasonId, 'editions'],
    queryFn: () => api<SeasonEdition[]>(`/seasons/${seasonId}/competitions`),
    enabled: canRead,
  });
  const edition = editions.data?.find((e) => e.id === editionId);
  const rounds = useQuery({
    queryKey: [...ROOT, 'edition', editionId, 'rounds'],
    queryFn: () => api<Round[]>(`/rounds?seasonId=${encodeURIComponent(editionId)}`),
    enabled: canRead,
  });
  const matches = useQuery({
    queryKey: [...ROOT, 'edition', editionId, 'matches', roundId],
    queryFn: () =>
      api<MatchRecord[]>(
        `/matches?seasonId=${encodeURIComponent(editionId)}&roundId=${encodeURIComponent(roundId)}`,
      ),
    enabled: canRead && !!roundId,
  });
  const clubs = useQuery({
    queryKey: [...ROOT, 'clubs'],
    queryFn: () => api<ClubOption[]>('/clubs'),
    enabled: canRead,
  });
  const invalidate = async () => {
    await qc.invalidateQueries({ queryKey: [...ROOT, 'edition', editionId, 'rounds'] });
    await qc.invalidateQueries({ queryKey: [...ROOT, 'edition', editionId, 'matches'] });
  };
  const saveRound = useMutation({
    mutationFn: (body: {
      id?: string;
      number: number;
      name?: string;
      startsAt?: string;
      endsAt?: string;
    }) =>
      api(`/rounds${body.id ? `/${body.id}` : ''}`, {
        method: body.id ? 'PATCH' : 'POST',
        body: JSON.stringify(
          body.id
            ? {
                number: body.number,
                name: body.name,
                startsAt: body.startsAt || null,
                endsAt: body.endsAt || null,
              }
            : {
                seasonId: editionId,
                number: body.number,
                name: body.name,
                startsAt: body.startsAt || undefined,
                endsAt: body.endsAt || undefined,
              },
        ),
      }),
    onSuccess: async () => {
      setMode(null);
      setError('');
      await invalidate();
    },
  });
  const deleteRound = useMutation({
    mutationFn: ({ id, cascade }: { id: string; cascade: boolean }) =>
      api(`/rounds/${id}${cascade ? '?cascade=true' : ''}`, { method: 'DELETE' }),
    onSuccess: async (_, variables) => {
      if (roundId === variables.id) setRoundId('');
      await invalidate();
    },
  });
  const saveMatch = useMutation({
    mutationFn: (body: {
      id?: string;
      homeClubId: string;
      awayClubId: string;
      venue: string;
      scheduledAt: string;
      homeScore: number;
      awayScore: number;
      status: string;
    }) =>
      api(`/matches${body.id ? `/${body.id}` : ''}`, {
        method: body.id ? 'PATCH' : 'POST',
        body: JSON.stringify(
          body.id
            ? {
                homeClubId: body.homeClubId,
                awayClubId: body.awayClubId,
                venue: body.venue || null,
                scheduledAt: body.scheduledAt,
                roundId,
                ...(body.status === 'FINISHED'
                  ? { status: body.status, homeScore: body.homeScore, awayScore: body.awayScore }
                  : {}),
              }
            : {
                seasonId: editionId,
                roundId,
                homeClubId: body.homeClubId,
                awayClubId: body.awayClubId,
                venue: body.venue || null,
                scheduledAt: body.scheduledAt,
                status: body.status,
                ...(body.status === 'FINISHED'
                  ? { homeScore: body.homeScore, awayScore: body.awayScore }
                  : {}),
              },
        ),
      }),
    onSuccess: async () => {
      setMode(null);
      setError('');
      await invalidate();
    },
  });
  const deleteMatch = useMutation({
    mutationFn: (id: string) => api(`/matches/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });
  const act = async (fn: () => Promise<unknown>) => {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Akcija nije uspjela.');
    }
  };
  if (!canRead)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-semibold">Pristup nije dozvoljen</h1>
      </Card>
    );
  const current = rounds.data?.find((r) => r.id === roundId);
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="ghost" onClick={() => router.push(`/admin/sezone/${seasonId}`)}>
          ← {season.data?.name ?? 'Sezona'}
        </Button>
        <div className="flex-1">
          <h1 className="font-display text-2xl font-bold">
            {edition?.competition?.name ?? 'Takmičenje'}
          </h1>
          <p className="text-sm text-text-muted">
            Kola, rasporedi i utakmice · {season.data?.name}
          </p>
        </div>
        {canManage && (
          <Button
            size="sm"
            onClick={() => {
              setEditingRound(null);
              setMode('round');
            }}
          >
            + Novo kolo
          </Button>
        )}
      </header>
      {error || saveRound.error || deleteRound.error || saveMatch.error || deleteMatch.error ? (
        <ErrorBox>
          {error ||
            saveRound.error?.message ||
            deleteRound.error?.message ||
            saveMatch.error?.message ||
            deleteMatch.error?.message}
        </ErrorBox>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-[minmax(16rem,0.8fr)_minmax(0,1.4fr)]">
        <Card className="overflow-hidden">
          <header className="border-b border-[var(--border-subtle)] p-4">
            <h2 className="font-semibold">Kola</h2>
          </header>
          {rounds.isLoading ? (
            <LoadingRows />
          ) : rounds.isError ? (
            <ErrorBox>Kola nisu učitana.</ErrorBox>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {(rounds.data ?? []).map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center gap-2 p-3 ${r.id === roundId ? 'bg-primary/5' : ''}`}
                >
                  <button className="min-w-0 flex-1 text-left" onClick={() => setRoundId(r.id)}>
                    <span className="block truncate text-sm font-medium">
                      {r.name || `Kolo ${r.number}`}
                    </span>
                    <span className="text-xs text-text-muted">
                      {r._count?.matches ?? 0} utakmica
                    </span>
                  </button>
                  {canManage && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingRound(r);
                          setMode('round');
                        }}
                      >
                        Uredi
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void act(async () => {
                            if ((r._count?.matches ?? 0) > 0) {
                              const data = await api<Record<string, number>>(
                                `/rounds/${r.id}/delete-impact`,
                              );
                              setImpact({ round: r, data });
                              return;
                            }
                            if (window.confirm(`Obrisati ${r.name || `Kolo ${r.number}`}?`))
                              await deleteRound.mutateAsync({ id: r.id, cascade: false });
                          })
                        }
                      >
                        Obriši
                      </Button>
                    </>
                  )}
                </div>
              ))}
              {!rounds.data?.length && (
                <p className="p-5 text-sm text-text-muted">Nema kola u ovom izdanju.</p>
              )}
            </div>
          )}
        </Card>
        <Card className="overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] p-4">
            <div>
              <h2 className="font-semibold">
                {current?.name ?? (current ? `Kolo ${current.number}` : 'Utakmice')}
              </h2>
              <p className="text-xs text-text-muted">
                {current ? 'Raspored odabranog kola' : 'Odaberi kolo za pregled utakmica'}
              </p>
            </div>
            {canManageMatches && current && (
              <Button
                size="sm"
                onClick={() => {
                  setEditingMatch(null);
                  setMode('match');
                }}
              >
                + Utakmica
              </Button>
            )}
          </header>
          {!roundId ? (
            <p className="p-8 text-center text-sm text-text-muted">
              Odaberite kolo s lijeve strane.
            </p>
          ) : matches.isLoading ? (
            <LoadingRows />
          ) : matches.isError ? (
            <ErrorBox>Utakmice nisu učitane.</ErrorBox>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {(matches.data ?? []).map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium">
                      {m.homeClub?.name ?? 'Domaćin'} {m.homeScore}–{m.awayScore}{' '}
                      {m.awayClub?.name ?? 'Gost'}
                    </p>
                    <p className="text-sm text-text-muted">
                      {new Date(m.scheduledAt).toLocaleString('bs-BA')} · {m.status}{' '}
                      {m.venue ? `· ${m.venue}` : ''}
                    </p>
                  </div>
                  {canManageMatches && m.status === 'SCHEDULED' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingMatch(m);
                          setMode('match');
                        }}
                      >
                        Uredi
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (window.confirm('Obrisati utakmicu?'))
                            void act(() => deleteMatch.mutateAsync(m.id));
                        }}
                      >
                        Obriši
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {!matches.data?.length && (
                <p className="p-8 text-center text-sm text-text-muted">
                  Nema utakmica u ovom kolu.
                </p>
              )}
            </div>
          )}
        </Card>
      </div>
      {mode === 'round' ? (
        <RoundDialog
          initial={editingRound}
          pending={saveRound.isPending}
          onClose={() => setMode(null)}
          onSave={(body) => saveRound.mutate(body)}
        />
      ) : null}
      {mode === 'match' ? (
        <MatchDialog
          initial={editingMatch}
          clubs={clubs.data ?? []}
          pending={saveMatch.isPending}
          onClose={() => setMode(null)}
          onSave={(body) => saveMatch.mutate(body)}
        />
      ) : null}
      {impact ? (
        <Dialog title="Potvrda kaskadnog brisanja" close={() => setImpact(null)}>
          <p className="mb-3 text-sm">Brisanje kola ukloniće i povezane podatke:</p>
          <ul className="mb-4 list-inside list-disc text-sm">
            {Object.entries(impact.data).map(([k, v]) => (
              <li key={k}>
                {k.replace(/Count$/, '')}: {v}
              </li>
            ))}
          </ul>
          <p className="mb-4 text-sm text-danger">
            Ova radnja je trajna i uklanja sve utakmice u kolu.
          </p>
          <Button
            variant="danger"
            disabled={deleteRound.isPending}
            onClick={() =>
              void act(async () => {
                await deleteRound.mutateAsync({ id: impact.round.id, cascade: true });
                setImpact(null);
              })
            }
          >
            Obriši kolo i povezane podatke
          </Button>
        </Dialog>
      ) : null}
    </main>
  );
}
