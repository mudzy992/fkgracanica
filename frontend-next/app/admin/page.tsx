'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getApiUrl } from '../../lib/media';
import { hasAnyPermission } from '../../lib/permissions';
import { roleLanding } from '../../lib/role-home';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Skeleton } from '../../components/ui/skeleton';
import { Button } from '../../components/ui/button';
import { useAuth } from '../../lib/auth';

type Kpis = Record<string, number>;

const KPI_LABELS: Record<string, string> = {
  users: 'Korisnici',
  members: 'Članovi',
  activeMemberships: 'Aktivna članstva',
  publishedNews: 'Objavljene vijesti',
  matches: 'Utakmice',
  goals: 'Postignuti golovi',
  ticketsSold: 'Prodate ulaznice',
  pendingNews: 'Vijesti na pregledu',
  pendingGalleries: 'Galerije na pregledu',
  pendingLive: 'Live izvještaji na pregledu',
  pendingMemberships: 'Članstva na pregledu',
  unreadInbox: 'Nepročitane poruke',
  uniqueVisitorsWeb: 'Web posjete (30 dana)',
  uniqueVisitorsMobile: 'Mobile posjete (30 dana)',
  uniqueVisitorsTotal30d: 'Ukupne posjete (30 dana)',
};

async function fetchKpis(): Promise<Kpis> {
  const res = await fetch(`${getApiUrl()}/dashboard/kpis`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Ne mogu učitati pregled (${res.status}).`);
  return (await res.json()) as Kpis;
}

function RoleLanding({ destination }: { destination: string }) {
  const router = useRouter();
  useEffect(() => router.replace(destination), [destination, router]);
  return <div aria-busy="true" className="space-y-4"><Skeleton className="h-10 w-56" /><Skeleton className="h-64 w-full" /></div>;
}

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const permissions = user?.permissions ?? [];
  const isAdmin = permissions.includes('dashboard.read');
  const { data, isLoading, isError, error, refetch, isFetching, dataUpdatedAt } = useQuery({
    queryKey: ['admin', 'dashboard', 'kpis'],
    queryFn: fetchKpis,
    enabled: !!user && isAdmin,
  });

  if (authLoading || !user) return <Skeleton className="h-64 w-full" />;
  if (!isAdmin) return <RoleLanding destination={roleLanding(permissions)} />;

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' })
    : null;
  const quickLinks = [
    { label: 'Pregled vijesti', href: '/admin/vijesti', perms: ['news.manage', 'news.submit', 'news.approve'] },
    { label: 'Pregled galerija', href: '/admin/galerija', perms: ['gallery.manage', 'gallery.approve'] },
    { label: 'Live desk', href: '/admin/live', perms: ['live.manage', 'live.approve'] },
    { label: 'Finansije', href: '/admin/finance', perms: ['finance.read'] },
  ].filter((item) => hasAnyPermission(permissions, item.perms));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">Kontrolna tabla</h1>
        <p className="mt-1 text-sm text-text-muted">Administrator · {user.email}</p>
        {lastUpdated ? (
          <div className="mt-3 flex items-center gap-3 text-xs text-text-muted">
            <span>Ažurirano u {lastUpdated}</span>
            <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
              {isFetching ? 'Učitavanje…' : 'Osvježi'}
            </Button>
          </div>
        ) : null}
      </header>

      {isError ? (
        <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-center">
          <p className="text-sm text-text">{error instanceof Error ? error.message : 'Greška pri učitavanju kontrolne table.'}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void refetch()} disabled={isFetching}>
            Pokušaj ponovo
          </Button>
        </div>
      ) : isLoading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Učitavanje KPI podataka">
          {Array.from({ length: 8 }).map((_, index) => (
            <Card key={index} className="h-[118px]"><CardHeader><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-8 w-16" /></CardContent></Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(data).map(([key, value]) => (
            <Card key={key} className="transition-colors hover:border-primary/25">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-text-muted">{KPI_LABELS[key] ?? key}</CardTitle>
                <span className="text-xs text-text-muted" aria-hidden="true">30d</span>
              </CardHeader>
              <CardContent><p className="text-3xl font-bold tabular-nums text-primary-light">{value.toLocaleString('bs-BA')}</p></CardContent>
            </Card>
          ))}
        </div>
      )}

      {quickLinks.length > 0 ? (
        <Card>
          <CardHeader><CardTitle className="text-base">Brze prečice</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {quickLinks.map((item) => (
              <Link key={item.href} href={item.href} className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-subtle)] px-4 text-sm font-semibold transition-colors hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                {item.label}
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
