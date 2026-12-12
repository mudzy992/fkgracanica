'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePublicLanguage } from '../../components/public/PublicLanguageProvider';
import { QrCodeImage } from '../../components/public/QrCodeImage';
import type { PublicTicketingConfig } from '../../lib/membership-public';
import {
  buildSeasonPassCheckoutBody,
  buildSignInReturnHref,
  buildTicketCheckoutBody,
  createSubmitGuard,
  executePaymentReturnConfirm,
  getReadyPaymentProviders,
  isSafeCheckoutRedirectUrl,
  parsePaymentReturnParams,
  type PaymentProviderId,
  type PaymentReturnOutcomeStatus,
} from '../../lib/payment-return';
import {
  buildTicketReserveBody,
  formatTicketMatchLabel,
  isSeasonPassConfirmActivated,
  isTicketConfirmActivated,
  type MatchAvailability,
  type SeasonPassRow,
  type TicketOrderRow,
  type TicketPaymentIntent,
} from '../../lib/ticketing-public';
import { TicketOrderList } from './TicketOrderList';

interface AuthUserSummary {
  id: string;
  email: string;
}

type Tab = 'reserve' | 'orders' | 'season';

const PROVIDER_LABELS: Record<PaymentProviderId, string> = {
  monri: 'Monri (kartica)',
  stripe: 'Stripe',
  paypal: 'PayPal',
};

