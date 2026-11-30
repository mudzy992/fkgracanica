'use client';

import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import {
  EMPTY_TROPHY_FORM,
  isValidTrophyYear,
  trophyBodyFromForm,
  trophyRecordToForm,
  type TrophyForm,
  type TrophyRecord,
} from '../../../lib/trophy-admin-model';

const KEY = ['admin', 'trophies'] as const;
type Asset = { id: string; filename: string; originalPath: string; thumbPath?: string | null };

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  return response.json() as Promise<T>;
}

export default function TrofejiAdminPage() {
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'trophies.manage');
  const canReadMedia =
    hasPermission(user?.permissions, 'media.read') ||
    hasPermission(user?.permissions, 'media.manage');
  const client = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TrophyRecord | null>(null);
  const [form, setForm] = useState<TrophyForm>(EMPTY_TROPHY_FORM);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const trophies = useQuery({
    queryKey: KEY,
    enabled: canManage,
    queryFn: () => api<TrophyRecord[]>('/trophies'),
  });
  const assets = useQuery({
    queryKey: ['trophy-image-assets', search],
    enabled: pickerOpen && canReadMedia,
    queryFn: async () => {
      const query = new URLSearchParams({ page: '1', limit: '48' });
      if (search.trim()) query.set('search', search.trim());
      const response = await fetch(`${getApiUrl()}/media/assets?${query}`, {
        headers: getAuthHeader(),
        cache: 'no-store',
      });
      if (!response.ok)
        throw new Error('Medijska biblioteka nije dostupna. Unesite putanju ručno.');
      const result = await response.json();
      return (Array.isArray(result) ? result : (result.data ?? result.items ?? [])) as Asset[];
    },
  });
  const save = useMutation({
    mutationFn: () =>
      api<TrophyRecord>(editing ? `/trophies/${editing.id}` : '/trophies', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(trophyBodyFromForm(form)),
      }),
    onSuccess: async () => {
      setError('');
      setFormOpen(false);
      await client.invalidateQueries({ queryKey: KEY });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/trophies/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      setError('');
      await client.invalidateQueries({ queryKey: KEY });
    },
  });
  const openForm = (trophy?: TrophyRecord) => {
    setEditing(trophy ?? null);
    setForm(trophy ? trophyRecordToForm(trophy) : EMPTY_TROPHY_FORM);
    setError('');
    setFormOpen(true);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Naziv trofeja mora imati najmanje 2 znaka.');
      return;
    }
    if (!isValidTrophyYear(form.year)) {
      setError('Godina mora biti cijeli broj između 1850. i 2200.');
      return;
    }
    save.mutate();
  };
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
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Upravljanje trofejima zahtijeva trophies.manage.
        </p>
      </Card>
    );

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Trofeji</h1>
          <p className="mt-1 text-sm text-text-muted">
            Čuvajte historiju osvojenih takmičenja i označite istaknuti trofej.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={trophies.isFetching}
            onClick={() => void trophies.refetch()}
          >
            Osvježi
          </Button>
          <Button size="sm" onClick={() => openForm()}>
            + Novi trofej
          </Button>
        </div>
      </header>
      {error || save.error || remove.error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error || save.error?.message || remove.error?.message}
        </p>
      ) : null}
      {trophies.isLoading ? (
        <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-surface-deep" />
          ))}
        </div>
      ) : trophies.isError ? (
        <Card className="p-8 text-center">
          <p role="alert" className="text-sm text-danger">
            Trofeji nisu učitani.
          </p>
          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            onClick={() => void trophies.refetch()}
          >
            Pokušaj ponovo
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(trophies.data ?? []).map((trophy) => (
            <Card key={trophy.id} className="overflow-hidden">
              <div className="relative flex aspect-[4/3] items-center justify-center bg-surface-deep">
                {trophy.imagePath ? (
                  <img
                    src={mediaUrl(trophy.imagePath, 'medium')}
                    alt={trophy.name}
                    className="h-full w-full object-contain p-5"
                  />
                ) : (
                  <span aria-hidden="true" className="text-6xl">
                    🏆
                  </span>
                )}
                {trophy.featured ? (
                  <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-black">
                    ★ Istaknuti
                  </span>
                ) : null}
                <span className="absolute right-3 top-3 rounded-full bg-background/90 px-3 py-1 text-sm font-bold">
                  {trophy.year}
                </span>
              </div>
              <div className="space-y-2 p-4">
                <h2 className="font-display text-lg font-semibold">{trophy.name}</h2>
                <p className="text-sm text-text-muted">
                  {trophy.competition || 'Takmičenje nije navedeno'}
                </p>
                {trophy.description ? (
                  <p className="line-clamp-3 text-sm text-text-muted">{trophy.description}</p>
                ) : null}
                <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <Button size="sm" variant="outline" onClick={() => openForm(trophy)}>
                    Uredi
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(`Obrisati trofej „${trophy.name}”?`))
                        void act(() => remove.mutateAsync(trophy.id));
                    }}
                  >
                    Obriši
                  </Button>
                </div>
              </div>
            </Card>
          ))}
          {!(trophies.data ?? []).length ? (
            <Card className="p-10 text-center text-sm text-text-muted sm:col-span-2 lg:col-span-3">
              Nema unesenih trofeja.
            </Card>
          ) : null}
        </div>
      )}

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="trophy-form-title"
            className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
          >
            <header className="flex items-center justify-between">
              <div>
                <h2 id="trophy-form-title" className="font-display text-xl font-semibold">
                  {editing ? 'Uredi trofej' : 'Novi trofej'}
                </h2>
                <p className="text-sm text-text-muted">
                  Samo jedan trofej može biti istaknut; isticanje novog uklanja oznaku s prethodnog.
                </p>
              </div>
              <Button type="button" size="sm" variant="ghost" onClick={() => setFormOpen(false)}>
                Zatvori
              </Button>
            </header>
            <form className="mt-4 space-y-4" onSubmit={submit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">
                  Naziv
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.name}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, name: event.target.value }))
                    }
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Godina
                  <input
                    required
                    type="number"
                    min={1850}
                    max={2200}
                    step={1}
                    value={form.year}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, year: event.target.value }))
                    }
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  />
                </label>
              </div>
              <label className="block text-sm font-medium">
                Takmičenje
                <input
                  maxLength={120}
                  value={form.competition}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, competition: event.target.value }))
                  }
                  placeholder="npr. Premijer liga BiH"
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
              </label>
              <label className="block text-sm font-medium">
                Opis
                <textarea
                  maxLength={5000}
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
                />
              </label>
              <label className="block text-sm font-medium">
                Putanja slike
                <input
                  maxLength={255}
                  value={form.imagePath}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, imagePath: event.target.value }))
                  }
                  placeholder="Putanja ili URL slike"
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canReadMedia}
                  onClick={() => {
                    setSearch('');
                    setPickerOpen(true);
                  }}
                >
                  Odaberi iz medija
                </Button>
                {form.imagePath ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setForm((current) => ({ ...current, imagePath: '' }))}
                  >
                    Ukloni sliku
                  </Button>
                ) : null}
                {!canReadMedia ? (
                  <span className="self-center text-xs text-text-muted">
                    Nedostaje media.read; putanju možete unijeti ručno.
                  </span>
                ) : null}
              </div>
              {form.imagePath ? (
                <img
                  src={mediaUrl(form.imagePath, 'medium')}
                  alt="Pregled slike trofeja"
                  className="max-h-48 w-full rounded-xl bg-surface-deep object-contain p-3"
                />
              ) : null}
              <label className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] p-3">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, featured: event.target.checked }))
                  }
                  className="mt-1 accent-primary"
                />
                <span>
                  <span className="block text-sm font-medium">Istaknuti trofej</span>
                  <span className="block text-xs text-text-muted">
                    Backend automatski uklanja ovu oznaku s drugih trofeja.
                  </span>
                </span>
              </label>
              {error ? (
                <p role="alert" className="text-sm text-danger">
                  {error}
                </p>
              ) : null}
              <footer className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                  Odustani
                </Button>
                <Button
                  type="submit"
                  disabled={
                    save.isPending || form.name.trim().length < 2 || !isValidTrophyYear(form.year)
                  }
                >
                  {save.isPending ? 'Spremanje…' : editing ? 'Sačuvaj' : 'Kreiraj'}
                </Button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}
      {pickerOpen ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="trophy-image-picker-title"
            className="flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background"
          >
            <header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4">
              <h2 id="trophy-image-picker-title" className="font-semibold">
                Odaberi sliku trofeja
              </h2>
              <Button size="sm" variant="ghost" onClick={() => setPickerOpen(false)}>
                Zatvori
              </Button>
            </header>
            <div className="space-y-3 overflow-y-auto p-4">
              <input
                type="search"
                aria-label="Pretraži medije"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Pretraži slike…"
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
                        setForm((current) => ({ ...current, imagePath: asset.originalPath }));
                        setPickerOpen(false);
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
