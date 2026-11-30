'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { buttonVariants } from '../../../components/ui/button-variants';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { GalleryRecord } from '../../../lib/gallery-admin-model';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';

const GALLERY_KEY = ['admin', 'gallery'] as const;
const FILTERS = [
  { value: '', label: 'Sve' },
  { value: 'PENDING', label: 'Na pregledu' },
  { value: 'DRAFT', label: 'Nacrti' },
  { value: 'PUBLISHED', label: 'Objavljeno' },
  { value: 'ARCHIVED', label: 'Arhivirano' },
];
const STATUS: Record<string, string> = {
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

export default function GalerijaAdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission(user?.permissions, 'gallery.manage');
  const canApprove = hasPermission(user?.permissions, 'gallery.approve');
  const [status, setStatus] = useState('');
  const [actionError, setActionError] = useState('');
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  const list = useQuery({
    queryKey: [...GALLERY_KEY, status],
    queryFn: () => api<GalleryRecord[]>(`/gallery${query.size ? `?${query}` : ''}`),
  });
  const publish = useMutation({
    mutationFn: (id: string) =>
      api(`/gallery/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'PUBLISHED' }),
      }),
    onSuccess: async () => {
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: GALLERY_KEY });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/gallery/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: GALLERY_KEY });
    },
  });
  const pending = publish.isPending || remove.isPending;
  const act = async (action: () => Promise<unknown>) => {
    setActionError('');
    try {
      await action();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Akcija nije uspjela.');
    }
  };
  const deleteGallery = (gallery: GalleryRecord) => {
    if (
      window.confirm(
        `Trajno obrisati album „${gallery.title}”? Sve fotografije u njemu će se ukloniti.`,
      )
    )
      void act(() => remove.mutateAsync(gallery.id));
  };

  if (!canManage && !canApprove)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Za pregled galerija potrebna je gallery.manage ili gallery.approve.
        </p>
      </Card>
    );

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Galerija</h1>
          <p className="mt-1 text-sm text-text-muted">
            Upravljajte albumima, fotografijama i redoslijedom prikaza.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManage ? (
            <Link href="/admin/galerija/novo" className={buttonVariants({ size: 'sm' })}>
              + Novi album
            </Link>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            disabled={list.isFetching}
            onClick={() => void list.refetch()}
          >
            {list.isFetching ? 'Učitavanje…' : 'Osvježi'}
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
      <Card
        className="flex flex-wrap gap-2 p-3"
        role="tablist"
        aria-label="Filter albuma po statusu"
      >
        {FILTERS.map((filter) => (
          <Button
            key={filter.value}
            role="tab"
            aria-selected={status === filter.value}
            size="sm"
            variant={status === filter.value ? 'default' : 'outline'}
            onClick={() => setStatus(filter.value)}
          >
            {filter.label}
          </Button>
        ))}
      </Card>
      {list.isLoading ? (
        <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-surface-deep" />
          ))}
        </div>
      ) : list.isError ? (
        <Card className="p-8 text-center">
          <p role="alert" className="text-sm text-danger">
            Galerije nije moguće učitati.
          </p>
          <Button className="mt-3" size="sm" variant="outline" onClick={() => void list.refetch()}>
            Pokušaj ponovo
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(list.data ?? []).map((gallery) => {
            const cover = gallery.photos?.[0];
            return (
              <Card key={gallery.id} className="overflow-hidden">
                <Link
                  href={
                    canManage ? `/admin/galerija/${gallery.id}/uredi` : `/galerija/${gallery.slug}`
                  }
                  className="block"
                  aria-label={
                    canManage ? `Uredi album ${gallery.title}` : `Otvori album ${gallery.title}`
                  }
                >
                  <div className="relative aspect-[16/9] bg-surface-deep">
                    {cover ? (
                      <img
                        src={mediaUrl(cover.path, 'medium')}
                        alt={cover.caption ?? gallery.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-text-muted">
                        Nema fotografija
                      </div>
                    )}
                    <span
                      className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-medium ${gallery.status === 'PUBLISHED' ? 'bg-green-500/90 text-white' : gallery.status === 'PENDING' ? 'bg-amber-500/90 text-white' : 'bg-background/90 text-text'}`}
                    >
                      {STATUS[gallery.status] ?? gallery.status}
                    </span>
                  </div>
                  <div className="p-4">
                    <h2 className="truncate font-semibold">{gallery.title}</h2>
                    <p className="mt-1 line-clamp-2 min-h-10 text-sm text-text-muted">
                      {gallery.description || 'Bez opisa.'}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs text-text-muted">
                      <span>{gallery.photos?.length ?? 0} fotografija</span>
                      <span>
                        {gallery.createdAt
                          ? new Date(gallery.createdAt).toLocaleDateString('bs-BA')
                          : ''}
                      </span>
                    </div>
                  </div>
                </Link>
                <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--border-subtle)] p-3">
                  {canManage ? (
                    <Link
                      href={`/admin/galerija/${gallery.id}/uredi`}
                      className={buttonVariants({ size: 'sm', variant: 'outline' })}
                    >
                      Uredi
                    </Link>
                  ) : null}
                  {gallery.status !== 'PUBLISHED' && canApprove ? (
                    <Button
                      size="sm"
                      disabled={pending}
                      onClick={() => void act(() => publish.mutateAsync(gallery.id))}
                    >
                      Objavi
                    </Button>
                  ) : null}
                  {canManage ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={pending}
                      onClick={() => deleteGallery(gallery)}
                    >
                      Obriši
                    </Button>
                  ) : null}
                </div>
              </Card>
            );
          })}
          {!(list.data ?? []).length ? (
            <Card className="p-10 text-center text-sm text-text-muted sm:col-span-2 xl:col-span-3">
              Nema albuma za odabrani status.
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
