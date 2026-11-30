'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import {
  EMPTY_SPONSOR_FORM,
  moveSponsor,
  sponsorBodyFromForm,
  sponsorRecordToForm,
  SPONSOR_TIERS,
  type SponsorForm,
  type SponsorRecord,
  type SponsorTier,
} from '../../../lib/sponsor-admin-model';

const KEY = ['admin', 'sponsors'] as const;
const TIER_LABELS: Record<SponsorTier, string> = {
  GENERAL: 'Glavni',
  GOLD: 'Zlatni',
  SILVER: 'Srebrni',
  BRONZE: 'Bronzani',
  PARTNER: 'Partner',
};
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

export default function SponzoriAdminPage() {
  const user = useAuth().user;
  const canManage = hasPermission(user?.permissions, 'sponsors.manage');
  const client = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SponsorRecord | null>(null);
  const [form, setForm] = useState<SponsorForm>(EMPTY_SPONSOR_FORM);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [assetSearch, setAssetSearch] = useState('');
  const [error, setError] = useState('');
  const sponsors = useQuery({ queryKey: KEY, queryFn: () => api<SponsorRecord[]>('/sponsors') });
  const assets = useQuery({
    queryKey: ['sponsor-logo-assets', assetSearch],
    enabled: pickerOpen,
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
      api<SponsorRecord>(editing ? `/sponsors/${editing.id}` : '/sponsors', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(sponsorBodyFromForm(form)),
      }),
    onSuccess: async () => {
      setError('');
      setFormOpen(false);
      await client.invalidateQueries({ queryKey: KEY });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/sponsors/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      setError('');
      await client.invalidateQueries({ queryKey: KEY });
    },
  });
  const reorder = useMutation({
    mutationFn: (ids: string[]) =>
      api('/sponsors/reorder', { method: 'POST', body: JSON.stringify({ ids }) }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: KEY });
    },
  });

  const openForm = (sponsor?: SponsorRecord) => {
    setEditing(sponsor ?? null);
    setForm(sponsor ? sponsorRecordToForm(sponsor) : EMPTY_SPONSOR_FORM);
    setError('');
    setFormOpen(true);
  };
  const saveForm = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Naziv mora imati najmanje 2 znaka.');
      return;
    }
    if (form.url.trim()) {
      try {
        const url = new URL(form.url.trim());
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
      } catch {
        setError('Unesite ispravan HTTP ili HTTPS URL.');
        return;
      }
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
  const items = sponsors.data ?? [];
  const reorderBy = (index: number, direction: -1 | 1) => {
    const ids = moveSponsor(
      items.map((item) => item.id),
      index,
      direction,
    );
    if (ids.some((id, i) => id !== items[i]?.id)) void act(() => reorder.mutateAsync(ids));
  };

  if (!canManage)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Upravljanje sponzorima zahtijeva sponsors.manage.
        </p>
      </Card>
    );
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Sponzori</h1>
          <p className="mt-1 text-sm text-text-muted">
            Upravljajte logotipima, kategorijama i redoslijedom prikaza.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={sponsors.isFetching}
            onClick={() => void sponsors.refetch()}
          >
            Osvježi
          </Button>
          <Button size="sm" onClick={() => openForm()}>
            + Novi sponzor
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
      {sponsors.isLoading ? (
        <div aria-busy="true" className="grid gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-surface-deep" />
          ))}
        </div>
      ) : sponsors.isError ? (
        <Card className="p-8 text-center">
          <p role="alert" className="text-sm text-danger">
            Sponzori nisu učitani.
          </p>
          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            onClick={() => void sponsors.refetch()}
          >
            Pokušaj ponovo
          </Button>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th className="px-4 py-3">Logo</th>
                  <th className="px-4 py-3">Naziv</th>
                  <th className="px-4 py-3">Kategorija</th>
                  <th className="px-4 py-3">Web</th>
                  <th className="px-4 py-3 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {items.map((item, index) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      {item.logoPath ? (
                        <img
                          src={mediaUrl(item.logoPath, 'thumb')}
                          alt={`Logo ${item.name}`}
                          className="h-12 w-16 rounded-lg bg-surface-deep object-contain p-1"
                        />
                      ) : (
                        <span className="text-xs text-text-muted">Bez logotipa</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium">{item.name}</td>
                    <td className="px-4 py-3">{TIER_LABELS[item.tier] ?? item.tier}</td>
                    <td className="max-w-48 truncate px-4 py-3">
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline"
                        >
                          {item.url}
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Pomjeri ${item.name} gore`}
                          disabled={index === 0 || reorder.isPending}
                          onClick={() => reorderBy(index, -1)}
                        >
                          ↑
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Pomjeri ${item.name} dole`}
                          disabled={index === items.length - 1 || reorder.isPending}
                          onClick={() => reorderBy(index, 1)}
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
                            if (window.confirm(`Obrisati sponzora „${item.name}”?`))
                              void act(() => remove.mutateAsync(item.id));
                          }}
                        >
                          Obriši
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!items.length ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-text-muted">
                      Nema unesenih sponzora.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="sponsor-form-title"
            className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
          >
            <header className="flex items-center justify-between">
              <h2 id="sponsor-form-title" className="font-display text-xl font-semibold">
                {editing ? 'Uredi sponzora' : 'Novi sponzor'}
              </h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setFormOpen(false)}>
                Zatvori
              </Button>
            </header>
            <form className="mt-4 space-y-4" onSubmit={saveForm}>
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
                Kategorija
                <select
                  value={form.tier}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, tier: event.target.value as SponsorTier }))
                  }
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                >
                  {SPONSOR_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {TIER_LABELS[tier]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium">
                Web stranica
                <input
                  type="url"
                  value={form.url}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, url: event.target.value }))
                  }
                  placeholder="https://primjer.ba"
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
              </label>
              <label className="block text-sm font-medium">
                Putanja logotipa
                <input
                  value={form.logoPath}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, logoPath: event.target.value }))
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
                  onClick={() => {
                    setAssetSearch('');
                    setPickerOpen(true);
                  }}
                >
                  Odaberi iz medija
                </Button>
                {form.logoPath ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setForm((current) => ({ ...current, logoPath: '' }))}
                  >
                    Ukloni logo
                  </Button>
                ) : null}
              </div>
              {form.logoPath ? (
                <img
                  src={mediaUrl(form.logoPath, 'medium')}
                  alt="Pregled logotipa"
                  className="max-h-36 w-full rounded-xl bg-surface-deep object-contain p-3"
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
                <Button type="submit" disabled={save.isPending || form.name.trim().length < 2}>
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
            aria-labelledby="sponsor-media-title"
            className="flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background"
          >
            <header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4">
              <h2 id="sponsor-media-title" className="font-semibold">
                Odaberi logotip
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
                placeholder="Pretraži fajlove…"
                className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
              {assets.isError ? (
                <p role="alert" className="text-sm text-danger">
                  Medijska biblioteka nije dostupna.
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
                        setForm((current) => ({ ...current, logoPath: asset.originalPath }));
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