export function TicketsClient() {
  const { language } = usePublicLanguage();
  const searchParams = useSearchParams();
  const returnInfo = parsePaymentReturnParams(searchParams);
  const isSeasonReturn = returnInfo.kind === 'season';

  const [tab, setTab] = useState<Tab>(returnInfo.paid ? (isSeasonReturn ? 'season' : 'orders') : 'reserve');
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<PublicTicketingConfig | null>(null);
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [availability, setAvailability] = useState<MatchAvailability | null>(null);
  const [orders, setOrders] = useState<TicketOrderRow[]>([]);
  const [seasonPass, setSeasonPass] = useState<SeasonPassRow | null>(null);

  const [categoryId, setCategoryId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [returnStatus, setReturnStatus] = useState<PaymentReturnOutcomeStatus>('idle');
  const [returnError, setReturnError] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const submitGuardRef = useRef(createSubmitGuard());

  const loadData = useCallback(async () => {
    try {
      const [cfgRes, meRes] = await Promise.all([
        fetch('/api/backend/ticketing/config', { cache: 'no-store' }),
        fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' }),
      ]);
      const cfg = cfgRes.ok ? ((await cfgRes.json()) as PublicTicketingConfig) : null;
      if (cfg) setConfig(cfg);

      const me = meRes.ok ? (await meRes.json()) as AuthUserSummary | null : null;
      if (me?.id) {
        setUser(me);
        const matchId = cfg?.activeTicketMatch?.id;
        const [ordersRes, availRes, seasonRes] = await Promise.all([
          fetch('/api/backend/ticketing/orders', { credentials: 'same-origin', cache: 'no-store' }),
          matchId
            ? fetch(`/api/backend/ticketing/matches/${encodeURIComponent(matchId)}/availability`, {
                credentials: 'same-origin',
                cache: 'no-store',
              })
            : Promise.resolve(null),
          cfg?.seasonPassAvailable
            ? fetch('/api/backend/ticketing/season-pass/me', { credentials: 'same-origin', cache: 'no-store' })
            : Promise.resolve(null),
        ]);
        if (ordersRes.ok) {
          const rows = (await ordersRes.json()) as unknown;
          setOrders(Array.isArray(rows) ? (rows as TicketOrderRow[]) : []);
        }
        if (availRes?.ok) setAvailability((await availRes.json()) as MatchAvailability);
        if (seasonRes?.ok) {
          const sp = (await seasonRes.json()) as SeasonPassRow | null;
          setSeasonPass(sp ?? null);
        }
      } else {
        setUser(null);
        setOrders([]);
        setAvailability(null);
      }
    } catch { /* Keep static shell fallback on transient upstream outage. */ }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Payment return confirmation (never trusts URL ?paid=1 alone!)
  useEffect(() => {
    if (loading || !returnInfo.paid || !returnInfo.sessionId) return;
    if (!user?.id) {
      setReturnStatus('unauthenticated');
      return;
    }

    let cancelled = false;
    setReturnStatus('confirming');
    setReturnError(null);
    const endpoint = isSeasonReturn
      ? '/api/backend/payments/season-pass/confirm-session'
      : '/api/backend/payments/tickets/confirm-session';

    void executePaymentReturnConfirm({
      session: {
        kind: isSeasonReturn ? 'season' : 'tickets',
        sessionId: returnInfo.sessionId,
        userId: user.id,
        provider: returnInfo.provider,
      },
      isActivated: isSeasonReturn ? isSeasonPassConfirmActivated : isTicketConfirmActivated,
      confirm: async () => {
        const res = await fetch(endpoint, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: returnInfo.sessionId,
            provider: returnInfo.provider,
            returnUrl: window.location.href,
          }),
        });
        const data = await res.json().catch(() => undefined);
        return { ok: res.ok, status: res.status, data };
      },
    }).then(async (outcome) => {
      if (cancelled) return;
      setReturnStatus(outcome.status);
      if (outcome.message) setReturnError(outcome.message);
      if (outcome.status === 'activated') {
        await loadData();
        setTab(isSeasonReturn ? 'season' : 'orders');
        window.history.replaceState({}, '', '/ulaznice');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isSeasonReturn, loading, loadData, retryCounter, returnInfo.paid, returnInfo.provider, returnInfo.sessionId, user?.id]);

  const providers = getReadyPaymentProviders(config);
  const categories = (config?.categories ?? []).filter((c) => c.isActive !== false);
  const selectedCategory = categories.find((c) => c.id === categoryId) ?? null;
  const activeMatch = config?.activeTicketMatch ?? null;
  const boxOffice = Boolean(config?.salesModes?.boxOffice);
  const online = Boolean(config?.salesModes?.online && config?.onlineReady && providers.length > 0);
  const remaining = availability?.remaining ?? 0;
  const boxOfficeMax = Math.min(
    availability?.userRemainingQuota ?? config?.maxBoxOfficeTicketsPerUser ?? 4,
    remaining || 999,
  );
  const onlineMax = remaining || 999;

  async function redirectOrderToCheckout(orderId: string, provider: PaymentProviderId) {
    const body = buildTicketCheckoutBody({ orderId, provider, origin: window.location.origin });
    const res = await fetch('/api/backend/payments/checkout/tickets', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
    if (res.status === 401 || res.status === 403) {
      setReturnStatus('unauthenticated');
      return;
    }
    if (!res.ok || !isSafeCheckoutRedirectUrl(payload.url, window.location.origin)) {
      throw new Error(
        payload.message ||
          (language === 'en' ? 'Unable to start ticket checkout.' : 'Nije moguće pokrenuti online plaćanje ulaznica.'),
      );
    }
    window.location.href = payload.url!;
  }

  async function handleReserveAndOptionallyPay(intent: TicketPaymentIntent, provider?: PaymentProviderId) {
    if (!activeMatch?.id || !selectedCategory) return;
    await submitGuardRef.current.run(async () => {
      setBusy(true);
      setActionError(null);
      try {
        const reserveBody = buildTicketReserveBody({
          matchId: activeMatch.id,
          category: selectedCategory.label,
          categoryId: selectedCategory.id,
          quantity,
          paymentIntent: intent,
        });
        const res = await fetch('/api/backend/ticketing/reserve', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(reserveBody),
        });
        if (res.status === 401 || res.status === 403) {
          setReturnStatus('unauthenticated');
          return;
        }
        const order = (await res.json().catch(() => ({}))) as TicketOrderRow & { message?: string };
        if (!res.ok || !order.id) {
          throw new Error(order.message || (language === 'en' ? 'Reservation failed.' : 'Rezervacija ulaznica nije uspjela.'));
        }
        await loadData();
        if (intent === 'online' && provider) {
          await redirectOrderToCheckout(order.id, provider);
          return;
        }
        setTab('orders');
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Greška pri rezervaciji ulaznica.');
      } finally {
        setBusy(false);
      }
    });
  }

  async function handlePayExistingOrder(orderId: string, provider: PaymentProviderId) {
    await submitGuardRef.current.run(async () => {
      setBusy(true);
      setActionError(null);
      try {
        await redirectOrderToCheckout(orderId, provider);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Greška pri pokretanju plaćanja.');
      } finally {
        setBusy(false);
      }
    });
  }

  async function handleOrderAction(orderId: string, action: 'cancel' | 'refund') {
    await submitGuardRef.current.run(async () => {
      setBusy(true);
      setActionError(null);
      try {
        const res = await fetch(`/api/backend/ticketing/orders/${encodeURIComponent(orderId)}/${action}`, {
          method: 'POST',
          credentials: 'same-origin',
        });
        if (res.status === 401 || res.status === 403) {
          setReturnStatus('unauthenticated');
          return;
        }
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { message?: string };
          throw new Error(payload.message || 'Akcija nije uspjela.');
        }
        await loadData();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Akcija nije uspjela.');
      } finally {
        setBusy(false);
      }
    });
  }

  async function handleSeasonPassCheckout(provider: PaymentProviderId) {
    await submitGuardRef.current.run(async () => {
      setBusy(true);
      setActionError(null);
      try {
        let passId = seasonPass?.id;
        if (!passId) {
          const openRes = await fetch('/api/backend/ticketing/season-pass/open', {
            method: 'POST',
            credentials: 'same-origin',
          });
          if (openRes.status === 401 || openRes.status === 403) {
            setReturnStatus('unauthenticated');
            return;
          }
          const opened = (await openRes.json().catch(() => ({}))) as SeasonPassRow & { message?: string };
          if (!openRes.ok || !opened.id) {
            throw new Error(opened.message || 'Nije moguće otvoriti sezonsku kartu.');
          }
          passId = opened.id;
        }
        const body = buildSeasonPassCheckoutBody({ passId, provider, origin: window.location.origin });
        const checkoutRes = await fetch('/api/backend/payments/checkout/season-pass', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (checkoutRes.status === 401 || checkoutRes.status === 403) {
          setReturnStatus('unauthenticated');
          return;
        }
        const payload = (await checkoutRes.json().catch(() => ({}))) as { url?: string; message?: string };
        if (!checkoutRes.ok || !isSafeCheckoutRedirectUrl(payload.url, window.location.origin)) {
          throw new Error(payload.message || 'Plaćanje sezonske karte nije dostupno.');
        }
        window.location.href = payload.url!;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Greška pri kupovini sezonske karte.');
      } finally {
        setBusy(false);
      }
    });
  }

  const returnHref = buildSignInReturnHref(
    `/ulaznice${searchParams.toString() ? `?${searchParams.toString()}` : ''}`,
    '/ulaznice',
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
        {language === 'en' ? 'Loading ticket sales…' : 'Učitavanje prodaje ulaznica…'}
      </div>
    );
  }

  if (config?.modulesTicketing === false) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-sm text-text-muted">
        {language === 'en' ? 'Ticket sales are currently unavailable.' : 'Prodaja ulaznica trenutno nije aktivna.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {returnStatus === 'confirming' && (
        <div role="status" className="rounded-2xl border border-primary/40 bg-primary/10 px-5 py-4 text-sm text-text">
          {language === 'en'
            ? 'Confirming your payment with the server and issuing your QR ticket…'
            : 'Potvrđujemo uplatu sa serverom i izdajemo vašu QR ulaznicu…'}
        </div>
      )}

      {returnStatus === 'activated' && (
        <div role="status" className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-4 text-sm text-emerald-300">
          {language === 'en'
            ? 'Payment confirmed! Your QR ticket is now active below.'
            : 'Uplata je potvrđena! Vaša QR ulaznica je aktivirana ispod.'}
        </div>
      )}

      {returnStatus === 'unauthenticated' && (
        <div role="alert" className="space-y-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm">
          <p className="font-semibold text-amber-200">
            {language === 'en'
              ? 'Your session expired before ticket confirmation completed.'
              : 'Vaša sesija je istekla prije potvrde uplate ulaznice.'}
          </p>
          <Link
            href={returnHref}
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90"
          >
            {language === 'en' ? 'Sign in to confirm & view QR ticket' : 'Prijava za potvrdu i prikaz QR ulaznice'}
          </Link>
        </div>
      )}

      {(returnStatus === 'error' || returnStatus === 'pending') && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm">
          <div>
            <p className="font-semibold text-amber-200">
              {returnStatus === 'pending'
                ? (language === 'en' ? 'Payment is not confirmed yet.' : 'Uplata još nije potvrđena na serveru.')
                : (language === 'en' ? 'Payment confirmation failed.' : 'Potvrda uplate nije uspjela.')}
            </p>
            {returnError && <p className="mt-1 text-xs text-text-muted">{returnError}</p>}
          </div>
          <button
            type="button"
            onClick={() => setRetryCounter((c) => c + 1)}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90"
          >
            {language === 'en' ? 'Check again' : 'Provjeri ponovo'}
          </button>
        </div>
      )}

      {returnInfo.cancelled && (
        <div role="status" className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-sm text-amber-200">
          {language === 'en'
            ? 'Online payment was cancelled. Your reservation can still be paid or cancelled in My Tickets.'
            : 'Online plaćanje je otkazano. Rezervaciju možete platiti ponovo ili otkazati u sekciji Moje ulaznice.'}
        </div>
      )}

      {actionError && (
        <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 px-5 py-3 text-sm text-red-300">
          {actionError}
        </div>
      )}

      {!user ? (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-bold text-text">
            {language === 'en' ? 'Sign in to reserve or buy tickets' : 'Prijavite se za kupovinu ulaznica'}
          </h2>
          <p className="text-sm text-text-muted">
            {returnInfo.paid && returnInfo.sessionId
              ? (language === 'en'
                  ? 'Sign in to finish confirming your payment and access your QR tickets.'
                  : 'Prijavite se da dovršimo potvrdu uplate i prikažemo vaše QR ulaznice.')
              : (language === 'en'
                  ? 'Every QR ticket is tied securely to your account so only you can access it.'
                  : 'Svaka QR ulaznica je sigurno vezana za vaš korisnički račun.')}
          </p>
          <Link
            href={returnHref}
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90"
          >
            {language === 'en' ? 'Sign in' : 'Prijava'}
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-text-muted">
              {language === 'en' ? `Signed in as ${user.email}` : `Prijavljeni ste kao ${user.email}`}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTab('reserve')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  tab === 'reserve' ? 'bg-primary text-white' : 'border border-border bg-surface text-text-muted hover:text-text'
                }`}
              >
                {language === 'en' ? 'Buy / Reserve' : 'Kupovina / Rezervacija'}
              </button>
              <button
                type="button"
                onClick={() => setTab('orders')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  tab === 'orders' ? 'bg-primary text-white' : 'border border-border bg-surface text-text-muted hover:text-text'
                }`}
              >
                {language === 'en' ? `My tickets (${orders.length})` : `Moje ulaznice (${orders.length})`}
              </button>
              {(config?.seasonPassAvailable || tab === 'season') && (
                <button
                  type="button"
                  onClick={() => setTab('season')}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    tab === 'season' ? 'bg-primary text-white' : 'border border-border bg-surface text-text-muted hover:text-text'
                  }`}
                >
                  {language === 'en' ? 'Season pass' : 'Sezonska karta'}
                </button>
              )}
            </div>
          </div>

          {tab === 'reserve' && (
            <div className="space-y-5 rounded-2xl border border-border bg-surface p-6">
              {!boxOffice && !online ? (
                <p className="text-sm text-text-muted">
                  {language === 'en' ? 'Ticket sales are currently closed.' : 'Kupovina ulaznica trenutno nije dostupna.'}
                </p>
              ) : !activeMatch ? (
                <p className="text-sm text-text-muted">
                  {language === 'en'
                    ? 'There is currently no scheduled home match with open ticket sales.'
                    : 'Trenutno nema zakazane domaće utakmice sa otvorenom prodajom ulaznica.'}
                </p>
              ) : (
                <>
                  <div className="rounded-xl border border-border bg-surface-deep p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                      {language === 'en' ? 'Upcoming home match' : 'Sljedeća domaća utakmica'}
                    </p>
                    <p className="mt-1 font-display text-lg font-bold text-text">{formatTicketMatchLabel(activeMatch)}</p>
                    {availability && (
                      <p className="mt-1 text-xs text-text-muted">
                        {language === 'en' ? 'Available seats' : 'Slobodnih mjesta'}:{' '}
                        <strong className="text-text">{availability.remaining}</strong> / {availability.capacity}
                        {availability.memberDiscountPercent > 0 &&
                          ` · ${language === 'en' ? 'Member discount' : 'Članski popust'}: ${availability.memberDiscountPercent}%`}
                      </p>
                    )}
                  </div>

                  {availability && availability.remaining === 0 ? (
                    <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                      {language === 'en' ? 'Sold out — stadium capacity reached.' : 'Kapacitet stadiona je popunjen — ulaznice su rasprodane.'}
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1 text-xs font-medium text-text-muted">
                          <span>{language === 'en' ? 'Ticket category' : 'Kategorija ulaznice'}</span>
                          <select
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text"
                          >
                            <option value="">{language === 'en' ? 'Select category' : 'Odaberite kategoriju'}</option>
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.label} — {cat.price} KM
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1 text-xs font-medium text-text-muted">
                          <span>{language === 'en' ? 'Quantity' : 'Količina'}</span>
                          <input
                            type="number"
                            min={1}
                            max={Math.max(1, Math.max(boxOfficeMax, onlineMax))}
                            value={quantity}
                            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                            className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text"
                          />
                        </label>
                      </div>

                      {selectedCategory && (
                        <div className="space-y-3 pt-2">
                          <p className="text-xs text-text-muted">
                            {language === 'en'
                              ? 'Final price and any member discount are verified on the server during reservation.'
                              : 'Konačnu cijenu i eventualni članski popust obračunava server prilikom rezervacije.'}
                          </p>
                          <div className="flex flex-wrap gap-3">
                            {online &&
                              providers.map((provider) => (
                                <button
                                  key={provider}
                                  type="button"
                                  disabled={busy || remaining === 0 || quantity > onlineMax}
                                  onClick={() => void handleReserveAndOptionallyPay('online', provider)}
                                  className="min-h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
                                >
                                  {busy
                                    ? (language === 'en' ? 'Processing…' : 'Obrada…')
                                    : `${language === 'en' ? 'Buy online via' : 'Kupi online putem'} ${PROVIDER_LABELS[provider]}`}
                                </button>
                              ))}
                            {boxOffice && (
                              <button
                                type="button"
                                disabled={busy || remaining === 0 || quantity > boxOfficeMax}
                                onClick={() => void handleReserveAndOptionallyPay('box_office')}
                                className="min-h-11 rounded-xl border border-border bg-surface-deep px-5 text-sm font-semibold text-text hover:border-primary/50 disabled:opacity-60"
                              >
                                {busy
                                  ? (language === 'en' ? 'Reserving…' : 'Rezervacija…')
                                  : (language === 'en' ? 'Reserve for box office' : 'Rezerviši za blagajnu')}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === 'orders' && (
            <TicketOrderList
              onSessionExpired={() => setReturnStatus('unauthenticated')}
              orders={orders}
              providers={providers}
              busy={busy}
              language={language}
              onPayOnline={(orderId, provider) => void handlePayExistingOrder(orderId, provider)}
              onCancelOrder={(orderId) => void handleOrderAction(orderId, 'cancel')}
              onRequestRefund={(orderId) => void handleOrderAction(orderId, 'refund')}
            />
          )}

          {tab === 'season' && (
            <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
              <h2 className="font-display text-lg font-bold text-text">
                {config?.seasonPassLabel || (language === 'en' ? 'Season pass' : 'Sezonska karta')}
              </h2>
              {seasonPass?.status === 'ACTIVE' && seasonPass.qrCode ? (
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                  <QrCodeImage value={seasonPass.qrCode} alt="Season pass QR" size={148} />
                  <div>
                    <p className="text-sm font-semibold text-emerald-300">
                      {language === 'en' ? 'Active season pass' : 'Aktivna sezonska karta'}
                    </p>
                    <p className="mt-1 text-xs text-text-muted">
                      {language === 'en'
                        ? 'Show this QR code at the stadium entrance on home match days.'
                        : 'Pokažite ovaj QR kod na ulazu stadiona na svim domaćim utakmicama.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-text-muted">
                    {language === 'en'
                      ? `Season pass price: ${config?.seasonPassPrice ?? '—'} KM (verified on server).`
                      : `Cijena sezonske karte: ${config?.seasonPassPrice ?? '—'} KM (obračun na serveru).`}
                  </p>
                  {online && providers.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {providers.map((provider) => (
                        <button
                          key={provider}
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSeasonPassCheckout(provider)}
                          className="min-h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
                        >
                          {PROVIDER_LABELS[provider]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
