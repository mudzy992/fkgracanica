'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  FileText,
  Images,
  Mail,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { hasAnyPermission, hasPermission } from '../../../lib/permissions';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Skeleton } from '../../ui/skeleton';

type Kpis = Record<string, number>;

export function ModeratorDashboard({
  email,
  permissions,
}: {
  email: string;
  permissions: readonly string[];
}) {
  const canReadDashboard = hasPermission(permissions, 'dashboard.read');

  // Strict RBAC hygiene: Moderator queries only dashboard KPIs (never system-only routes).
  const kpisQuery = useQuery<Kpis>({
    queryKey: ['admin', 'moderator', 'kpis'],
    queryFn: () => apiFetch('/dashboard/kpis'),
    enabled: canReadDashboard,
  });

  const kpis = kpisQuery.data ?? {};
  const lastUpdated = kpisQuery.dataUpdatedAt
    ? new Date(kpisQuery.dataUpdatedAt).toLocaleTimeString('bs-BA', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const reviewCards = [
    {
      label: 'Vijesti na pregledu',
      value: kpis.pendingNews ?? 0,
      href: '/admin/vijesti',
      perms: ['news.approve', 'news.manage'],
      icon: FileText,
    },
    {
      label: 'Galerije na pregledu',
      value: kpis.pendingGalleries ?? 0,
      href: '/admin/galerija',
      perms: ['gallery.approve', 'gallery.manage'],
      icon: Images,
    },
    {
      label: 'Live izvještaji na čekanju',
      value: kpis.pendingLive ?? 0,
      href: '/admin/live',
      perms: ['live.approve', 'live.manage'],
      icon: Radio,
    },
    {
      label: 'Nepročitane poruke',
      value: kpis.unreadInbox ?? 0,
      href: '/admin/komunikacije',
      perms: ['contact.read', 'newsletter.read'],
      icon: Mail,
    },
  ].filter((item) => hasAnyPermission(permissions, item.perms));

  const workspaceGroups = [
    {
      title: 'Redakcija i sadržaj',
      links: [
        { label: 'Vijesti i odobrenja', href: '/admin/vijesti', perms: ['news.approve', 'news.manage'] },
        { label: 'Foto galerije', href: '/admin/galerija', perms: ['gallery.approve', 'gallery.manage'] },
        { label: 'CMS stranice i meni', href: '/admin/cms', perms: ['cms.manage'] },
        { label: 'Medijska biblioteka', href: '/admin/mediji', perms: ['media.read', 'media.manage', 'media.upload'] },
      ],
    },
    {
      title: 'Takmičenja i klub',
      links: [
        { label: 'Takmičenja i utakmice', href: '/admin/takmicenja', perms: ['competitions.manage', 'matches.manage'] },
        { label: 'Live centar i odobrenja', href: '/admin/live', perms: ['live.approve', 'live.manage'] },
        { label: 'Klub i igrački kadar', href: '/admin/klub', perms: ['clubs.manage', 'players.manage'] },
        { label: 'Sponzori i trofeji', href: '/admin/sponzori', perms: ['sponsors.manage'] },
      ],
    },
    {
      title: 'Publika, članstvo i ulaznice',
      links: [
        { label: 'Članstvo', href: '/admin/clanstvo-admin', perms: ['membership.manage'] },
        { label: 'Ulaznice', href: '/admin/ulaznice-admin', perms: ['ticketing.manage'] },
        { label: 'Kontakt i newsletter', href: '/admin/komunikacije', perms: ['contact.read', 'newsletter.read'] },
        { label: 'Analitika posjeta', href: '/admin/analitika', perms: ['analytics.read'] },
      ],
    },
  ]
    .map((group) => ({
      ...group,
      links: group.links.filter((link) => hasAnyPermission(permissions, link.perms)),
    }))
    .filter((group) => group.links.length > 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-text">Urednički i operativni centar</h1>
          <p className="mt-1 truncate text-sm text-text-muted">Moderator · {email}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-text-muted">
          {lastUpdated ? <span>Ažurirano u {lastUpdated}</span> : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void kpisQuery.refetch()}
            disabled={kpisQuery.isFetching}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {kpisQuery.isFetching ? 'Osvježavanje…' : 'Osvježi'}
          </Button>
        </div>
      </header>

      {kpisQuery.isError ? (
        <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-center">
          <p className="text-sm text-text">
            {kpisQuery.error instanceof Error
              ? kpisQuery.error.message
              : 'Greška pri učitavanju uredničkog pregleda.'}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => void kpisQuery.refetch()}
          >
            Pokušaj ponovo
          </Button>
        </div>
      ) : kpisQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="h-28">
              <CardHeader>
                <Skeleton className="h-4 w-28" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <section aria-label="Redovi za pregled i odobrenje" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {reviewCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                href={card.href}
                className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Card className="h-full transition-colors hover:border-primary/40">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">
                      {card.label}
                    </CardTitle>
                    <Icon className="h-4 w-4 text-primary-light" aria-hidden="true" />
                  </CardHeader>
                  <CardContent className="flex items-end justify-between">
                    <p className="text-3xl font-bold tabular-nums text-primary-light">
                      {card.value.toLocaleString('bs-BA')}
                    </p>
                    <ArrowRight className="h-4 w-4 text-text-muted" aria-hidden="true" />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </section>
      )}

      {workspaceGroups.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-3">
          {workspaceGroups.map((group) => (
            <Card key={group.title}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{group.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {group.links.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex min-h-11 items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-surface-deep/50 px-3.5 text-sm font-medium text-text transition hover:border-primary/40 hover:bg-surface-deep"
                  >
                    <span className="truncate">{item.label}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {kpisQuery.data ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Sažetak aktivnosti</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-deep/40 p-3">
              <p className="text-xs text-text-muted">Objavljene vijesti</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-text">
                {(kpis.publishedNews ?? 0).toLocaleString('bs-BA')}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-deep/40 p-3">
              <p className="text-xs text-text-muted">Aktivna članstva</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-text">
                {(kpis.activeMemberships ?? 0).toLocaleString('bs-BA')}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-deep/40 p-3">
              <p className="text-xs text-text-muted">Prodate ulaznice</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-text">
                {(kpis.ticketsSold ?? 0).toLocaleString('bs-BA')}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-deep/40 p-3">
              <p className="text-xs text-text-muted">Utakmice u bazi</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-text">
                {(kpis.matches ?? 0).toLocaleString('bs-BA')}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
