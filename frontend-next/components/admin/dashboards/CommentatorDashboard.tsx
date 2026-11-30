'use client';

import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Play, Radio, RefreshCw } from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { hasPermission } from '../../../lib/permissions';
import { Button } from '../../ui/button';
import { buttonVariants } from '../../ui/button-variants';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Skeleton } from '../../ui/skeleton';

type MatchItem = {
  id: string;
  status: string;
  homeScore?: number | null;
  awayScore?: number | null;
  minute?: number | null;
  scheduledAt?: string | null;
  venue?: string | null;
  homeClub?: { name?: string | null } | null;
  awayClub?: { name?: string | null } | null;
  round?: { name?: string | null } | null;
};

export function CommentatorDashboard({
  email,
  permissions,
}: {
  email: string;
  permissions: readonly string[];
}) {
  const queryClient = useQueryClient();
  const canLive = hasPermission(permissions, 'live.manage');

  const matchesQuery = useQuery<MatchItem[]>({
    queryKey: ['admin', 'commentator', 'matches'],
    queryFn: () => apiFetch('/matches'),
    refetchInterval: 15_000,
  });

  const startMatch = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/live/matches/${id}/start`, { method: 'POST' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'commentator', 'matches'] });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'matches'] });
    },
  });

  const matches = matchesQuery.data ?? [];
  const activeMatches = matches.filter((m) => m.status === 'LIVE' || m.status === 'HALFTIME');
  const scheduledMatches = matches.filter((m) => m.status === 'SCHEDULED').slice(0, 8);
  const finishedMatches = matches.filter((m) => m.status === 'FINISHED').slice(0, 6);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-text">Matchday Live Desk</h1>
          <p className="mt-1 truncate text-sm text-text-muted">Komentator · {email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/live"
            className={`${buttonVariants({ size: 'sm', variant: 'outline' })} min-h-12 px-4`}
          >
            Svi mečevi
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="min-h-12 px-4"
            onClick={() => void matchesQuery.refetch()}
            disabled={matchesQuery.isFetching}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Osvježi
          </Button>
        </div>
      </header>

      {startMatch.error ? (
        <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          {startMatch.error instanceof Error
            ? startMatch.error.message
            : 'Pokretanje utakmice nije uspjelo.'}
        </p>
      ) : null}

      {matchesQuery.isLoading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : matchesQuery.isError ? (
        <Card className="p-6 text-center">
          <p role="alert" className="text-sm text-danger">
            Greška pri učitavanju rasporeda utakmica.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 min-h-12"
            onClick={() => void matchesQuery.refetch()}
          >
            Pokušaj ponovo
          </Button>
        </Card>
      ) : (
        <>
          <section aria-label="Aktivne utakmice uživo" className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-text-muted">
              Aktivno uživo ({activeMatches.length})
            </h2>
            {activeMatches.length === 0 ? (
              <Card className="p-5 text-sm text-text-muted">
                Trenutno nema aktivnih utakmica uživo. Pokrenite zakazanu utakmicu ispod.
              </Card>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {activeMatches.map((match) => (
                  <Card
                    key={match.id}
                    className="border-danger/30 bg-gradient-to-br from-surface to-surface-deep p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-danger/15 px-2.5 py-1 text-xs font-semibold text-danger">
                          <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                          {match.status === 'HALFTIME' ? 'POLUVRIJEME' : `UŽIVO · ${match.minute ?? 0}'`}
                        </span>
                        <h3 className="mt-2 font-display text-xl font-bold text-text">
                          {match.homeClub?.name ?? 'Domaćin'} {match.homeScore ?? 0} :{' '}
                          {match.awayScore ?? 0} {match.awayClub?.name ?? 'Gost'}
                        </h3>
                        <p className="mt-1 text-xs text-text-muted">
                          {match.round?.name ?? 'Utakmica'}
                          {match.venue ? ` · ${match.venue}` : ''}
                        </p>
                      </div>
                      <Link
                        href={`/admin/live/${match.id}`}
                        className={`${buttonVariants({ size: 'sm' })} min-h-12 px-5 text-sm font-semibold`}
                      >
                        Otvori konzolu
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section aria-label="Zakazane utakmice">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Zakazane utakmice</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-[var(--border-subtle)] p-0">
                {scheduledMatches.length === 0 ? (
                  <p className="p-5 text-sm text-text-muted">Nema zakazanih utakmica.</p>
                ) : (
                  scheduledMatches.map((match) => (
                    <div
                      key={match.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-text">
                          {match.homeClub?.name ?? 'Domaćin'} – {match.awayClub?.name ?? 'Gost'}
                        </p>
                        <p className="text-xs text-text-muted">
                          {match.scheduledAt
                            ? new Date(match.scheduledAt).toLocaleString('bs-BA')
                            : 'Termin nije unesen'}
                          {match.round?.name ? ` · ${match.round.name}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/admin/live/${match.id}`}
                          className={`${buttonVariants({ size: 'sm', variant: 'outline' })} min-h-12 px-4`}
                        >
                          Priprema / sastav
                        </Link>
                        {canLive ? (
                          <Button
                            size="sm"
                            variant="premium"
                            className="min-h-12 px-4"
                            disabled={startMatch.isPending}
                            onClick={() => startMatch.mutate(match.id)}
                          >
                            <Play className="h-4 w-4" aria-hidden="true" />
                            Započni
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </section>

          {finishedMatches.length > 0 ? (
            <section aria-label="Nedavno završene utakmice">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Nedavno završene (izvještaji)</CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-[var(--border-subtle)] p-0">
                  {finishedMatches.map((match) => (
                    <div
                      key={match.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4"
                    >
                      <div>
                        <p className="font-medium text-text">
                          {match.homeClub?.name ?? 'Domaćin'} {match.homeScore ?? 0}:
                          {match.awayScore ?? 0} {match.awayClub?.name ?? 'Gost'}
                        </p>
                        <p className="text-xs text-text-muted">
                          {match.scheduledAt
                            ? new Date(match.scheduledAt).toLocaleDateString('bs-BA')
                            : ''}
                        </p>
                      </div>
                      <Link
                        href={`/admin/matches/${match.id}/report`}
                        className={`${buttonVariants({ size: 'sm', variant: 'outline' })} min-h-12 px-4`}
                      >
                        <FileText className="h-4 w-4" aria-hidden="true" />
                        Izvještaj
                      </Link>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
