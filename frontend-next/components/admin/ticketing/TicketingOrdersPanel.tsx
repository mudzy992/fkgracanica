'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import {
  canShowTicketQr,
  filterOrders,
  ticketMatchLabel,
  ticketOrderLabel,
  ticketStatusLabel,
  type OrderFilter,
  type TicketOrder,
} from '../../../lib/ticketing-admin-model';
import { Alert, api, dateTime, errorMessage, FILTERS, Modal, TicketQr } from './ticketing-shared';

export function OrdersPanel() {
  const client = useQueryClient();
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scanCode, setScanCode] = useState('');
  const [scanError, setScanError] = useState('');
  const [scanResult, setScanResult] = useState<Record<string, unknown> | null>(null);
  const orders = useQuery({
    queryKey: ['ticketing', 'admin', 'orders'],
    queryFn: () => api<TicketOrder[]>('/ticketing/admin/orders'),
  });
  const detail = useQuery({
    queryKey: ['ticketing', 'orders', selectedId],
    enabled: !!selectedId,
    queryFn: () => api<TicketOrder>(`/ticketing/orders/${selectedId}`),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['ticketing', 'admin', 'orders'] });
  const op = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: 'confirm-payment' | 'confirm-refund' | 'cancel';
    }) =>
      api(`/ticketing/${action === 'cancel' ? 'admin/orders' : 'orders'}/${id}/${action}`, {
        method: 'POST',
      }),
    onSuccess: async () => {
      await refresh();
      if (selectedId)
        await client.invalidateQueries({ queryKey: ['ticketing', 'orders', selectedId] });
    },
  });
  const scan = useMutation({
    mutationFn: (qrCode: string) =>
      api<Record<string, unknown>>('/ticketing/validate', {
        method: 'POST',
        body: JSON.stringify({ qrCode: qrCode.trim() }),
      }),
    onSuccess: (result) => {
      setScanResult(result);
      setScanError('');
      setScanCode('');
    },
    onError: (cause) => {
      setScanResult(null);
      setScanError(errorMessage(cause, 'Validacija nije uspjela.'));
    },
  });
  const visible = filterOrders(orders.data ?? [], filter);
  const selected = detail.data ?? orders.data?.find((item) => item.id === selectedId) ?? null;
  const action = (
    id: string,
    type: 'confirm-payment' | 'confirm-refund' | 'cancel',
    label: string,
  ) => {
    if (window.confirm(`${label}?`)) op.mutate({ id, action: type });
  };
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-surface p-4">
        <h2 className="font-semibold">Validacija na ulazu</h2>
        <p className="mt-1 text-xs text-text-muted">
          Unesite ili skenirajte QR kod ulaznice ili sezonske karte.
        </p>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (scanCode.trim()) scan.mutate(scanCode);
          }}
        >
          <input
            aria-label="QR kod ulaznice"
            value={scanCode}
            onChange={(event) => setScanCode(event.target.value)}
            className="min-h-10 min-w-[220px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-background px-3"
            placeholder="QR kod"
          />
          <Button disabled={scan.isPending || !scanCode.trim()}>
            {scan.isPending ? 'Provjera…' : 'Validiraj'}
          </Button>
        </form>
        {scanError ? (
          <div className="mt-3">
            <Alert>{scanError}</Alert>
          </div>
        ) : null}
        {scanResult ? (
          <p
            role="status"
            className="mt-3 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-500"
          >
            Valjano · {ticketStatusLabel(String(scanResult.status ?? ''))} ·{' '}
            {String(scanResult.category ?? '')}
          </p>
        ) : null}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter narudžbi">
          {FILTERS.map((item) => (
            <Button
              key={item.key}
              role="tab"
              aria-selected={filter === item.key}
              size="sm"
              variant={filter === item.key ? 'default' : 'outline'}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={orders.isFetching}
          onClick={() => void orders.refetch()}
        >
          Osvježi
        </Button>
      </div>
      {orders.isLoading ? (
        <p aria-busy="true" className="p-8 text-center text-sm text-text-muted">
          Učitavanje narudžbi…
        </p>
      ) : orders.error ? (
        <Alert>{errorMessage(orders.error, 'Narudžbe nisu učitane.')}</Alert>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-surface/50 text-xs text-text-muted">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Korisnik</th>
                <th className="p-3">Utakmica</th>
                <th className="p-3">Status</th>
                <th className="p-3">Iznos</th>
                <th className="p-3">Datum</th>
                <th className="p-3 text-right">Akcije</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {visible.map((order) => (
                <tr key={order.id}>
                  <td className="p-3 font-mono">{order.id.slice(0, 8)}</td>
                  <td className="p-3">{order.user?.email ?? '—'}</td>
                  <td className="p-3">{ticketMatchLabel(order.tickets?.[0]?.match)}</td>
                  <td className="p-3">{ticketOrderLabel(order.status)}</td>
                  <td className="p-3">{String(order.total)} KM</td>
                  <td className="p-3">{dateTime(order.createdAt)}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setSelectedId(order.id)}>
                        Detalj
                      </Button>
                      {order.status === 'pending' ||
                      order.payment?.status === 'PENDING_BOX_OFFICE' ? (
                        <Button
                          size="sm"
                          disabled={op.isPending}
                          onClick={() => action(order.id, 'confirm-payment', 'Potvrditi uplatu')}
                        >
                          Potvrdi uplatu
                        </Button>
                      ) : null}
                      {order.status === 'refund_requested' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={op.isPending}
                          onClick={() => action(order.id, 'confirm-refund', 'Odobriti povrat')}
                        >
                          Odobri povrat
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {!visible.length ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-text-muted">
                    Nema narudžbi za izabrani filter.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </Card>
      )}
      {op.error ? <Alert>{errorMessage(op.error, 'Akcija nije uspjela.')}</Alert> : null}
      {selectedId ? (
        <Modal title={`Narudžba ${selectedId.slice(0, 8)}`} onClose={() => setSelectedId(null)}>
          {detail.isLoading ? (
            <p>Učitavanje…</p>
          ) : detail.error ? (
            <Alert>{errorMessage(detail.error, 'Detalji narudžbe nisu dostupni.')}</Alert>
          ) : selected ? (
            <div className="space-y-4">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-text-muted">Korisnik</dt>
                  <dd>{selected.user?.email ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Status</dt>
                  <dd>{ticketOrderLabel(selected.status)}</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Iznos</dt>
                  <dd>{String(selected.total)} KM</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Plaćanje</dt>
                  <dd>
                    {selected.payment?.status ?? '—'} · {selected.payment?.method ?? '—'}
                  </dd>
                </div>
              </dl>
              <div className="space-y-3">
                <h3 className="font-medium">Ulaznice ({selected.tickets?.length ?? 0})</h3>
                {selected.tickets?.map((ticket) => (
                  <article
                    key={ticket.id}
                    className="grid gap-3 rounded-xl border border-[var(--border-subtle)] p-3 sm:grid-cols-[1fr_auto]"
                  >
                    <div>
                      <p className="font-medium">{ticketMatchLabel(ticket.match)}</p>
                      <p className="text-sm text-text-muted">
                        {ticket.category} · {String(ticket.price)} KM ·{' '}
                        {ticketStatusLabel(ticket.status)}
                      </p>
                    </div>
                    {canShowTicketQr(ticket.status) ? <TicketQr value={ticket.qrCode} /> : null}
                  </article>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {selected.status === 'pending' ||
                selected.payment?.status === 'PENDING_BOX_OFFICE' ? (
                  <Button
                    disabled={op.isPending}
                    onClick={() =>
                      action(selected.id, 'confirm-payment', 'Potvrditi uplatu na blagajni')
                    }
                  >
                    Potvrdi uplatu
                  </Button>
                ) : null}
                {selected.status === 'refund_requested' ? (
                  <Button
                    variant="outline"
                    disabled={op.isPending}
                    onClick={() => action(selected.id, 'confirm-refund', 'Odobriti povrat')}
                  >
                    Odobri povrat
                  </Button>
                ) : null}
                {!['cancelled', 'refunded'].includes(selected.status) ? (
                  <Button
                    variant="ghost"
                    disabled={op.isPending}
                    onClick={() => action(selected.id, 'cancel', 'Otkazati narudžbu')}
                  >
                    Otkaži narudžbu
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </Modal>
      ) : null}
    </div>
  );
}
