'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider, useMutation, useQuery } from '@tanstack/react-query';
import { CreditCard, LogOut, RefreshCw, Settings, Ticket, User as UserIcon } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { AuthProvider, useAuth } from '../../lib/auth';
import { canRevealMemberTicketQr } from '../../lib/member-portal-model';
import {
  membershipStatusLabel,
  pickCurrentMembership,
  type MembershipRow,
} from '../../lib/membership-public';
import { Button } from '../ui/button';
import { buttonVariants } from '../ui/button-variants';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Skeleton } from '../ui/skeleton';
import { QrCodeImage } from './QrCodeImage';

type TicketItem = {
  id: string;
  qrCode?: string | null;
  status: string;
  category?: string | null;
  price?: number | string | null;
  match?: {
    id?: string;
    scheduledAt?: string | null;
    venue?: string | null;
    homeClub?: { name?: string | null } | null;
    awayClub?: { name?: string | null } | null;
  } | null;
};

type TicketOrder = {
  id: string;
  status: string;
  totalAmount?: number | string | null;
  createdAt?: string | null;
  tickets?: TicketItem[];
};

const TICKET_STATUS_LABELS: Record<string, string> = {
  PAID: 'Plaćeno',
  PAID_AT_BOX_OFFICE: 'Plaćeno na blagajni',
  USED: 'Iskorišteno',
  RESERVED: 'Rezervisano (čeka uplatu)',
  CANCELLED: 'Otkazano',
  REFUNDED: 'Refundirano',
};

