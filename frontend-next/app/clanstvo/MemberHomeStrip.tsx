'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatSarajevoDateTime } from '@/lib/public-date';
import { membershipStatusLabel, type MembershipRow } from '@/lib/membership-public';

type NextMatch = { id: string; scheduledAt: string; homeClub?: { name?: string | null } | null; awayClub?: { name?: string | null } | null };
export function MemberHomeStrip({ current, onExpired }: { current?: MembershipRow; onExpired: () => void }) {
  const [next, setNext] = useState<NextMatch | null | undefined>();
  const [unread, setUnread] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/backend/public/next-home-match', { signal: controller.signal, cache: 'no-store' }).then((res) => { if (!res.ok) throw new Error('next match unavailable'); return res.json() as Promise<NextMatch | null>; }).then(setNext).catch(() => { if (!controller.signal.aborted) console.warn('Next match unavailable'); });
    fetch('/api/backend/notifications?unreadOnly=true&page=1', { signal: controller.signal, credentials: 'same-origin', cache: 'no-store' }).then((res) => { if (res.status === 401 || res.status === 403) { onExpired(); throw new Error('session-expired'); } if (!res.ok) throw new Error('notifications unavailable'); return res.json() as Promise<{ meta?: { total?: number }; data?: unknown[] }>; }).then((data) => setUnread(data.meta?.total ?? data.data?.length ?? 0)).catch(() => { if (!controller.signal.aborted) console.warn('Notifications unavailable'); });
    return () => controller.abort();
  }, [onExpired]);
  const card = 'glass-card rounded-2xl border border-[var(--border-subtle)] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-premium p-4';
  return <div className="mb-6 grid gap-3 sm:grid-cols-3"><div className={card}><p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Članarina</p><p className="mt-2 text-lg font-semibold">{current ? membershipStatusLabel(current.status) : 'Niste član'}</p><p className="mt-1 text-xs text-text-muted">{current?.card ? `Kartica ${current.card.cardNumber}` : 'Digitalna kartica nakon aktivacije'}</p></div><Link href={next ? `/utakmice/${encodeURIComponent(next.id)}` : '/ulaznice'} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><div className={`${card} h-full`}><p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Sljedeća utakmica</p><p className="mt-2 text-lg font-semibold">{next ? `${next.homeClub?.name ?? 'Domaćin'} – ${next.awayClub?.name ?? 'Gost'}` : next === null ? 'Nema zakazane utakmice' : '—'}</p><p className="mt-1 text-xs text-text-muted">{next ? formatSarajevoDateTime(next.scheduledAt) : next === null ? 'Ulaznice kad bude raspored' : '—'}</p></div></Link><div className={card}><p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Obavijesti</p><p className="mt-2 text-lg font-semibold tabular-nums">{unread ?? '—'}</p><p className="mt-1 text-xs text-text-muted">Nepročitane — zvono u headeru</p></div></div>;
}
