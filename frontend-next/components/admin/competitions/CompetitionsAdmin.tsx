'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import type { CalendarSeason, CompetitionRecord } from '../../../lib/competition-admin-model';
import { EntityDialog, SeasonDialog } from './CompetitionsDialogs';
import { api, ErrorBox, LoadingRows, ROOT, type Mode } from './competitions-shared';

export { SeasonAdminPage } from './SeasonAdminPage';
export { EditionAdminPage } from './EditionAdminPage';

export function CompetitionsAdminPage() {
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'competitions.manage');
  const canRead = canManage || hasPermission(user?.permissions, 'matches.manage');
  const qc = useQueryClient();
  const [mode, setMode] = useState<Mode>(null);
  const [editing, setEditing] = useState<CompetitionRecord | CalendarSeason | null>(null);
  const [error, setError] = useState('');
  const competitions = useQuery({
    queryKey: [...ROOT, 'catalog'],
    enabled: canRead,
    queryFn: () => api<CompetitionRecord[]>('/competitions'),
  });
  const seasons = useQuery({
    queryKey: [...ROOT, 'seasons'],
    enabled: canRead,
    queryFn: () => api<CalendarSeason[]>('/seasons'),
  });
  const invalidate = async () => {
    await qc.invalidateQueries({ queryKey: ROOT });
  };
  const saveCompetition = useMutation({
    mutationFn: (body: { id?: string; name: string; isLeague: boolean }) =>
      api(`/competitions${body.id ? `/${body.id}` : ''}`, {
        method: body.id ? 'PATCH' : 'POST',
        body: JSON.stringify({ name: body.name, isLeague: body.isLeague }),
      }),
    onSuccess: async () => {
      setMode(null);
      setError('');
      await invalidate();
    },
  });
  const saveSeason = useMutation({
    mutationFn: (body: {
      id?: string;
      name: string;
      yearStart: number;
      yearEnd: number;
      isActive: boolean;
    }) =>
      api(`/seasons${body.id ? `/${body.id}` : ''}`, {
        method: body.id ? 'PATCH' : 'POST',
        body: JSON.stringify({
          name: body.name,
          yearStart: body.yearStart,
          yearEnd: body.yearEnd,
          isActive: body.isActive,
        }),
      }),
    onSuccess: async () => {
      setMode(null);
      setError('');
      await invalidate();
    },
  });
  const remove = useMutation({
    mutationFn: ({ type, id }: { type: 'competitions' | 'seasons'; id: string }) =>
      api(`/${type}/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });
  const open = (next: Mode, item: CompetitionRecord | CalendarSeason | null = null) => {
    setError('');
    setEditing(item);
    setMode(next);
  };
  const action = async (fn: () => Promise<unknown>) => {
    setError('');
    try {
      await fn();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Akcija nije uspjela.');
    }
  };
  if (!canRead)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Potrebna je dozvola competitions.manage ili matches.manage.
        </p>
      </Card>
    );
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Takmičenja i sezone</h1>
          <p className="mt-1 text-sm text-text-muted">
            Kalendar, katalog takmičenja i upravljanje izdanjima.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void competitions.refetch();
              void seasons.refetch();
            }}
          >
            Osvježi
          </Button>
          {canManage && (
            <>
              <Button size="sm" variant="outline" onClick={() => open('competition')}>
                + Takmičenje
              </Button>
              <Button size="sm" onClick={() => open('season')}>
                + Sezona
              </Button>
            </>
          )}
        </div>
      </header>
      {error || saveCompetition.error || saveSeason.error || remove.error ? (
        <ErrorBox>
          {error ||
            saveCompetition.error?.message ||
            saveSeason.error?.message ||
            remove.error?.message}
        </ErrorBox>
      ) : null}
      <Card className="overflow-hidden">
        <header className="border-b border-[var(--border-subtle)] p-4">
          <h2 className="font-semibold">Sezone</h2>
          <p className="text-sm text-text-muted">
            Otvori sezonu da upravljaš takmičenjima, učesnicima, kolima i utakmicama.
          </p>
        </header>
        {seasons.isLoading ? (
          <LoadingRows />
        ) : seasons.isError ? (
          <ErrorBox>
            Sezone nisu učitane.{' '}
            <button className="underline" onClick={() => void seasons.refetch()}>
              Pokušaj ponovo
            </button>
          </ErrorBox>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th className="p-3">Naziv</th>
                  <th className="p-3">Period</th>
                  <th className="p-3">Takmičenja</th>
                  <th className="p-3">Aktivna</th>
                  <th className="p-3 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {(seasons.data ?? []).map((season) => (
                  <tr key={season.id}>
                    <td className="p-3 font-medium">{season.name}</td>
                    <td className="p-3">
                      {season.yearStart}–{season.yearEnd}
                    </td>
                    <td className="p-3">{season.competitions?.length ?? 0}</td>
                    <td className="p-3">{season.isActive ? 'Da' : 'Ne'}</td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          className="inline-flex min-h-9 items-center rounded-xl border border-[var(--border-subtle)] px-3 text-xs hover:bg-surface"
                          href={`/admin/sezone/${season.id}`}
                        >
                          Otvori
                        </Link>
                        {canManage && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => open('season', season)}
                            >
                              Uredi
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={remove.isPending}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Obrisati sezonu „${season.name}” i sva povezana izdanja?`,
                                  )
                                )
                                  void action(() =>
                                    remove.mutateAsync({ type: 'seasons', id: season.id }),
                                  );
                              }}
                            >
                              Obriši
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!seasons.data?.length && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-text-muted">
                      Nema sezona.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card className="overflow-hidden">
        <header className="border-b border-[var(--border-subtle)] p-4">
          <h2 className="font-semibold">Katalog takmičenja</h2>
        </header>
        {competitions.isLoading ? (
          <LoadingRows />
        ) : competitions.isError ? (
          <ErrorBox>
            Katalog nije učitan.{' '}
            <button className="underline" onClick={() => void competitions.refetch()}>
              Pokušaj ponovo
            </button>
          </ErrorBox>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th className="p-3">Naziv</th>
                  <th className="p-3">Slug</th>
                  <th className="p-3">Tip</th>
                  <th className="p-3 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {(competitions.data ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="p-3 font-medium">{item.name}</td>
                    <td className="p-3 text-text-muted">{item.slug}</td>
                    <td className="p-3">{item.isLeague ? 'Liga' : 'Kup / drugo'}</td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        {canManage && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => open('competition', item)}
                            >
                              Uredi
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                if (window.confirm(`Obrisati takmičenje „${item.name}”?`))
                                  void action(() =>
                                    remove.mutateAsync({ type: 'competitions', id: item.id }),
                                  );
                              }}
                            >
                              Obriši
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!competitions.data?.length && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-text-muted">
                      Nema takmičenja.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {mode === 'competition' ? (
        <EntityDialog
          title={editing ? 'Uredi takmičenje' : 'Novo takmičenje'}
          initial={editing as CompetitionRecord | null}
          pending={saveCompetition.isPending}
          onClose={() => setMode(null)}
          onSave={(body) => saveCompetition.mutate(body)}
        />
      ) : null}
      {mode === 'season' ? (
        <SeasonDialog
          initial={editing as CalendarSeason | null}
          pending={saveSeason.isPending}
          onClose={() => setMode(null)}
          onSave={(body) => saveSeason.mutate(body)}
        />
      ) : null}
    </main>
  );
}