function MemberPortalInner() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [logoutPending, setLogoutPending] = useState(false);
  const [prefSaved, setPrefSaved] = useState<string | null>(null);
  const [notifyLiveMatch, setNotifyLiveMatch] = useState(true);
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [notifyPush, setNotifyPush] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/prijava?next=%2Fmoj-racun');
    }
  }, [isLoading, router, user]);

  const membershipQuery = useQuery<MembershipRow[]>({
    queryKey: ['member-portal', 'membership'],
    queryFn: async () => {
      const data = (await apiFetch('/membership/me')) as MembershipRow[] | MembershipRow | null;
      if (!data) return [];
      return Array.isArray(data) ? data : [data];
    },
    enabled: Boolean(user),
  });

  const ordersQuery = useQuery<TicketOrder[]>({
    queryKey: ['member-portal', 'orders'],
    queryFn: async () => {
      const data = (await apiFetch('/ticketing/orders')) as TicketOrder[] | { data?: TicketOrder[] };
      return Array.isArray(data) ? data : (data.data ?? []);
    },
    enabled: Boolean(user),
  });

  const updatePrefs = useMutation({
    mutationFn: () =>
      apiFetch('/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ notifyLiveMatch, notifyInApp, notifyPush }),
      }),
    onSuccess: () => {
      setPrefSaved('Postavke obavijesti su sačuvane.');
    },
  });

  if (isLoading || !user) {
    return (
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6" aria-busy="true">
        <Skeleton className="h-14 w-64" />
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-52 w-full" />
      </main>
    );
  }

  const currentMembership = pickCurrentMembership(membershipQuery.data ?? []);
  const allTickets = (ordersQuery.data ?? []).flatMap((order) =>
    (order.tickets ?? []).map((ticket) => ({ ...ticket, orderId: order.id, orderStatus: order.status })),
  );
  const displayName =
    `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.email;

  async function handleLogout() {
    setLogoutPending(true);
    try {
      await logout();
      router.replace('/');
    } finally {
      setLogoutPending(false);
    }
  }

  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-8 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-light">
              Članski portal
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Moj račun</h1>
            <p className="mt-1 truncate text-sm text-text-muted">{displayName}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void membershipQuery.refetch();
                void ordersQuery.refetch();
              }}
              disabled={membershipQuery.isFetching || ordersQuery.isFetching}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Osvježi
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={logoutPending}
              onClick={() => void handleLogout()}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {logoutPending ? 'Odjava…' : 'Odjava'}
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {/* 1. Digitalna članska kartica */}
        <section aria-label="Digitalna članska kartica">
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="h-4 w-4 text-primary-light" aria-hidden="true" />
                Digitalna članska kartica
              </CardTitle>
              <Link
                href="/clanstvo"
                className="text-xs font-medium text-primary-light hover:underline"
              >
                Detalji članstva →
              </Link>
            </CardHeader>
            <CardContent>
              {membershipQuery.isLoading ? (
                <Skeleton className="h-36 w-full" />
              ) : membershipQuery.isError ? (
                <p role="alert" className="text-sm text-danger">
                  Članski podaci trenutno nisu dostupni.
                </p>
              ) : !currentMembership ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-[var(--border-subtle)] p-5">
                  <div>
                    <p className="font-medium text-text">Još nemate aktivnu člansku karticu.</p>
                    <p className="mt-1 text-sm text-text-muted">
                      Učlanite se u FK Gračanica i ostvarite digitalnu QR karticu i popuste na ulaznice.
                    </p>
                  </div>
                  <Link href="/clanstvo" className={buttonVariants({ size: 'sm' })}>
                    Postani član
                  </Link>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-primary/30 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-6 text-white">
                  <div className="space-y-2">
                    <span className="inline-flex rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                      {membershipStatusLabel(currentMembership.status, 'bs')}
                    </span>
                    <h2 className="font-display text-xl font-bold">{displayName}</h2>
                    <p className="text-sm text-slate-300">
                      Broj kartice:{' '}
                      <strong className="font-mono text-white">
                        {currentMembership.card?.cardNumber ?? 'Na čekanju izdavanja'}
                      </strong>
                    </p>
                    {currentMembership.endDate ? (
                      <p className="text-xs text-slate-300">
                        Vrijedi do:{' '}
                        {new Date(currentMembership.endDate).toLocaleDateString('bs-BA')}
                      </p>
                    ) : null}
                  </div>
                  {currentMembership.status === 'ACTIVE' && currentMembership.card?.qrCode ? (
                    <div className="flex flex-col items-center gap-1.5">
                      <QrCodeImage
                        value={currentMembership.card.qrCode}
                        label="QR kod članske kartice"
                        size={140}
                      />
                      <span className="text-[11px] text-slate-300">Pokažite na ulazu</span>
                    </div>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* 2. Kupljene ulaznice sa QR kodom */}
        <section aria-label="Moje ulaznice">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Ticket className="h-4 w-4 text-primary-light" aria-hidden="true" />
                Moje ulaznice ({allTickets.length})
              </CardTitle>
              <Link
                href="/ulaznice"
                className="text-xs font-medium text-primary-light hover:underline"
              >
                Kupi ulaznice →
              </Link>
            </CardHeader>
            <CardContent>
              {ordersQuery.isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-28 w-full" />
                  <Skeleton className="h-28 w-full" />
                </div>
              ) : ordersQuery.isError ? (
                <p role="alert" className="text-sm text-danger">
                  Ulaznice trenutno nisu dostupne.
                </p>
              ) : allTickets.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-[var(--border-subtle)] p-5">
                  <p className="text-sm text-text-muted">Nemate kupljenih ulaznica na ovom računu.</p>
                  <Link href="/ulaznice" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
                    Pregledaj utakmice
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {allTickets.map((ticket) => {
                    const showQr = canRevealMemberTicketQr(ticket.status, ticket.qrCode ?? undefined);
                    return (
                      <article
                        key={ticket.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-surface-deep/50 p-4"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <span className="inline-flex rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary-light">
                            {TICKET_STATUS_LABELS[ticket.status] ?? ticket.status}
                          </span>
                          <h3 className="font-semibold text-text">
                            {ticket.match?.homeClub?.name ?? 'FK Gračanica'} –{' '}
                            {ticket.match?.awayClub?.name ?? 'Gost'}
                          </h3>
                          <p className="text-xs text-text-muted">
                            {ticket.category ?? 'Ulaznica'}
                            {ticket.match?.scheduledAt
                              ? ` · ${new Date(ticket.match.scheduledAt).toLocaleString('bs-BA')}`
                              : ''}
                          </p>
                          {!showQr ? (
                            <p className="pt-1 text-xs text-warning">
                              QR kod postaje dostupan nakon potvrde uplate.
                            </p>
                          ) : null}
                        </div>
                        {showQr && ticket.qrCode ? (
                          <QrCodeImage
                            value={ticket.qrCode}
                            label={`QR kod ulaznice ${ticket.id.slice(0, 8)}`}
                            size={112}
                          />
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* 3. Profil i postavke obavijesti */}
        <section aria-label="Profil i postavke" className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <UserIcon className="h-4 w-4 text-primary-light" aria-hidden="true" />
                Podaci računa
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <span className="text-text-muted">Ime i prezime: </span>
                <span className="font-medium text-text">{displayName}</span>
              </p>
              <p>
                <span className="text-text-muted">Email: </span>
                <span className="font-medium text-text">{user.email}</span>
              </p>
              <p className="pt-2 text-xs text-text-muted">
                Za promjenu lozinke ili email adrese obratite se administraciji kluba putem{' '}
                <Link href="/kontakt" className="text-primary-light hover:underline">
                  kontakt stranice
                </Link>
                .
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Settings className="h-4 w-4 text-primary-light" aria-hidden="true" />
                Postavke obavijesti
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span>Obavijesti o utakmicama uživo</span>
                <input
                  type="checkbox"
                  checked={notifyLiveMatch}
                  onChange={(e) => {
                    setPrefSaved(null);
                    setNotifyLiveMatch(e.target.checked);
                  }}
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span>Obavijesti unutar aplikacije</span>
                <input
                  type="checkbox"
                  checked={notifyInApp}
                  onChange={(e) => {
                    setPrefSaved(null);
                    setNotifyInApp(e.target.checked);
                  }}
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span>Push obavijesti</span>
                <input
                  type="checkbox"
                  checked={notifyPush}
                  onChange={(e) => {
                    setPrefSaved(null);
                    setNotifyPush(e.target.checked);
                  }}
                />
              </label>
              {prefSaved ? (
                <p role="status" className="text-xs text-emerald-500">
                  {prefSaved}
                </p>
              ) : null}
              {updatePrefs.isError ? (
                <p role="alert" className="text-xs text-danger">
                  Čuvanje postavki nije uspjelo.
                </p>
              ) : null}
              <Button
                type="button"
                size="sm"
                disabled={updatePrefs.isPending}
                onClick={() => updatePrefs.mutate()}
              >
                {updatePrefs.isPending ? 'Spremanje…' : 'Sačuvaj postavke'}
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}

export function MemberPortalClient() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemberPortalInner />
      </AuthProvider>
    </QueryClientProvider>
  );
}
