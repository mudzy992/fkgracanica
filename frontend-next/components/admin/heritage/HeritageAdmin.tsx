'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import { ImagePathField } from '../clubs/ClubHub';
import {
  EMPTY_HALL_FORM,
  EMPTY_MUSEUM_FORM,
  MUSEUM_CATEGORIES,
  hallBody,
  hallToForm,
  museumBody,
  museumToForm,
  validHallForm,
  validMuseumForm,
  type HallEntry,
  type HallForm,
  type MuseumEntry,
  type MuseumForm,
} from '../../../lib/heritage-admin-model';

type Tab = 'hall-of-fame' | 'museum';
type Mode = 'hall-of-fame' | 'museum' | null;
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
function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="heritage-dialog-title"
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
      >
        <header className="mb-4 flex items-center justify-between">
          <h2 id="heritage-dialog-title" className="font-display text-xl font-semibold">
            {title}
          </h2>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Zatvori
          </Button>
        </header>
        {children}
      </section>
    </div>
  );
}
function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
    >
      {children}
    </p>
  );
}

export function HeritageAdmin() {
  const { user } = useAuth();
  const canHof = hasPermission(user?.permissions, 'hall-of-fame.manage');
  const canMuseum = hasPermission(user?.permissions, 'museum.manage');
  const canBrowse =
    hasPermission(user?.permissions, 'media.read') ||
    hasPermission(user?.permissions, 'media.manage');
  const client = useQueryClient();
  const [tab, setTab] = useState<Tab>(canHof ? 'hall-of-fame' : 'museum');
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'hall-of-fame' && canHof) setTab('hall-of-fame');
    else if (requested === 'museum' && canMuseum) setTab('museum');
  }, [canHof, canMuseum]);
  const [mode, setMode] = useState<Mode>(null);
  const [hallEdit, setHallEdit] = useState<HallEntry | null>(null);
  const [museumEdit, setMuseumEdit] = useState<MuseumEntry | null>(null);
  const [hallForm, setHallForm] = useState<HallForm>(EMPTY_HALL_FORM);
  const [museumForm, setMuseumForm] = useState<MuseumForm>(EMPTY_MUSEUM_FORM);
  const [error, setError] = useState('');
  const flags = useQuery({
    queryKey: ['settings', 'module-flags'],
    queryFn: () => api<Record<string, string>>('/settings/module-flags'),
  });
  const hallEnabled = canHof && flags.data?.['modules.hallOfFame'] !== 'false';
  const museumEnabled = canMuseum && flags.data?.['modules.museum'] !== 'false';
  const activeTab: Tab =
    tab === 'hall-of-fame' && !hallEnabled
      ? 'museum'
      : tab === 'museum' && !museumEnabled
        ? 'hall-of-fame'
        : tab;
  const hallQuery = useQuery({
    queryKey: ['admin', 'hall-of-fame'],
    enabled: hallEnabled,
    queryFn: () => api<HallEntry[]>('/hall-of-fame'),
  });
  const museumQuery = useQuery({
    queryKey: ['admin', 'museum'],
    enabled: museumEnabled,
    queryFn: () => api<MuseumEntry[]>('/museum'),
  });
  const saveHall = useMutation({
    mutationFn: () =>
      api(`/hall-of-fame${hallEdit ? `/${hallEdit.id}` : ''}`, {
        method: hallEdit ? 'PATCH' : 'POST',
        body: JSON.stringify(hallBody(hallForm)),
      }),
    onSuccess: async () => {
      setError('');
      setMode(null);
      await client.invalidateQueries({ queryKey: ['admin', 'hall-of-fame'] });
    },
  });
  const saveMuseum = useMutation({
    mutationFn: () =>
      api(`/museum${museumEdit ? `/${museumEdit.id}` : ''}`, {
        method: museumEdit ? 'PATCH' : 'POST',
        body: JSON.stringify(museumBody(museumForm)),
      }),
    onSuccess: async () => {
      setError('');
      setMode(null);
      await client.invalidateQueries({ queryKey: ['admin', 'museum'] });
    },
  });
  const remove = useMutation({
    mutationFn: ({ type, id }: { type: 'hall-of-fame' | 'museum'; id: string }) =>
      api(`/${type}/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'hall-of-fame'] });
      await client.invalidateQueries({ queryKey: ['admin', 'museum'] });
    },
  });
  const action = async (fn: () => Promise<unknown>) => {
    setError('');
    try {
      await fn();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Akcija nije uspjela.');
    }
  };
  const openHall = (item: HallEntry | null) => {
    setHallEdit(item);
    setHallForm(item ? hallToForm(item) : EMPTY_HALL_FORM);
    setError('');
    setMode('hall-of-fame');
  };
  const openMuseum = (item: MuseumEntry | null) => {
    setMuseumEdit(item);
    setMuseumForm(item ? museumToForm(item) : EMPTY_MUSEUM_FORM);
    setError('');
    setMode('museum');
  };
  const askDelete = (type: 'hall-of-fame' | 'museum', item: HallEntry | MuseumEntry) => {
    const label = 'name' in item ? item.name : item.title;
    if (window.confirm(`Trajno obrisati „${label}”?`))
      void action(() => remove.mutateAsync({ type, id: item.id }));
  };
  const noPermission = !hallEnabled && !museumEnabled;
  if (noPermission)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dostupan</h1>
        <p className="mt-2 text-sm text-text-muted">
          Potrebna je dozvola hall-of-fame.manage ili museum.manage, a modul mora biti uključen.
        </p>
      </Card>
    );
  const entries = activeTab === 'hall-of-fame' ? (hallQuery.data ?? []) : (museumQuery.data ?? []);
  const loading = activeTab === 'hall-of-fame' ? hallQuery.isLoading : museumQuery.isLoading;
  const queryError = activeTab === 'hall-of-fame' ? hallQuery.error : museumQuery.error;
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Baština kluba</h1>
          <p className="mt-1 text-sm text-text-muted">Hall of Fame i muzejska kolekcija.</p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={activeTab === 'hall-of-fame' ? hallQuery.isFetching : museumQuery.isFetching}
            onClick={() => {
              if (activeTab === 'hall-of-fame') void hallQuery.refetch();
              else void museumQuery.refetch();
            }}
          >
            Osvježi
          </Button>
          <Button
            size="sm"
            onClick={() => (activeTab === 'hall-of-fame' ? openHall(null) : openMuseum(null))}
          >
            + {activeTab === 'hall-of-fame' ? 'Nova osoba' : 'Novi predmet'}
          </Button>
        </div>
      </header>
      {error || saveHall.error || saveMuseum.error || remove.error ? (
        <ErrorText>
          {error || saveHall.error?.message || saveMuseum.error?.message || remove.error?.message}
        </ErrorText>
      ) : null}
      <Card className="flex flex-wrap gap-2 p-3" role="tablist" aria-label="Baština">
        {hallEnabled ? (
          <Button
            role="tab"
            aria-selected={activeTab === 'hall-of-fame'}
            size="sm"
            variant={activeTab === 'hall-of-fame' ? 'default' : 'outline'}
            onClick={() => setTab('hall-of-fame')}
          >
            Hall of Fame
          </Button>
        ) : null}
        {museumEnabled ? (
          <Button
            role="tab"
            aria-selected={activeTab === 'museum'}
            size="sm"
            variant={activeTab === 'museum' ? 'default' : 'outline'}
            onClick={() => setTab('museum')}
          >
            Muzej
          </Button>
        ) : null}
      </Card>
      <Card className="overflow-hidden">
        {loading ? (
          <div aria-busy="true" className="space-y-3 p-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-deep" />
            ))}
          </div>
        ) : queryError ? (
          <div className="p-5">
            <ErrorText>
              Podaci nisu učitani.{' '}
              <button
                className="underline"
                onClick={() =>
                  activeTab === 'hall-of-fame'
                    ? void hallQuery.refetch()
                    : void museumQuery.refetch()
                }
              >
                Pokušaj ponovo
              </button>
            </ErrorText>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                {activeTab === 'hall-of-fame' ? (
                  <tr>
                    <th className="p-3">Osoba</th>
                    <th className="p-3">Uloga</th>
                    <th className="p-3">Godine</th>
                    <th className="p-3 text-right">Akcije</th>
                  </tr>
                ) : (
                  <tr>
                    <th className="p-3">Predmet</th>
                    <th className="p-3">Kategorija</th>
                    <th className="p-3">Godina</th>
                    <th className="p-3 text-right">Akcije</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {activeTab === 'hall-of-fame'
                  ? (entries as HallEntry[]).map((item) => (
                      <tr key={item.id}>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            {item.imagePath || item.photoPath ? (
                              <img
                                src={mediaUrl(item.imagePath ?? item.photoPath, 'thumb')}
                                alt=""
                                className="h-10 w-10 rounded-full bg-surface-deep object-cover"
                              />
                            ) : null}
                            <span className="font-medium">{item.name}</span>
                          </div>
                        </td>
                        <td className="p-3">{item.role}</td>
                        <td className="p-3">{item.years || '—'}</td>
                        <td className="p-3">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => openHall(item)}>
                              Uredi
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={remove.isPending}
                              onClick={() => askDelete('hall-of-fame', item)}
                            >
                              Obriši
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  : (entries as MuseumEntry[]).map((item) => (
                      <tr key={item.id}>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            {item.imagePath ? (
                              <img
                                src={mediaUrl(item.imagePath, 'thumb')}
                                alt=""
                                className="h-10 w-10 rounded-lg bg-surface-deep object-cover"
                              />
                            ) : null}
                            <span className="font-medium">{item.title}</span>
                          </div>
                        </td>
                        <td className="p-3">
                          {MUSEUM_CATEGORIES.find((c) => c.value === item.category)?.label ??
                            item.category}
                        </td>
                        <td className="p-3">{item.year ?? '—'}</td>
                        <td className="p-3">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => openMuseum(item)}>
                              Uredi
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={remove.isPending}
                              onClick={() => askDelete('museum', item)}
                            >
                              Obriši
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                {!entries.length ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-text-muted">
                      {activeTab === 'hall-of-fame'
                        ? 'Nema unosa u Hall of Fame.'
                        : 'Nema predmeta u muzejskoj kolekciji.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {mode === 'hall-of-fame' ? (
        <Dialog
          title={hallEdit ? 'Uredi unos' : 'Nova osoba u Hall of Fame'}
          onClose={() => setMode(null)}
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (validHallForm(hallForm)) saveHall.mutate();
            }}
          >
            <label className="block text-sm">
              Ime
              <input
                required
                maxLength={120}
                value={hallForm.name}
                onChange={(e) => setHallForm((f) => ({ ...f, name: e.target.value }))}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            <label className="block text-sm">
              Uloga
              <input
                required
                maxLength={120}
                value={hallForm.role}
                onChange={(e) => setHallForm((f) => ({ ...f, role: e.target.value }))}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            <label className="block text-sm">
              Godine
              <input
                maxLength={60}
                value={hallForm.years}
                onChange={(e) => setHallForm((f) => ({ ...f, years: e.target.value }))}
                placeholder="npr. 1980–1998"
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            <label className="block text-sm">
              Biografija
              <textarea
                rows={4}
                maxLength={5000}
                value={hallForm.bio}
                onChange={(e) => setHallForm((f) => ({ ...f, bio: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
              />
            </label>
            <ImagePathField
              label="Fotografija"
              value={hallForm.imagePath}
              onChange={(imagePath) => setHallForm((f) => ({ ...f, imagePath }))}
              canBrowse={canBrowse}
            />
            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <Button type="button" size="sm" variant="outline" onClick={() => setMode(null)}>
                Odustani
              </Button>
              <Button type="submit" disabled={!validHallForm(hallForm) || saveHall.isPending}>
                {saveHall.isPending ? 'Spremanje…' : 'Sačuvaj'}
              </Button>
            </div>
          </form>
        </Dialog>
      ) : null}
      {mode === 'museum' ? (
        <Dialog
          title={museumEdit ? 'Uredi muzejski predmet' : 'Novi muzejski predmet'}
          onClose={() => setMode(null)}
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (validMuseumForm(museumForm)) saveMuseum.mutate();
            }}
          >
            <label className="block text-sm">
              Naslov
              <input
                required
                maxLength={160}
                value={museumForm.title}
                onChange={(e) => setMuseumForm((f) => ({ ...f, title: e.target.value }))}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            <label className="block text-sm">
              Kategorija
              <select
                value={museumForm.category}
                onChange={(e) => setMuseumForm((f) => ({ ...f, category: e.target.value }))}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              >
                {MUSEUM_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Godina
              <input
                type="number"
                min={1850}
                max={2200}
                value={museumForm.year}
                onChange={(e) => setMuseumForm((f) => ({ ...f, year: e.target.value }))}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            <label className="block text-sm">
              Opis
              <textarea
                rows={4}
                maxLength={5000}
                value={museumForm.description}
                onChange={(e) => setMuseumForm((f) => ({ ...f, description: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
              />
            </label>
            <ImagePathField
              label="Slika predmeta"
              value={museumForm.imagePath}
              onChange={(imagePath) => setMuseumForm((f) => ({ ...f, imagePath }))}
              canBrowse={canBrowse}
            />
            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <Button type="button" size="sm" variant="outline" onClick={() => setMode(null)}>
                Odustani
              </Button>
              <Button type="submit" disabled={!validMuseumForm(museumForm) || saveMuseum.isPending}>
                {saveMuseum.isPending ? 'Spremanje…' : 'Sačuvaj'}
              </Button>
            </div>
          </form>
        </Dialog>
      ) : null}
    </main>
  );
}
