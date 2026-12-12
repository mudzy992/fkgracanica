'use client';

import { useState } from 'react';
import { QrCodeImage } from '../../components/public/QrCodeImage';
import type { PaymentProviderId } from '../../lib/payment-return';
import type { PublicLanguage } from '../../lib/public-language';
import {
  canCancelOrder,
  canPayOrderOnline,
  canRequestRefund,
  canShowTicketQr,
  filterTicketOrders,
  formatTicketMatchLabel,
  orderStatusLabel,
  ticketStatusLabel,
  type TicketOrderFilter,
  type TicketOrderRow,
} from '../../lib/ticketing-public';

const PROVIDER_LABELS: Record<PaymentProviderId, string> = {
  monri: 'Monri (kartica)',
  stripe: 'Stripe',
  paypal: 'PayPal',
};

function formatDateShort(iso?: string, language: PublicLanguage = 'bs'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'bs-BA', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Sarajevo',
  }).format(d);
}

export function TicketOrderList({
  orders,
  providers,
  busy,
  language,
  onPayOnline,
  onCancelOrder,
  onRequestRefund,
}: {
  orders: TicketOrderRow[];
  providers: PaymentProviderId[];
  busy: boolean;
  language: PublicLanguage;
  onPayOnline: (orderId: string, provider: PaymentProviderId) => void;
  onCancelOrder: (orderId: string) => void;
  onRequestRefund: (orderId: string) => void;
}) {
  const [filter, setFilter] = useState<TicketOrderFilter>('all');
  const [enlargedTicketId, setEnlargedTicketId] = useState<string | null>(null);
  const filtered = filterTicketOrders(orders, filter);

  const filterLabels: Record<TicketOrderFilter, string> = language === 'en'
    ? { all: 'All', active: 'Paid', reserved: 'Reserved', closed: 'Closed' }
    : { all: 'Sve', active: 'Kupljene', reserved: 'Rezervisane', closed: 'Otkazane' };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(['all', 'active', 'reserved', 'closed'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filter === key
                ? 'bg-primary text-white'
                : 'border border-border bg-surface text-text-muted hover:text-text'
            }`}
          >
            {filterLabels[key]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
          {language === 'en' ? 'No ticket orders in this view.' : 'Nema narudžbi ulaznica u ovom prikazu.'}
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((order) => {
            const showOnlinePay = canPayOrderOnline(order, providers.length > 0);
            const showCancel = canCancelOrder(order);
            const showRefund = canRequestRefund(order);

            return (
              <article key={order.id} className="space-y-4 rounded-2xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <p className="text-sm font-semibold text-text">
                      {language === 'en' ? 'Order' : 'Narudžba'} · {String(order.total)} KM
                    </p>
                    <p className="text-xs text-text-muted">{formatDateShort(order.createdAt, language)}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      order.status === 'paid'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : order.status === 'pending'
                          ? 'bg-amber-500/15 text-amber-200'
                          : 'bg-surface-deep text-text-muted'
                    }`}
                  >
                    {orderStatusLabel(order.status, language)}
                  </span>
                </div>

                <div className="space-y-3">
                  {(order.tickets ?? []).map((ticket) => {
                    const showQr = canShowTicketQr(ticket.status);
                    const isEnlarged = enlargedTicketId === ticket.id;

                    return (
                      <div
                        key={ticket.id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface-deep p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <p className="font-display text-sm font-bold text-text">
                            {formatTicketMatchLabel(ticket.match)}
                          </p>
                          <p className="text-xs text-text-muted">
                            {ticket.category} · {String(ticket.price)} KM
                            {ticket.match?.scheduledAt ? ` · ${formatDateShort(ticket.match.scheduledAt, language)}` : ''}
                          </p>
                          <p className="text-xs font-medium text-primary-light">
                            {ticketStatusLabel(ticket.status, language)}
                          </p>
                          {ticket.status === 'RESERVED' && (
                            <p className="text-xs text-text-muted">
                              {language === 'en'
                                ? 'Reservation only — complete payment online or at the box office to unlock your QR ticket.'
                                : 'Rezervacija — platite online ili na blagajni da otključate QR ulaznicu.'}
                            </p>
                          )}
                        </div>

                        {showQr && ticket.qrCode && (
                          <button
                            type="button"
                            onClick={() => setEnlargedTicketId(isEnlarged ? null : ticket.id)}
                            className="flex flex-col items-center gap-1 self-start rounded-xl bg-white/5 p-2 transition hover:bg-white/10 sm:self-center"
                            aria-label={language === 'en' ? 'Toggle QR ticket size' : 'Uvećaj ili smanji QR ulaznicu'}
                          >
                            <QrCodeImage
                              value={ticket.qrCode}
                              alt={`QR ${ticket.category}`}
                              size={isEnlarged ? 220 : 112}
                            />
                            <span className="text-[10px] text-text-muted">
                              {isEnlarged
                                ? (language === 'en' ? 'Shrink QR' : 'Smanji QR')
                                : (language === 'en' ? 'Enlarge QR' : 'Uvećaj QR')}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {(showOnlinePay || showCancel || showRefund) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {showOnlinePay &&
                      providers.map((provider) => (
                        <button
                          key={provider}
                          type="button"
                          disabled={busy}
                          onClick={() => onPayOnline(order.id, provider)}
                          className="min-h-10 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
                        >
                          {language === 'en' ? `Pay via ${PROVIDER_LABELS[provider]}` : `Plati putem ${PROVIDER_LABELS[provider]}`}
                        </button>
                      ))}
                    {showCancel && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCancelOrder(order.id)}
                        className="min-h-10 rounded-xl border border-border px-4 text-xs font-semibold text-text hover:bg-surface-deep disabled:opacity-60"
                      >
                        {language === 'en' ? 'Cancel reservation' : 'Otkaži rezervaciju'}
                      </button>
                    )}
                    {showRefund && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRequestRefund(order.id)}
                        className="min-h-10 rounded-xl border border-border px-4 text-xs font-semibold text-text-muted hover:text-text disabled:opacity-60"
                      >
                        {language === 'en' ? 'Request refund' : 'Zatraži povrat'}
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
