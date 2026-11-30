'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import {
  canActivateMembership,
  canCancelMembership,
  canRenewMembership,
  canSuspendMembership,
  filterMemberships,
  MEMBERSHIP_FILTERS,
  membershipName,
  membershipStatusLabel,
  type MembershipRow,
  type MembershipStatus,
} from '../../../lib/membership-admin-model';
import {
  Alert,
  api,
  date,
  Info,
  MembershipCardExport,
  MembershipQr,
  message,
  Modal,
} from './MembershipShared';

export function MembershipAdmin() {
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'membership.manage');
  const client = useQueryClient();
  const [filter, setFilter] = useState<'all' | MembershipStatus>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [activate, setActivate] = useState(false);
  const [formError, setFormError] = useState('');
  const [operationError, setOperationError] = useState('');
  const query = useQuery({
    queryKey: ['admin', 'membership'],
    enabled: canManage,
    queryFn: () => api<MembershipRow[]>('/membership'),
  });
  const detail = useQuery({
    queryKey: ['admin', 'membership', detailId],
    enabled: canManage && !!detailId,
    queryFn: () => api<MembershipRow>(`/membership/${detailId}`),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['admin', 'membership'] });
  const create = useMutation({
    mutationFn: () =>
      api<MembershipRow>('/membership/admin', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), activate }),
      }),
    onSuccess: async () => {
      setCreateOpen(false);
      setEmail('');
      setActivate(false);
      setFormError('');
      await refresh();
    },
  });
  const changeStatus = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: 'activate' | 'renew' | 'suspend' | 'cancel';
    }) => api(`/membership/${id}/${action}`, { method: 'PATCH' }),
    onSuccess: async () => {
      setOperationError('');
      await refresh();
      if (detailId) await client.invalidateQueries({ queryKey: ['admin', 'membership', detailId] });
    },
  });
  const entries = filterMemberships(query.data ?? [], filter);
  const startCreate = () => {
    setEmail('');
    setActivate(false);
    setFormError('');
    setCreateOpen(true);
  };
  const submitCreate = () => {
    if (!email.trim()) {
      setFormError('Unesite email korisnika.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Unesite ispravnu email adresu.');
      return;
    }
    setFormError('');
    create.mutate();
  };
  const runAction = (
    row: MembershipRow,
    action: 'activate' | 'renew' | 'suspend' | 'cancel',
    label: string,
  ) => {
    if (window.confirm(`${label} članstvo za ${membershipName(row.user)}?`)) {
      setOperationError('');
      changeStatus.mutate({ id: row.id, action });
    }
  };
  if (!canManage)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">Potrebna je dozvola membership.manage.</p>
      </Card>
    );
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Upravljanje članstvom</h1>
          <p className="mt-1 text-sm text-text-muted">
            Članovi, statusi, obnove i članske kartice.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Osvježi
          </Button>
          <Button size="sm" onClick={startCreate}>
            + Novi član
          </Button>
        </div>
        <MembershipCardExport memberships={entries} />
      </header>
      {operationError || changeStatus.error ? (
        <Alert>
          {operationError || message(changeStatus.error, 'Promjena statusa nije uspjela.')}
        </Alert>
      ) : null}
      {query.isError ? (
        <Alert>
          {message(query.error, 'Članstva nisu učitana.')}{' '}
          <button className="ml-2 underline" onClick={() => void query.refetch()}>
            Pokušaj ponovo
          </button>
        </Alert>
      ) : null}
      <Card
        className="flex flex-wrap gap-2 p-3"
        role="tablist"
        aria-label="Filter statusa članstva"
      >
        {MEMBERSHIP_FILTERS.map((item) => (
          <Button
            key={item.key}
            role="tab"
            aria-selected={filter === item.key}
            size="sm"
            variant={filter === item.key ? 'default' : 'outline'}
            onClick={() => setFilter(item.key)}
          >
            {item.label}
            {item.key === 'all' ? ` (${query.data?.length ?? 0})` : ''}
          </Button>
        ))}
      </Card>
      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div aria-busy="true" className="space-y-3 p-4">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-deep" />
            ))}
          </div>
        ) : !query.isError ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th className="p-3">Član</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Važi do</th>
                  <th className="p-3">Kartica</th>
                  <th className="p-3 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {entries.map((row) => (
                  <tr key={row.id}>
                    <td className="p-3 font-medium">{membershipName(row.user)}</td>
                    <td className="p-3">{row.user?.email ?? '—'}</td>
                    <td className="p-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${row.status === 'ACTIVE' ? 'bg-emerald-500/15 text-emerald-500' : row.status === 'PENDING' ? 'bg-amber-500/15 text-amber-500' : row.status === 'CANCELLED' ? 'bg-surface-deep text-text-muted' : 'bg-danger/10 text-danger'}`}
                      >
                        {membershipStatusLabel(row.status)}
                      </span>
                    </td>
                    <td className="p-3">{date(row.endDate)}</td>
                    <td className="p-3 font-mono text-xs">{row.card?.cardNumber ?? '—'}</td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setDetailId(row.id)}>
                          Detalj
                        </Button>
                        {canActivateMembership(row.status) ? (
                          <Button
                            size="sm"
                            disabled={changeStatus.isPending}
                            onClick={() => runAction(row, 'activate', 'Aktivirati')}
                          >
                            Aktiviraj
                          </Button>
                        ) : null}
                        {canRenewMembership(row.status) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={changeStatus.isPending}
                            onClick={() => runAction(row, 'renew', 'Obnoviti')}
                          >
                            Obnovi
                          </Button>
                        ) : null}
                        {canSuspendMembership(row.status) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={changeStatus.isPending}
                            onClick={() => runAction(row, 'suspend', 'Suspendovati')}
                          >
                            Suspenduj
                          </Button>
                        ) : null}
                        {canCancelMembership(row.status) ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={changeStatus.isPending}
                            onClick={() => runAction(row, 'cancel', 'Otkazati')}
                          >
                            Otkaži
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
                {!entries.length ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-text-muted">
                      {query.data?.length ? 'Nema članova za izabrani status.' : 'Nema članstava.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>
      {createOpen ? (
        <Modal title="Dodaj člana" onClose={() => setCreateOpen(false)}>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              submitCreate();
            }}
          >
            <label className="block text-sm">
              Email korisnika
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ime@primjer.ba"
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
              <span className="mt-1 block text-xs text-text-muted">
                Korisnički račun mora već postojati.
              </span>
            </label>
            <label className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] p-3 text-sm">
              <input
                type="checkbox"
                checked={activate}
                onChange={(event) => setActivate(event.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Aktiviraj članstvo odmah
            </label>
            {formError || create.error ? (
              <Alert>
                {formError ||
                  message(
                    create.error,
                    'Dodavanje nije uspjelo. Provjerite email i postojeće članstvo.',
                  )}
              </Alert>
            ) : null}
            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Odustani
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? 'Dodavanje…' : 'Dodaj člana'}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}
      {detailId ? (
        <Modal title="Detalji članstva" onClose={() => setDetailId(null)}>
          {detail.isLoading ? (
            <p className="py-8 text-center text-sm text-text-muted">Učitavanje detalja…</p>
          ) : detail.error ? (
            <Alert>{message(detail.error, 'Detalji nisu učitani.')}</Alert>
          ) : detail.data ? (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Info label="Član" value={membershipName(detail.data.user)} />
                <Info label="Email" value={detail.data.user?.email ?? '—'} />
                <Info label="Status" value={membershipStatusLabel(detail.data.status)} />
                <Info label="Broj kartice" value={detail.data.card?.cardNumber ?? 'Nije izdata'} />
                <Info label="Početak članstva" value={date(detail.data.startDate)} />
                <Info label="Istek članstva" value={date(detail.data.endDate)} />
                <Info label="Kartica izdata" value={date(detail.data.card?.issuedAt)} />
              </div>
              {detail.data.card?.qrCode ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-surface-deep p-4">
                  <MembershipQr value={detail.data.card.qrCode} />
                  <p className="text-xs text-text-muted">
                    QR kod članske kartice · {detail.data.card.cardNumber}
                  </p>
                  <code className="max-w-full break-all text-center text-[10px] text-text-muted">
                    {detail.data.card.qrCode}
                  </code>
                </div>
              ) : null}
            </div>
          ) : null}
        </Modal>
      ) : null}
    </main>
  );
}
