'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  FileText,
  Mail,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { hasAnyPermission, hasPermission } from '../../../lib/permissions';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Skeleton } from '../../ui/skeleton';

type Kpis = Record<string, number>;

type AuditEntry = {
  id: string;
  action: string;
  createdAt: string;
  actor?: { email?: string | null } | null;
  entity?: string | null;
};

type AuditResponse = {
  data?: AuditEntry[];
  items?: AuditEntry[];
};

const AUDIT_LABELS: Record<string, string> = {
  'settings.update': 'Izmjena postavki',
  'rbac.role.permissions.update': 'Izmjena dozvola uloge',
  'rbac.role.create': 'Kreiranje uloge',
  'rbac.role.delete': 'Brisanje uloge',
  'users.create': 'Kreiranje korisnika',
  'users.update': 'Izmjena korisnika',
  'users.delete': 'Brisanje korisnika',
  'auth.login': 'Prijava na sistem',
  'auth.logout': 'Odjava sa sistema',
  'authz.denied': 'Odbijen pristup (RBAC)',
};

const SECONDARY_KPI_LABELS: Record<string, string> = {
  users: 'Ukupno korisnika',
  members: 'Registrovani članovi',
  publishedNews: 'Objavljene vijesti',
  matches: 'Utakmice u bazi',
  goals: 'Postignuti golovi',
  pendingGalleries: 'Galerije na pregledu',
  pendingLive: 'Live izvještaji na čekanju',
  pendingMemberships: 'Članstva na pregledu',
  uniqueVisitorsTotal30d: 'Posjete (30 dana)',
};

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString('bs-BA', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AdminDashboard({
  email,
  permissions,
}: {
  email: string;
  permissions: readonly string[];
}) {
  const canReadDashboard = hasPermission(permissions, 'dashboard.read');
  const canReadAudit = hasPermission(permissions, 'audit.read');

  const kpisQuery = useQuery<Kpis>({
    queryKey: ['admin', 'dashboard', 'kpis'],
    queryFn: () => apiFetch('/dashboard/kpis'),
    enabled: canReadDashboard,
  });

  const auditQuery = useQuery<AuditEntry[]>({
    queryKey: ['admin', 'dashboard', 'recent-audit'],
    queryFn: async () => {
      const payload = (await apiFetch('/audit?page=1&limit=8')) as AuditResponse | AuditEntry[];
      if (Array.isArray(payload)) return payload;
      return payload.data ?? payload.items ?? [];
    },
    enabled: canReadAudit,
  });

  const kpis = kpisQuery.data ?? {};
  const lastUpdated = kpisQuery.dataUpdatedAt
    ? new Date(kpisQuery.dataUpdatedAt).toLocaleTimeString('bs-BA', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const primaryCards = [
    {
      label: 'Aktivna članstva',
      value: kpis.activeMemberships ?? 0,
      href: '/admin/clanstvo-admin',
      perm: ['membership.manage'],
      icon: Users,
    },
    {
      label: 'Prodate ulaznice',
      value: kpis.ticketsSold ?? 0,
      href: '/admin/ulaznice-admin',
      perm: ['ticketing.manage'],
      icon: Ticket,
    },
    {
      label: 'Vijesti na pregledu',
      value: kpis.pendingNews ?? 0,
      href: '/admin/vijesti',
      perm: ['news.approve', 'news.manage'],
      icon: FileText,
    },
    {
      label: 'Nepročitane poruke',
      value: kpis.unreadInbox ?? 0,
      href: '/admin/komunikacije',
      perm: ['contact.read', 'newsletter.read'],
      icon: Mail,
    },
  ];

  const systemLinks = [
    { label: 'Korisnici i uloge', href: '/admin/korisnici', perms: ['users.read', 'rbac.read'] },
    { label: 'Postavke sistema', href: '/admin/postavke', perms: ['settings.read'] },
    { label: 'Stanje platforme', href: '/admin/stanje', perms: ['dashboard.read'] },
    { label: 'Finansije', href: '/admin/finance', perms: ['finance.read'] },
    { label: 'Analitika', href: '/admin/analitika', perms: ['analytics.read'] },
    { label: 'Audit zapisnik', href: '/admin/audit', perms: ['audit.read'] },
    { label: 'Android izdanja', href: '/admin/app-releases', perms: ['app-releases.manage'] },
  ].filter((item) => hasAnyPermission(permissions, item.perms));

  const secondaryEntries = Object.entries(SECONDARY_KPI_LABELS).filter(
    ([key]) => typeof kpis[key] === 'number',
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-text">Administratorska kontrolna tabla</h1>
          <p className="mt-1 truncate text-sm text-text-muted">
            Komandni centar · {email}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-text-muted">
          {lastUpdated ? <span>Ažurirano u {lastUpdated}</span> : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void kpisQuery.refetch();
              if (canReadAudit) void auditQuery.refetch();
            }}
            disabled={kpisQuery.isFetching || auditQuery.isFetching}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {kpisQuery.isFetching ? 'Osvježavanje…' : 'Osvježi'}
          </Button>
        </div>
      </header>

      {/* Primary 4 KPI cards */}
      {kpisQuery.isError ? (
        <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-center">
          <p className="text-sm text-text">
            {kpisQuery.error instanceof Error
              ? kpisQuery.error.message
              : 'Greška pri učitavanju ključnih pokazatelja.'}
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
        <section aria-label="Ključni pokazatelji" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {primaryCards.map((card) => {
            const Icon = card.icon;
            const canOpen = hasAnyPermission(permissions, card.perm);
            const body = (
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
                  {canOpen ? (
                    <ArrowRight className="h-4 w-4 text-text-muted" aria-hidden="true" />
                  ) : null}
                </CardContent>
              </Card>
            );
            return canOpen ? (
              <Link key={card.label} href={card.href} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                {body}
              </Link>
            ) : (
              <div key={card.label}>{body}</div>
            );
          })}
        </section>
      )}

      {/* System shortcuts + Audit feed */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
          {systemLinks.length > 0 ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base">Sistemske prečice</CardTitle>
                <ShieldCheck className="h-4 w-4 text-primary-light" aria-hidden="true" />
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {systemLinks.map((item) => (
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
          ) : null}

          {secondaryEntries.length > 0 ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Operativni pregled</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-[var(--border-subtle)]">
                {secondaryEntries.map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="truncate text-text-muted">{label}</span>
                    <span className="font-semibold tabular-nums text-text">
                      {(kpis[key] ?? 0).toLocaleString('bs-BA')}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>

        {canReadAudit ? (
          <Card className="lg:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary-light" aria-hidden="true" />
                <CardTitle className="text-base">Posljednje sistemske aktivnosti (Audit)</CardTitle>
              </div>
              <Link
                href="/admin/audit"
                className="text-xs font-medium text-primary-light hover:underline"
              >
                Kompletan zapisnik →
              </Link>
            </CardHeader>
            <CardContent>
              {auditQuery.isLoading ? (
                <div className="space-y-2.5" aria-busy="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : auditQuery.isError ? (
                <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-center">
                  <p className="text-xs text-danger">Greška pri učitavanju audit zapisa.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => void auditQuery.refetch()}
                  >
                    Pokušaj ponovo
                  </Button>
                </div>
              ) : !auditQuery.data?.length ? (
                <p className="py-8 text-center text-sm text-text-muted">
                  Nema zabilježenih sistemskih aktivnosti.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-left text-xs text-text-muted">
                        <th scope="col" className="pb-2 pr-3 font-medium">Akcija</th>
                        <th scope="col" className="pb-2 pr-3 font-medium">Korisnik</th>
                        <th scope="col" className="pb-2 font-medium text-right">Vrijeme</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {auditQuery.data.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2.5 pr-3 font-medium text-text">
                            {AUDIT_LABELS[row.action] ?? row.action}
                          </td>
                          <td className="max-w-44 truncate py-2.5 pr-3 text-xs text-text-muted">
                            {row.actor?.email ?? '—'}
                          </td>
                          <td className="whitespace-nowrap py-2.5 text-right text-xs tabular-nums text-text-muted">
                            {formatTimestamp(row.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
