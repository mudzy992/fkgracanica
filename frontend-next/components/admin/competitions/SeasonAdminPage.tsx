'use client';

import Link from 'next/link';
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
  CompetitionRecord,
  SeasonEdition,
} from '../../../lib/competition-admin-model';
import { EditionDialog } from './CompetitionsDialogs';
import { api, ErrorBox, LoadingRows, ROOT, type Mode } from './competitions-shared';

export function SeasonAdminPage() {
  const params = useParams<{ id: string }>();
  const seasonId = params.id;
  const router = useRouter();
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'competitions.manage');
  const canRead = canManage || hasPermission(user?.permissions, 'matches.manage');
  const qc = useQueryClient();
  const [mode, setMode] = useState<Mode>(null);
  const [selected, setSelected] = useState<SeasonEdition | null>(null);
  const [error, setError] = useState('');
  const season = useQuery({
    queryKey: [...ROOT, 'season', seasonId],
    enabled: canRead,
    queryFn: () => api<CalendarSeason>(`/seasons/${seasonId}`),
  });
  const editions = useQuery({
    queryKey: [...ROOT, 'season', seasonId, 'editions'],
    enabled: canRead,
    queryFn: () => api<SeasonEdition[]>(`/seasons/${seasonId}/competitions`),
  });
  const catalog = useQuery({
    queryKey: [...ROOT, 'catalog'],
    queryFn: () => api<CompetitionRecord[]>('/competitions'),
  });
  const clubs = useQuery({
    queryKey: [...ROOT, 'clubs'],
    queryFn: () => api<ClubOption[]>('/clubs'),
  });
  const invalidate = async () => {
    await qc.invalidateQueries({ queryKey: [...ROOT, 'season', seasonId] });
    await qc.invalidateQueries({ queryKey: [...ROOT, 'seasons'] });
    await qc.invalidateQueries({ queryKey: [...ROOT, 'season', seasonId, 'editions'] });
  };
  const saveEdition = useMutation({
    mutationFn: (body: {
      id?: string;
      competitionId?: string;
      name?: string;
      isLeague?: boolean;
      clubIds: string[];
    }) =>
      api(`/seasons/${seasonId}/competitions${body.id ? `/${body.id}` : ''}`, {
        method: body.id ? 'PATCH' : 'POST',
        body: JSON.stringify(
          body.id
            ? { clubIds: body.clubIds }
            : {
                competitionId: body.competitionId,
                name: body.name,
                isLeague: body.isLeague,
                clubIds: body.clubIds,
              },
        ),
      }),
    onSuccess: async () => {
      setMode(null);
      setError('');
      await invalidate();
    },
  });
  const removeEdition = useMutation({
    mutationFn: (id: string) =>
      api(`/seasons/${seasonId}/competitions/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });
  if (!canRead)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-semibold">Pristup nije dozvoljen</h1>
      </Card>
    );
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="ghost" onClick={() => router.push('/admin/takmicenja')}>
          ← Takmičenja
        </Button>
        <div className="flex-1">
          <h1 className="font-display text-2xl font-bold">{season.data?.name ?? 'Sezona'}</h1>
          <p className="text-sm text-text-muted">
            {season.data
              ? `${season.data.yearStart}–${season.data.yearEnd}`
              : 'Pregled kalendara i izdanja'}
          </p>
        </div>
        {canManage && (
          <Button
            size="sm"
            onClick={() => {
              setSelected(null);
              setMode('edition');
            }}
          >
            + Dodaj takmičenje
          </Button>
        )}
      </header>
      {error || saveEdition.error || removeEdition.error ? (
        <ErrorBox>{error || saveEdition.error?.message || removeEdition.error?.message}</ErrorBox>
      ) : null}
      {season.isError ? (
        <Card className="p-5">
          <ErrorBox>Sezona nije učitana. Provjerite ID ili pokušajte ponovo.</ErrorBox>
          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            onClick={() => void season.refetch()}
          >
            Pokušaj ponovo
          </Button>
        </Card>
      ) : season.isLoading ? (
        <LoadingRows />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th className="p-3">Takmičenje</th>
                  <th className="p-3">Tip</th>
                  <th className="p-3">Klubovi</th>
                  <th className="p-3 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {(editions.data ?? []).map((ed) => (
                  <tr key={ed.id}>
                    <td className="p-3 font-medium">{ed.competition?.name ?? 'Takmičenje'}</td>
                    <td className="p-3">{ed.competition?.isLeague ? 'Liga' : 'Kup / drugo'}</td>
                    <td className="p-3">{ed.participants?.length ?? 0}</td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/sezone/${seasonId}/takmicenja/${ed.id}`}
                          className="inline-flex min-h-9 items-center rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                        >
                          Kola i utakmice
                        </Link>
                        {canManage && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelected(ed);
                                setMode('edition');
                              }}
                            >
                              Učesnici
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Ukloniti ${ed.competition?.name ?? 'takmičenje'} iz sezone?`,
                                  )
                                )
                                  void removeEdition.mutateAsync(ed.id);
                              }}
                            >
                              Ukloni
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!editions.data?.length && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-text-muted">
                      U ovoj sezoni nema dodanih takmičenja.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {mode === 'edition' ? (
        <EditionDialog
          initial={selected}
          catalog={catalog.data ?? []}
          clubs={clubs.data ?? []}
          pending={saveEdition.isPending}
          onClose={() => setMode(null)}
          onSave={(body) => saveEdition.mutate(body)}
        />
      ) : null}
    </main>
  );
}
