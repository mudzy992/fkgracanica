'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { apiFetch } from '../../lib/api';

type NotificationRow = {
  id: string;
  title?: string | null;
  message?: string | null;
  type?: string | null;
  readAt?: string | null;
  createdAt?: string | null;
};

type NotificationsResponse =
  | NotificationRow[]
  | { items?: NotificationRow[]; data?: NotificationRow[]; unreadCount?: number };

export const NOTIFICATION_POLL_INTERVAL_MS = 30_000;

function extractItems(payload: NotificationsResponse | undefined): NotificationRow[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.data)) return payload.data;
  return [];
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Q3 decision: BFF polling every 30s (uses existing REST endpoint only).
  const { data, isLoading, isError, refetch } = useQuery<NotificationsResponse>({
    queryKey: ['admin-notifications-bell'],
    queryFn: () => apiFetch('/notifications?unreadOnly=true&limit=10'),
    refetchInterval: NOTIFICATION_POLL_INTERVAL_MS,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  const unreadItems = extractItems(data);
  const unreadCount =
    !Array.isArray(data) && typeof data?.unreadCount === 'number'
      ? data.unreadCount
      : unreadItems.length;

  const markRead = useMutation({
    mutationFn: (id: string) => apiFetch(`/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-notifications-bell'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllRead = useMutation({
    mutationFn: () => apiFetch('/notifications/read-all', { method: 'PATCH' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-notifications-bell'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-surface-deep text-text transition hover:border-primary/40 hover:text-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        aria-label={
          unreadCount > 0
            ? `Obavještenja (${unreadCount} nepročitanih)`
            : 'Obavještenja (nema nepročitanih)'
        }
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Nepročitana obavještenja"
          className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--border-subtle)] bg-surface p-3 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-semibold text-text">Obavještenja</h2>
            {unreadItems.length > 0 ? (
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary-light hover:underline disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Označi sve
              </button>
            ) : null}
          </div>

          <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
            {isLoading ? (
              <p className="py-4 text-center text-xs text-text-muted">Učitavanje…</p>
            ) : isError ? (
              <div className="py-3 text-center">
                <p className="text-xs text-danger">Greška pri učitavanju obavještenja.</p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="mt-1 text-xs text-primary-light hover:underline"
                >
                  Pokušaj ponovo
                </button>
              </div>
            ) : unreadItems.length === 0 ? (
              <p className="py-4 text-center text-xs text-text-muted">
                Nema novih obavještenja.
              </p>
            ) : (
              unreadItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-surface-deep/60 p-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-text">
                      {item.title || item.type || 'Obavještenje'}
                    </p>
                    {item.message ? (
                      <p className="mt-0.5 line-clamp-2 text-text-muted">{item.message}</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => markRead.mutate(item.id)}
                    disabled={markRead.isPending}
                    aria-label="Označi kao pročitano"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-primary/15 hover:text-primary-light"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="mt-2 border-t border-[var(--border-subtle)] pt-2 text-right">
            <Link
              href="/admin/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-primary-light hover:underline"
            >
              Sva obavještenja →
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
