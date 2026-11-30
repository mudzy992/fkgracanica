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
  EMPTY_TIMELINE_FORM,
  isValidTimelineYear,
  moveTimelineEvent,
  timelineBodyFromForm,
  timelineRecordToForm,
  type TimelineForm,
  type TimelineRecord,
} from '../../../lib/timeline-admin-model';

const KEY = ['admin', 'club-timeline'] as const;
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

export default function TimelineAdminPage() {
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'club-timeline.manage');
  const canReadMedia =
    hasPermission(user?.permissions, 'media.read') ||
    hasPermission(user?.permissions, 'media.manage');
  const client = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TimelineRecord | null>(null);
  const [form, setForm] = useState<TimelineForm>(EMPTY_TIMELINE_FORM);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [assetSearch, setAssetSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [error, setError] = useState('');
  const timeline = useQuery({
    queryKey: KEY,
    enabled: canManage,
    queryFn: () => api<TimelineRecord[]>('/club-timeline'),
  });
  const assets = useQuery({
    queryKey: ['timeline-image-assets', assetSearch],
    enabled: pickerOpen && canReadMedia,
    queryFn: async () => {
      const query = new URLSearchParams({ page: '1', limit: '48' });
      if (assetSearch.trim()) query.set('search', assetSearch.trim());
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
      api<TimelineRecord>(editing ? `/club-timeline/${editing.id}` : '/club-timeline', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(timelineBodyFromForm(form)),
      }),
    onSuccess: async () => {
      setError('');
      setFormOpen(false);
      await client.invalidateQueries({ queryKey: KEY });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/club-timeline/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      setError('');
      await client.invalidateQueries({ queryKey: KEY });
    },
  });
  const reorder = useMutation({
    mutationFn: (ids: string[]) =>
      api('/club-timeline/reorder', { method: 'POST', body: JSON.stringify({ ids }) }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: KEY });
    },
  });
  const openForm = (item?: TimelineRecord) => {
    setEditing(item ?? null);
    setForm(item ? timelineRecordToForm(item) : EMPTY_TIMELINE_FORM);
    setError('');
    setFormOpen(true);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (form.title.trim().length < 2) {
      setError('Naslov događaja mora imati najmanje 2 znaka.');
      return;
    }
    if (!isValidTimelineYear(form.year)) {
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
  const items = timeline.data ?? [];
  const visibleItems = yearFilter
    ? items.filter((item) => String(item.year) === yearFilter)
    : items;
  const moveEvent = (index: number, direction: -1 | 1) => {
    const current = items.map((item) => item.id);
    const ids = moveTimelineEvent(current, index, direction);
    if (ids.some((id, i) => id !== current[i])) void act(() => reorder.mutateAsync(ids));
  };

  if (!canManage)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Upravljanje historijom kluba zahtijeva club-timeline.manage.
        </p>
      </Card>
    );
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Historija kluba</h1>
          <p className="mt-1 text-sm text-text-muted">
            Dodajte ključne događaje, godine, opise i fotografije iz historije kluba.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={timeline.isFetching}
            onClick={() => void timeline.refetch()}
          >
            Osvježi
          </Button>
          <Button size="sm" onClick={() => openForm()}>
            + Novi događaj
          </Button>
        </div>
      </header>
      {error || save.error || remove.error || reorder.error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error || save.error?.message || remove.error?.message || reorder.error?.message}
        </p>
      ) : null}
      <Card className="flex flex-wrap items-end justify-between gap-3 p-4">
        <p className="text-sm text-text-muted">
          Prikaz je sortiran po godini, od najnovijeg ka najstarijem. Strelice mijenjaju redoslijed
          događaja iz iste godine.
        </p>
        <label className="text-sm">
          Filtriraj godinu
          <input
            type="number"
            min={1850}
            max={2200}
            value={yearFilter}
            onChange={(event) => setYearFilter(event.target.value)}
            placeholder="Sve godine"
            className="mt-1 min-h-9 w-36 rounded-lg border border-[var(--border-subtle)] bg-surface-deep px-2"
          />
        </label>
      </Card>
      {timeline.isLoading ? (
        <div aria-busy="true" className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface-deep" />
          ))}
        </div>
      ) : timeline.isError ? (
        <Card className="p-8 text-center">
          <p role="alert" className="text-sm text-danger">
            Historija kluba nije učitana.
          </p>
          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            onClick={() => void timeline.refetch()}
          >
            Pokušaj ponovo
          </Button>
        </Card>
      ) : (
        <div className="relative space-y-3 before:absolute before:bottom-4 before:left-[2.45rem] before:top-4 before:w-px before:bg-[var(--border-subtle)]">
          {visibleItems.map((item) => {
            const index = items.findIndex((entry) => entry.id === item.id);
            const prevSameYear = index > 0 && items[index - 1].year === item.year;
            const nextSameYear = index < items.length - 1 && items[index + 1].year === item.year;
            return (
              <Card
                key={item.id}
                className="relative ml-0 grid grid-cols-[4rem_1fr] gap-3 p-3 sm:grid-cols-[5rem_1fr_auto] sm:items-center sm:gap-4 sm:p-4"
              >
                <div className="z-10 flex h-12 w-12 items-center justify-center rounded-full border border-primary/30 bg-background font-display font-bold text-primary">
                  {item.year}
                </div>
                <div className="flex min-w-0 items-center gap-3">
                  {item.imagePath ? (
                    <img
                      src={mediaUrl(item.imagePath, 'thumb')}
                      alt=""
                      className="hidden h-14 w-16 shrink-0 rounded-lg bg-surface-deep object-cover sm:block"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{item.title}</h2>
                    {item.description ? (
                      <p className="mt-1 line-clamp-2 text-sm text-text-muted">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="col-span-2 flex justify-end gap-1 sm:col-span-1">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Pomjeri ${item.title} gore`}
                    disabled={!prevSameYear || reorder.isPending}
                    onClick={() => moveEvent(index, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Pomjeri ${item.title} dole`}
                    disabled={!nextSameYear || reorder.isPending}
                    onClick={() => moveEvent(index, 1)}
                  >
                    ↓
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openForm(item)}>
                    Uredi
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(`Obrisati događaj „${item.title}”?`))
                        void act(() => remove.mutateAsync(item.id));
                    }}
                  >
                    Obriši
                  </Button>
                </div>
              </Card>
            );
          })}
          {!visibleItems.length ? (
            <Card className="ml-0 p-10 text-center text-sm text-text-muted">
              {items.length
                ? 'Nema događaja za odabranu godinu.'
                : 'Historija još nema unesenih događaja.'}
            </Card>
          ) : null}
        </div>
      )}

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="timeline-form-title"
            className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
          >
            <header className="flex items-center justify-between">
              <h2 id="timeline-form-title" className="font-display text-xl font-semibold">
                {editing ? 'Uredi događaj' : 'Novi događaj'}
              </h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setFormOpen(false)}>
                Zatvori
              </Button>
            </header>
            <form className="mt-4 space-y-4" onSubmit={submit}>
              <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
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
                <label className="block text-sm font-medium">
                  Naslov
                  <input
                    required
                    minLength={2}
                    maxLength={160}
                    value={form.title}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, title: event.target.value }))
                    }
                    placeholder="npr. Osvojena prva titula"
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  />
                </label>
              </div>
              <label className="block text-sm font-medium">
                Opis
                <textarea
                  maxLength={5000}
                  rows={5}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
                  placeholder="Detalji događaja…"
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
                    setAssetSearch('');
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
                  alt="Pregled slike događaja"
                  className="max-h-48 w-full rounded-xl bg-surface-deep object-contain p-3"
                />
              ) : null}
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
                    save.isPending ||
                    form.title.trim().length < 2 ||
                    !isValidTimelineYear(form.year)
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
            aria-labelledby="timeline-image-picker-title"
            className="flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background"
          >
            <header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4">
              <h2 id="timeline-image-picker-title" className="font-semibold">
                Odaberi sliku događaja
              </h2>
              <Button size="sm" variant="ghost" onClick={() => setPickerOpen(false)}>
                Zatvori
              </Button>
            </header>
            <div className="space-y-3 overflow-y-auto p-4">
              <input
                type="search"
                aria-label="Pretraži medije"
                value={assetSearch}
                onChange={(event) => setAssetSearch(event.target.value)}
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
