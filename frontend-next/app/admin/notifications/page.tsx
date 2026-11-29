'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, CheckCircle, Info, AlertTriangle } from 'lucide-react';
import { getApiUrl } from '@/lib/media';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  type?: 'info' | 'success' | 'warning' | string | null;
  isRead: boolean;
  createdAt: string;
  metadata?: { path?: string } | null;
};
type NotificationPage = {
  data: NotificationItem[];
  meta: { total: number; page: number; limit: number; totalPages: number };
};

const ICONS = { info: Info, success: CheckCircle, warning: AlertTriangle } as const;

async function fetchPage(page: number): Promise<NotificationPage> {
  const response = await fetch(`${getApiUrl()}/notifications?page=${page}&limit=20`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Obavještenja se nisu učitala (${response.status}).`);
  return (await response.json()) as NotificationPage;
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Nepoznat datum' : date.toLocaleString('bs-BA', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function NotificationsPage() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin', 'notifications', page], queryFn: () => fetchPage(page), staleTime: 30_000 });
  const markOne = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`${getApiUrl()}/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
      if (!response.ok) throw new Error('Obavještenje nije moguće označiti kao pročitano.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] }),
  });
  const markAll = useMutation({
    mutationFn: async () => {
      const response = await fetch(`${getApiUrl()}/notifications/read-all`, { method: 'PATCH' });
      if (!response.ok) throw new Error('Obavještenja nije moguće označiti kao pročitana.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] }),
  });
  const data = query.data;
  const unread = data?.data.filter((item) => !item.isRead).length ?? 0;

  return (
    <section className="space-y-6" aria-labelledby="notifications-title">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">Lični inbox</p>
          <h1 id="notifications-title" className="mt-1 font-display text-2xl font-bold">Obavještenja</h1>
          <p className="mt-1 text-sm text-text-muted">Pregled novih aktivnosti i važnih obavijesti.</p>
        </div>
        <Button variant="outline" onClick={() => markAll.mutate()} disabled={!unread || markAll.isPending || query.isFetching}>
          <CheckCheck aria-hidden className="h-4 w-4" />
          {markAll.isPending ? 'Ažuriranje…' : 'Označi sve pročitanim'}
        </Button>
      </header>

      {query.dataUpdatedAt ? <p className="text-xs text-text-muted" aria-live="polite">{data?.meta.total ?? 0} ukupno · {unread} nepročitanih na ovoj stranici</p> : null}
      {query.isError ? (
        <Card className="p-6" role="alert">
          <p className="text-sm text-danger">{query.error instanceof Error ? query.error.message : 'Greška pri učitavanju obavještenja.'}</p>
          <Button className="mt-4" variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>Pokušaj ponovo</Button>
        </Card>
      ) : query.isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Učitavanje obavještenja">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-24 w-full rounded-2xl" />)}</div>
      ) : data?.data.length ? (
        <ul className="space-y-3">
          {data.data.map((item) => {
            const Icon = item.type && item.type in ICONS ? ICONS[item.type as keyof typeof ICONS] : Bell;
            const path = item.metadata?.path?.startsWith('/') ? item.metadata.path : null;
            return (
              <li key={item.id}>
                <Card className={`p-4 sm:p-5 ${item.isRead ? 'opacity-80' : 'border-primary/40 bg-surface'}`}>
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.isRead ? 'bg-surface-deep text-text-muted' : 'bg-primary/15 text-primary-light'}`}>
                      <Icon aria-hidden className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          {path ? <Link href={path} className="font-semibold hover:text-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{item.title}</Link> : <h2 className="font-semibold">{item.title}</h2>}
                          <p className="mt-1 text-sm leading-6 text-text-muted">{item.body}</p>
                        </div>
                        {!item.isRead ? <span className="rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary-light">Novo</span> : null}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <time dateTime={item.createdAt} className="text-xs text-text-muted">{dateLabel(item.createdAt)}</time>
                        {!item.isRead ? <Button variant="ghost" size="sm" onClick={() => markOne.mutate(item.id)} disabled={markOne.isPending || query.isFetching}>Označi pročitano</Button> : null}
                      </div>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : (
        <Card className="grid justify-items-center gap-2 p-10 text-center">
          <Bell aria-hidden className="h-8 w-8 text-text-muted" />
          <h2 className="font-semibold">Nema obavještenja</h2>
          <p className="text-sm text-text-muted">Kada bude novih aktivnosti, pojavit će se ovdje.</p>
        </Card>
      )}

      {markOne.isError || markAll.isError ? <p role="alert" className="text-sm text-danger">{(markOne.error ?? markAll.error) instanceof Error ? (markOne.error ?? markAll.error)?.message : 'Akcija nije uspjela.'}</p> : null}
      {data?.meta && data.meta.totalPages > 1 ? (
        <nav aria-label="Stranice obavještenja" className="flex items-center justify-center gap-3">
          <Button variant="outline" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || query.isFetching}>Prethodna</Button>
          <span aria-live="polite" className="text-sm text-text-muted">Stranica {page} od {data.meta.totalPages}</span>
          <Button variant="outline" onClick={() => setPage((value) => Math.min(data.meta.totalPages, value + 1))} disabled={page >= data.meta.totalPages || query.isFetching}>Sljedeća</Button>
        </nav>
      ) : null}
    </section>
  );
}
