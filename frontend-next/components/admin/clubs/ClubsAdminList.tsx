'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import { api, CLUBS_KEY, ImagePathField, type Club } from './club-hub-shared';

export function ClubsAdminList() {
  const { user } = useAuth();
  const canManageClubs = hasPermission(user?.permissions, 'clubs.manage');
  const canManagePlayers = hasPermission(user?.permissions, 'players.manage');
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', city: '', crestPath: '' });
  const [error, setError] = useState('');
  const client = useQueryClient();
  const router = useRouter();
  const query = useQuery({
    queryKey: CLUBS_KEY,
    queryFn: () => api<(Club & { _count?: { players: number } })[]>('/clubs'),
  });
  const create = useMutation({
    mutationFn: () =>
      api<Club>('/clubs', {
        method: 'POST',
        body: JSON.stringify({
          name: createForm.name.trim(),
          city: createForm.city.trim() || null,
          crestPath: createForm.crestPath.trim() || null,
          isOwnClub: false,
        }),
      }),
    onSuccess: async (club) => {
      await client.invalidateQueries({ queryKey: CLUBS_KEY });
      setCreateOpen(false);
      setCreateForm({ name: '', city: '', crestPath: '' });
      router.push(`/admin/klub/${club.id}`);
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/clubs/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      setError('');
      await client.invalidateQueries({ queryKey: CLUBS_KEY });
    },
  });
  const act = async (action: () => Promise<unknown>) => {
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Akcija nije uspjela.');
    }
  };
  if (!canManageClubs && !canManagePlayers)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Za ovaj modul potrebna je dozvola clubs.manage ili players.manage.
        </p>
      </Card>
    );
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Klubovi i sastav</h1>
          <p className="mt-1 text-sm text-text-muted">
            Klubovi, igrači, stadion i taktička postavka.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Osvježi
          </Button>
          {canManageClubs ? (
            <Button
              size="sm"
              onClick={() => {
                setError('');
                setCreateOpen(true);
              }}
            >
              + Novi klub
            </Button>
          ) : null}
        </div>
      </header>
      {error || create.error || remove.error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error || create.error?.message || remove.error?.message}
        </p>
      ) : null}
      {query.isLoading ? (
        <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-surface-deep" />
          ))}
        </div>
      ) : query.isError ? (
        <Card className="p-8 text-center">
          <p role="alert" className="text-sm text-danger">
            Klubovi nisu učitani.
          </p>
          <Button className="mt-3" size="sm" variant="outline" onClick={() => void query.refetch()}>
            Pokušaj ponovo
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(query.data ?? []).map((club) => (
            <Card key={club.id} className="flex flex-col overflow-hidden">
              <div className="flex items-center gap-4 p-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-surface-deep">
                  {club.crestPath ? (
                    <img
                      src={mediaUrl(club.crestPath, 'thumb')}
                      alt={`Grb ${club.name}`}
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <span aria-hidden="true" className="text-3xl">
                      ⚽
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{club.name}</h2>
                  <p className="text-sm text-text-muted">
                    {club.city || 'Grad nije naveden'} · {club._count?.players ?? 0} igrača
                  </p>
                  {club.isOwnClub ? (
                    <span className="mt-1 inline-block rounded-full bg-green-500/10 px-2 py-0.5 text-xs text-green-700">
                      Naš klub
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="mt-auto flex justify-end gap-2 border-t border-[var(--border-subtle)] p-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push(`/admin/klub/${club.id}`)}
                >
                  Otvori hub
                </Button>
                {canManageClubs && !club.isOwnClub ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(`Trajno obrisati klub „${club.name}”?`))
                        void act(() => remove.mutateAsync(club.id));
                    }}
                  >
                    Obriši
                  </Button>
                ) : null}
              </div>
            </Card>
          ))}
          {!(query.data ?? []).length ? (
            <Card className="p-10 text-center text-sm text-text-muted sm:col-span-2 xl:col-span-3">
              Nema klubova.
            </Card>
          ) : null}
        </div>
      )}
      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="club-create-title"
            className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
          >
            <header className="flex items-center justify-between">
              <h2 id="club-create-title" className="font-display text-xl font-semibold">
                Novi klub
              </h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setCreateOpen(false)}>
                Zatvori
              </Button>
            </header>
            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                setError('');
                create.mutate();
              }}
            >
              <label className="block text-sm font-medium">
                Naziv
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={createForm.name}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, name: event.target.value }))
                  }
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
              </label>
              <label className="block text-sm font-medium">
                Grad
                <input
                  value={createForm.city}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, city: event.target.value }))
                  }
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
              </label>
              <ImagePathField
                label="Grb kluba"
                value={createForm.crestPath}
                onChange={(crestPath) => setCreateForm((current) => ({ ...current, crestPath }))}
                canBrowse={
                  hasPermission(user?.permissions, 'media.read') ||
                  hasPermission(user?.permissions, 'media.manage')
                }
              />
              <footer className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  Odustani
                </Button>
                <Button
                  type="submit"
                  disabled={create.isPending || createForm.name.trim().length < 2}
                >
                  {create.isPending ? 'Kreiranje…' : 'Kreiraj i otvori hub'}
                </Button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  );
}
