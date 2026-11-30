'use client';

import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FilePlus2, Images, PenSquare, RefreshCw, Send, Upload } from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { hasPermission } from '../../../lib/permissions';
import { Button } from '../../ui/button';
import { buttonVariants } from '../../ui/button-variants';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Skeleton } from '../../ui/skeleton';

type NewsSummary = {
  id: string;
  title: string;
  slug: string;
  status: string;
  authorId?: string | null;
  category?: { name?: string | null } | null;
  createdAt?: string | null;
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Nacrt',
  PENDING: 'Na pregledu',
  PUBLISHED: 'Objavljeno',
  ARCHIVED: 'Arhivirano',
};

export function WriterDashboard({
  userId,
  email,
  permissions,
}: {
  userId: string;
  email: string;
  permissions: readonly string[];
}) {
  const queryClient = useQueryClient();
  const canManageNews = hasPermission(permissions, 'news.manage');
  const canSubmitNews = hasPermission(permissions, 'news.submit');
  const canManageGallery = hasPermission(permissions, 'gallery.manage');
  const canUseMedia =
    hasPermission(permissions, 'media.read') ||
    hasPermission(permissions, 'media.upload') ||
    hasPermission(permissions, 'media.manage');

  const newsQuery = useQuery<NewsSummary[]>({
    queryKey: ['admin', 'writer', 'news'],
    queryFn: () => apiFetch('/news'),
    enabled: canManageNews || canSubmitNews,
  });

  const submitForReview = useMutation({
    mutationFn: (id: string) => apiFetch(`/news/${id}/submit`, { method: 'PATCH' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'writer', 'news'] });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'news'] });
    },
  });

  const allItems = newsQuery.data ?? [];
  const ownItems = allItems.filter((item) => !item.authorId || item.authorId === userId);
  const displayItems = ownItems.length > 0 ? ownItems : allItems;

  const drafts = displayItems.filter((item) => item.status === 'DRAFT');
  const pending = displayItems.filter((item) => item.status === 'PENDING');
  const published = displayItems.filter((item) => item.status === 'PUBLISHED');

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-text">Redakcijski studio</h1>
          <p className="mt-1 truncate text-sm text-text-muted">Writer · {email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManageNews ? (
            <Link href="/admin/vijesti/novo" className={buttonVariants({ size: 'sm' })}>
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              Nova vijest
            </Link>
          ) : null}
          {canManageGallery ? (
            <Link
              href="/admin/galerija/novo"
              className={buttonVariants({ size: 'sm', variant: 'outline' })}
            >
              <Images className="h-4 w-4" aria-hidden="true" />
              Novi album
            </Link>
          ) : null}
          {canUseMedia ? (
            <Link
              href="/admin/mediji"
              className={buttonVariants({ size: 'sm', variant: 'outline' })}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Mediji
            </Link>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void newsQuery.refetch()}
            disabled={newsQuery.isFetching}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Osvježi
          </Button>
        </div>
      </header>

      <section aria-label="Status redakcijskih članaka" className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-text-muted">Nacrti</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums text-primary-light">{drafts.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-text-muted">Na pregledu</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums text-warning">{pending.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-text-muted">Objavljeno</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums text-text">{published.length}</p>
          </CardContent>
        </Card>
      </section>

      {submitForReview.error ? (
        <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          {submitForReview.error instanceof Error
            ? submitForReview.error.message
            : 'Slanje na pregled nije uspjelo.'}
        </p>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Moji članci i nacrti</CardTitle>
          <Link href="/admin/vijesti" className="text-xs font-medium text-primary-light hover:underline">
            Sve vijesti →
          </Link>
        </CardHeader>
        <CardContent>
          {newsQuery.isLoading ? (
            <div className="space-y-2.5" aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : newsQuery.isError ? (
            <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-center">
              <p className="text-sm text-danger">Greška pri učitavanju članaka.</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => void newsQuery.refetch()}
              >
                Pokušaj ponovo
              </Button>
            </div>
          ) : displayItems.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-text-muted">Još nemate kreiranih članaka.</p>
              {canManageNews ? (
                <Link href="/admin/vijesti/novo" className={`${buttonVariants({ size: 'sm' })} mt-3`}>
                  Napiši prvu vijest
                </Link>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs text-text-muted">
                    <th scope="col" className="pb-2 pr-3 font-medium">Naslov</th>
                    <th scope="col" className="pb-2 pr-3 font-medium">Status</th>
                    <th scope="col" className="pb-2 text-right font-medium">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {displayItems.slice(0, 12).map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-3">
                        <p className="max-w-md truncate font-medium text-text">{item.title}</p>
                        <p className="text-xs text-text-muted">
                          {item.category?.name ?? 'Bez kategorije'}
                        </p>
                      </td>
                      <td className="py-3 pr-3">
                        <span className="rounded-full bg-surface-deep px-2.5 py-1 text-xs font-medium text-text">
                          {STATUS_LABELS[item.status] ?? item.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-2">
                          {canManageNews ? (
                            <Link
                              href={`/admin/vijesti/${item.id}/uredi`}
                              className={buttonVariants({ size: 'sm', variant: 'outline' })}
                            >
                              <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                              Uredi
                            </Link>
                          ) : null}
                          {canSubmitNews && item.status === 'DRAFT' ? (
                            <Button
                              size="sm"
                              disabled={submitForReview.isPending}
                              onClick={() => submitForReview.mutate(item.id)}
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              Predaj na pregled
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
