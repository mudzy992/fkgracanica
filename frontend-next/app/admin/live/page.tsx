'use client';

import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getApiUrl } from '../../../lib/media';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Skeleton } from '../../../components/ui/skeleton';

type Match = {
  id: string;
  homeClub?: { name: string };
  awayClub?: { name: string };
  status: string;
  homeScore?: number;
  awayScore?: number;
  scheduledAt?: string;
  round?: { name: string };
  season?: { competition?: { name?: string } };
};
async function read<T>(path: string): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    headers: getAuthHeader(),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  return response.json() as Promise<T>;
}

export default function LiveAdminPage() {
  const { user } = useAuth();
  const canLive = hasPermission(user?.permissions, 'live.manage');
  const canMatches = hasPermission(user?.permissions, 'matches.manage');
  const canApprove = hasPermission(user?.permissions, 'live.approve');
  const canRead = canLive || canMatches || canApprove;
  const qc = useQueryClient();
  const matchesQuery = useQuery({
    queryKey: ['admin', 'matches'],
    queryFn: () => read<Match[]>('/matches'),
    enabled: canRead,
  });
  const pendingQuery = useQuery({
    queryKey: ['admin', 'live-pending'],
    queryFn: () => read<Match[]>('/live/pending'),
    enabled: canApprove,
  });
  const invalidate = async () => {
    await qc.invalidateQueries({ queryKey: ['admin', 'matches'] });
    await qc.invalidateQueries({ queryKey: ['admin', 'live-pending'] });
  };
  const start = useMutation({
    mutationFn: (id: string) =>
      fetch(`${getApiUrl()}/live/matches/${id}/start`, {
        method: 'POST',
        headers: getAuthHeader(),
      }).then(async (response) => {
        if (!response.ok)
          throw new Error(await response.text().catch(() => `Greška ${response.status}`));
        return response.json();
      }),
    onSuccess: invalidate,
  });
  const approve = useMutation({
    mutationFn: (id: string) =>
      fetch(`${getApiUrl()}/live/matches/${id}/approve`, {
        method: 'POST',
        headers: getAuthHeader(),
      }).then(async (response) => {
        if (!response.ok)
          throw new Error(await response.text().catch(() => `Greška ${response.status}`));
        return response.json();
      }),
    onSuccess: invalidate,
  });
  if (!canRead)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Potrebna je dozvola live.manage, live.approve ili matches.manage.
        </p>
      </Card>
    );
  return (
    <main className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Live centar</h1>
          <p className="mt-1 text-sm text-text-muted">
            Komentatorski pult, semafor i odobravanje izvještaja.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void matchesQuery.refetch();
            if (canApprove) void pendingQuery.refetch();
          }}
          disabled={matchesQuery.isFetching || pendingQuery.isFetching}
        >
          Osvježi
        </Button>
      </header>
      {start.error || approve.error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {start.error?.message || approve.error?.message}
        </p>
      ) : null}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="text-base">Utakmice</CardTitle>
        </CardHeader>
        <CardContent className="pt-0 text-sm text-text-muted">
          {canLive
            ? 'Odaberi utakmicu za komentatorski pult ili pokreni zakazani meč.'
            : 'Pregled mečeva; upravljanje zahtijeva live.manage.'}
        </CardContent>
        {matchesQuery.isLoading ? (
          <div aria-busy="true" className="space-y-3 p-4">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : matchesQuery.isError ? (
          <div role="alert" className="p-5 text-sm text-danger">
            Utakmice nisu učitane.{' '}
            <button className="underline" onClick={() => void matchesQuery.refetch()}>
              Pokušaj ponovo
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {(matchesQuery.data ?? []).slice(0, 30).map((match) => (
              <article
                key={match.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <h2 className="font-semibold">
                    {match.homeClub?.name ?? '—'} {match.homeScore ?? 0}:{match.awayScore ?? 0}{' '}
                    {match.awayClub?.name ?? '—'}
                  </h2>
                  <p className="text-xs text-text-muted">
                    {match.round?.name ?? 'Utakmica'} ·{' '}
                    {match.scheduledAt ? new Date(match.scheduledAt).toLocaleString('bs-BA') : ''} ·{' '}
                    {match.status}
                  </p>
                </div>
                <div className="flex gap-2">
                  {canLive ? (
                    <>
                      <Link
                        href={`/admin/live/${match.id}`}
                        className="inline-flex min-h-9 items-center rounded-xl border border-[var(--border-subtle)] px-3 text-xs hover:bg-surface"
                      >
                        Komentatorski pult
                      </Link>
                      <Button
                        size="sm"
                        variant="premium"
                        disabled={match.status !== 'SCHEDULED' || start.isPending}
                        onClick={() => start.mutate(match.id)}
                      >
                        {start.isPending ? 'Pokretanje…' : 'Započni'}
                      </Button>
                    </>
                  ) : null}
                </div>
              </article>
            ))}
            {!matchesQuery.data?.length ? (
              <p className="p-8 text-center text-sm text-text-muted">Nema utakmica.</p>
            ) : null}
          </div>
        )}
      </Card>
      {canApprove ? (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">Izvještaji na čekanju</CardTitle>
          </CardHeader>
          {pendingQuery.isLoading ? (
            <div aria-busy="true" className="p-4">
              <Skeleton className="h-16" />
            </div>
          ) : pendingQuery.isError ? (
            <div role="alert" className="p-4 text-sm text-danger">
              Red za odobravanje nije učitan.{' '}
              <button className="underline" onClick={() => void pendingQuery.refetch()}>
                Pokušaj ponovo
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {(pendingQuery.data ?? []).map((match) => (
                <article
                  key={match.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <h2 className="font-semibold">
                      {match.homeClub?.name} {match.homeScore ?? 0}:{match.awayScore ?? 0}{' '}
                      {match.awayClub?.name}
                    </h2>
                    <p className="text-xs text-text-muted">
                      {match.season?.competition?.name ?? 'Takmičenje'} ·{' '}
                      {match.scheduledAt ? new Date(match.scheduledAt).toLocaleString('bs-BA') : ''}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/utakmice/${match.id}`}
                      className="inline-flex min-h-9 items-center rounded-xl border border-[var(--border-subtle)] px-3 text-xs"
                    >
                      Javni prikaz
                    </Link>
                    <Button
                      size="sm"
                      disabled={approve.isPending}
                      onClick={() => {
                        if (window.confirm('Odobriti izvještaj i preračunati statistiku?'))
                          approve.mutate(match.id);
                      }}
                    >
                      Odobri izvještaj
                    </Button>
                  </div>
                </article>
              ))}
              {!pendingQuery.data?.length ? (
                <p className="p-8 text-center text-sm text-text-muted">
                  Nema izvještaja na čekanju.
                </p>
              ) : null}
            </div>
          )}
        </Card>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Dozvole</CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-text-muted">
          Komentatorski pult: live.manage · odobravanje izvještaja: live.approve · utakmice:
          matches.manage
        </CardContent>
      </Card>
    </main>
  );
}
