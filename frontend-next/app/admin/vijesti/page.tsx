'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { buttonVariants } from '../../../components/ui/button-variants';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';

type Category = { id: string; name: string; slug: string };
type NewsItem = {
  id: string;
  title: string;
  slug: string;
  status: string;
  createdAt?: string;
  publishedAt?: string | null;
  category?: Category | null;
};
const NEWS_KEY = ['admin', 'news'] as const;
const CATEGORIES_KEY = ['admin', 'news', 'categories'] as const;
const FILTERS: { key: string; label: string }[] = [
  { key: '', label: 'Sve' },
  { key: 'PENDING', label: 'Na pregledu' },
  { key: 'DRAFT', label: 'Nacrti' },
  { key: 'PUBLISHED', label: 'Objavljeno' },
  { key: 'ARCHIVED', label: 'Arhivirano' },
];
const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Nacrt',
  PENDING: 'Na pregledu',
  PUBLISHED: 'Objavljeno',
  ARCHIVED: 'Arhivirano',
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  return response.json() as Promise<T>;
}

export default function VijestiAdminPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canApprove = hasPermission(user?.permissions, 'news.approve');
  const canSubmit = hasPermission(user?.permissions, 'news.submit');
  const canManage = hasPermission(user?.permissions, 'news.manage');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [actionError, setActionError] = useState('');
  const search = new URLSearchParams();
  if (status) search.set('status', status);
  if (categoryId) search.set('categoryId', categoryId);
  const suffix = search.toString() ? `?${search.toString()}` : '';
  const newsQuery = useQuery({
    queryKey: [...NEWS_KEY, status, categoryId],
    queryFn: () => api<NewsItem[]>(`/news${suffix}`),
  });
  const categoriesQuery = useQuery({
    queryKey: CATEGORIES_KEY,
    queryFn: () => api<Category[]>('/news-categories'),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, next }: { id: string; next: string }) =>
      api(`/news/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) }),
    onSuccess: async () => {
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: NEWS_KEY });
    },
  });
  const submitMutation = useMutation({
    mutationFn: (id: string) => api(`/news/${id}/submit`, { method: 'PATCH' }),
    onSuccess: async () => {
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: NEWS_KEY });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/news/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: NEWS_KEY });
    },
  });
  const createCategory = useMutation({
    mutationFn: () =>
      api<Category>('/news-categories', {
        method: 'POST',
        body: JSON.stringify({ name: categoryName.trim() }),
      }),
    onSuccess: async () => {
      setCategoryName('');
      await queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY });
    },
  });
  const deleteCategory = useMutation({
    mutationFn: (id: string) => api(`/news-categories/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY });
      await queryClient.invalidateQueries({ queryKey: NEWS_KEY });
    },
  });
  const mutating = statusMutation.isPending || submitMutation.isPending || deleteMutation.isPending;

  const perform = async (action: () => Promise<unknown>) => {
    setActionError('');
    try {
      await action();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Akcija nije uspjela.');
    }
  };
  const removeNews = (item: NewsItem) => {
    if (window.confirm(`Trajno obrisati vijest „${item.title}”?`))
      void perform(() => deleteMutation.mutateAsync(item.id));
  };
  const removeCategory = (category: Category) => {
    if (window.confirm(`Obrisati kategoriju „${category.name}”?`))
      void perform(() => deleteCategory.mutateAsync(category.id));
  };

  if (!hasPermission(user?.permissions, 'news.manage') && !canSubmit && !canApprove)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Za pregled vijesti potrebna je news.manage, news.submit ili news.approve.
        </p>
      </Card>
    );

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Vijesti</h1>
          <p className="mt-1 text-sm text-text-muted">
            Uređujte članke, kategorije i pregledajte red za objavu.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManage ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setCategoriesOpen(true)}>
                Kategorije
              </Button>
              <Link href="/admin/vijesti/novo" className={buttonVariants({ size: 'sm' })}>
                Nova vijest
              </Link>
            </>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void newsQuery.refetch()}
            disabled={newsQuery.isFetching}
          >
            {newsQuery.isFetching ? 'Učitavanje…' : 'Osvježi'}
          </Button>
        </div>
      </header>
      {actionError ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {actionError}
        </p>
      ) : null}
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div role="tablist" aria-label="Filter po statusu" className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => (
            <Button
              key={filter.key}
              role="tab"
              aria-selected={status === filter.key}
              variant={status === filter.key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatus(filter.key)}
            >
              {filter.label}
            </Button>
          ))}
        </div>
        <label className="min-w-[180px] text-sm">
          Kategorija
          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className="mt-1 min-h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-surface-deep px-2"
          >
            <option value="">Sve kategorije</option>
            {(categoriesQuery.data ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
      </Card>
      {newsQuery.isLoading ? (
        <div aria-busy="true" className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-2xl bg-surface-deep" />
          ))}
        </div>
      ) : newsQuery.isError ? (
        <Card className="p-8 text-center">
          <p role="alert" className="text-sm text-danger">
            Vijesti se nisu mogle učitati.
          </p>
          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            onClick={() => void newsQuery.refetch()}
          >
            Pokušaj ponovo
          </Button>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Naslov</th>
                  <th className="px-4 py-3 font-medium">Kategorija</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Datum</th>
                  <th className="px-4 py-3 text-right font-medium">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {(newsQuery.data ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <span className="block max-w-[32rem] truncate font-medium">{item.title}</span>
                      <span className="mt-0.5 block truncate font-mono text-xs text-text-muted">
                        /vijesti/{item.slug}
                      </span>
                    </td>
                    <td className="px-4 py-3">{item.category?.name ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${item.status === 'PUBLISHED' ? 'bg-green-500/10 text-green-700' : item.status === 'PENDING' ? 'bg-amber-500/10 text-amber-800' : 'bg-surface-deep text-text-muted'}`}
                      >
                        {STATUS_LABELS[item.status] ?? item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {new Date(item.publishedAt ?? item.createdAt ?? '').toLocaleDateString(
                        'bs-BA',
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {canManage ? (
                          <Link
                            href={`/admin/vijesti/${item.id}/uredi`}
                            className={buttonVariants({ size: 'sm', variant: 'outline' })}
                          >
                            Uredi
                          </Link>
                        ) : null}
                        {item.status === 'DRAFT' && canSubmit && !canApprove ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={mutating}
                            onClick={() => void perform(() => submitMutation.mutateAsync(item.id))}
                          >
                            Predaj na pregled
                          </Button>
                        ) : null}
                        {item.status === 'PENDING' && canApprove ? (
                          <Button
                            size="sm"
                            disabled={mutating}
                            onClick={() =>
                              void perform(() =>
                                statusMutation.mutateAsync({ id: item.id, next: 'PUBLISHED' }),
                              )
                            }
                          >
                            Odobri i objavi
                          </Button>
                        ) : null}
                        {item.status === 'DRAFT' && canApprove ? (
                          <Button
                            size="sm"
                            disabled={mutating}
                            onClick={() =>
                              void perform(() =>
                                statusMutation.mutateAsync({ id: item.id, next: 'PUBLISHED' }),
                              )
                            }
                          >
                            Objavi
                          </Button>
                        ) : null}
                        {item.status === 'PUBLISHED' && canApprove ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={mutating}
                            onClick={() =>
                              void perform(() =>
                                statusMutation.mutateAsync({ id: item.id, next: 'ARCHIVED' }),
                              )
                            }
                          >
                            Arhiviraj
                          </Button>
                        ) : null}
                        {item.status === 'PUBLISHED' ? (
                          <Link
                            href={`/vijesti/${item.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className={buttonVariants({ size: 'sm', variant: 'ghost' })}
                          >
                            Pregled
                          </Link>
                        ) : null}
                        {canManage ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={mutating}
                            onClick={() => removeNews(item)}
                          >
                            Obriši
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
                {!(newsQuery.data ?? []).length ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-text-muted">
                      Nema vijesti za ovaj filter.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {categoriesOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-categories-title"
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
          >
            <div className="flex items-center justify-between">
              <h2 id="news-categories-title" className="font-display text-xl font-semibold">
                Kategorije vijesti
              </h2>
              <Button size="sm" variant="ghost" onClick={() => setCategoriesOpen(false)}>
                Zatvori
              </Button>
            </div>
            <form
              className="mt-4 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (categoryName.trim()) void perform(() => createCategory.mutateAsync());
              }}
            >
              <input
                required
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder="Nova kategorija"
                className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
              <Button type="submit" disabled={!categoryName.trim() || createCategory.isPending}>
                {createCategory.isPending ? 'Dodavanje…' : 'Dodaj'}
              </Button>
            </form>
            {createCategory.error || deleteCategory.error ? (
              <p role="alert" className="mt-3 text-sm text-danger">
                {createCategory.error?.message ?? deleteCategory.error?.message}
              </p>
            ) : null}
            <ul className="mt-4 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
              {(categoriesQuery.data ?? []).map((category) => (
                <li key={category.id} className="flex items-center justify-between gap-3 p-3">
                  <span>
                    <span className="block text-sm font-medium">{category.name}</span>
                    <span className="font-mono text-xs text-text-muted">{category.slug}</span>
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={deleteCategory.isPending}
                    onClick={() => removeCategory(category)}
                  >
                    Obriši
                  </Button>
                </li>
              ))}
              {!(categoriesQuery.data ?? []).length ? (
                <li className="p-4 text-center text-sm text-text-muted">Nema kategorija.</li>
              ) : null}
            </ul>
          </section>
        </div>
      ) : null}
    </div>
  );
}
