'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePublicLanguage } from '../../components/public/PublicLanguageProvider';
import {
  buildMembershipCheckoutBody,
  buildSignInReturnHref,
  createSubmitGuard,
  executePaymentReturnConfirm,
  getReadyPaymentProviders,
  isSafeCheckoutRedirectUrl,
  parsePaymentReturnParams,
  type PaymentProviderId,
  type PaymentReturnOutcomeStatus,
} from '../../lib/payment-return';
import {
  isMembershipConfirmActivated,
  membershipStatusLabel,
  pickCurrentMembership,
  validateMembershipJoinInput,
  type MembershipRow,
  type PublicTicketingConfig,
} from '../../lib/membership-public';
import { MembershipCardView } from './MembershipCardView';
import { AccountProfile, type AccountUser } from './AccountProfile';
import { MemberHomeStrip } from './MemberHomeStrip';
import { MemberTickets } from './MemberTickets';

type AuthUserSummary = AccountUser;

const PROVIDER_LABELS: Record<PaymentProviderId, string> = {
  monri: 'Monri (kartica)',
  stripe: 'Stripe',
  paypal: 'PayPal',
};

export function MembershipClient({ onAuthChange }: { onAuthChange?: (account: boolean) => void }) {
  const { language } = usePublicLanguage();
  const searchParams = useSearchParams();
  const returnInfo = parsePaymentReturnParams(searchParams);

  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<PublicTicketingConfig | null>(null);
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [memberships, setMemberships] = useState<MembershipRow[]>([]);
  useEffect(() => { onAuthChange?.(Boolean(user)); }, [onAuthChange, user]);
  const [returnStatus, setReturnStatus] = useState<PaymentReturnOutcomeStatus>('idle');
  const [returnError, setReturnError] = useState<string | null>(null);
  const [awaitingPayId, setAwaitingPayId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [accountTab, setAccountTab] = useState<'membership' | 'tickets'>('membership');
  const [retryCounter, setRetryCounter] = useState(0);

  // Guest join fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submitGuardRef = useRef(createSubmitGuard());

  const loadData = useCallback(async () => {
    try {
      const [cfgRes, meRes] = await Promise.all([
        fetch('/api/backend/ticketing/config', { cache: 'no-store' }),
        fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' }),
      ]);
      if (cfgRes.ok) setConfig((await cfgRes.json()) as PublicTicketingConfig);
      const me = meRes.ok ? (await meRes.json()) as AuthUserSummary | null : null;
      if (me?.id) {
        setUser(me);
        const memRes = await fetch('/api/backend/membership/me', {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (memRes.ok) {
          const rows = (await memRes.json()) as unknown;
          setMemberships(Array.isArray(rows) ? (rows as MembershipRow[]) : []);
        }
      } else {
        setUser(null);
        setMemberships([]);
      }
    } catch { /* Graceful fallback to static overview. */ }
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

    void executePaymentReturnConfirm({
      session: {
        kind: 'membership',
        sessionId: returnInfo.sessionId,
        userId: user.id,
        provider: returnInfo.provider,
      },
      isActivated: isMembershipConfirmActivated,
      confirm: async () => {
        const res = await fetch('/api/backend/payments/membership/confirm-session', {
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
        // Clean payment query params so manual page reload does not re-trigger UI state
        window.history.replaceState({}, '', '/clanstvo');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [loading, loadData, retryCounter, returnInfo.paid, returnInfo.provider, returnInfo.sessionId, user?.id]);

  const providers = getReadyPaymentProviders(config);
  const annualPrice = config?.membershipAnnualPrice ?? '—';
  const moduleOn = config?.modulesMembership !== false;
  const onlineAllowed = Boolean(config?.membershipOnlineEnabled && config?.onlineReady && providers.length > 0);
  const current = pickCurrentMembership(memberships);

  async function startCheckout(membershipId: string, provider: PaymentProviderId) {
    setActionError(null);
    const body = buildMembershipCheckoutBody({
      membershipId,
      provider,
      origin: window.location.origin,
    });
    const res = await fetch('/api/backend/payments/checkout/membership', {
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
          (language === 'en' ? 'Unable to start online payment.' : 'Nije moguće pokrenuti online plaćanje.'),
      );
    }
    window.location.href = payload.url!;
  }

  async function handlePayOnline(membershipId: string, provider: PaymentProviderId) {
    await submitGuardRef.current.run(async () => {
      setBusy(true);
      try {
        await startCheckout(membershipId, provider);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Greška pri pokretanju plaćanja.');
      } finally {
        setBusy(false);
      }
    });
  }

  async function handleSignedInRegisterAndPay(provider?: PaymentProviderId) {
    await submitGuardRef.current.run(async () => {
      setBusy(true);
      setActionError(null);
      try {
        const res = await fetch('/api/backend/membership/register', {
          method: 'POST',
          credentials: 'same-origin',
        });
        if (res.status === 401 || res.status === 403) {
          setReturnStatus('unauthenticated');
          return;
        }
        const created = (await res.json().catch(() => ({}))) as MembershipRow & { message?: string };
        if (!res.ok || !created.id) {
          throw new Error(created.message || (language === 'en' ? 'Registration failed.' : 'Registracija članstva nije uspjela.'));
        }
        await loadData();
        if (onlineAllowed && provider) {
          await startCheckout(created.id, provider);
        }
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Greška pri registraciji članstva.');
      } finally {
        setBusy(false);
      }
    });
  }

  async function handleGuestJoin(event: React.FormEvent) {
    event.preventDefault();
    const validationError = validateMembershipJoinInput({ email, password }, language);
    if (validationError) {
      setActionError(validationError);
      return;
    }

    await submitGuardRef.current.run(async () => {
      setBusy(true);
      setActionError(null);
      try {
        // Use dedicated /api/auth/join-membership BFF route so backend JWTs are
        // written strictly to httpOnly cookies and stripped from browser JSON.
        const joinRes = await fetch('/api/auth/join-membership', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            password,
            ...(firstName.trim() ? { firstName: firstName.trim() } : {}),
            ...(lastName.trim() ? { lastName: lastName.trim() } : {}),
          }),
        });
        const joinData = (await joinRes.json().catch(() => ({}))) as {
          membership?: MembershipRow;
          message?: string;
        };
        if (!joinRes.ok || !joinData.membership?.id) {
          throw new Error(
            joinData.message ||
              (language === 'en' ? 'Registration failed. Check your email and try again.' : 'Registracija nije uspjela.'),
          );
        }
        setPassword('');
        await loadData();
        if (providers.length === 1) {
          await startCheckout(joinData.membership.id, providers[0]);
        } else if (providers.length > 1) {
          setAwaitingPayId(joinData.membership.id);
        }
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Greška pri registraciji.');
      } finally {
        setBusy(false);
      }
    });
  }

  const handleSessionExpired = useCallback(() => setReturnStatus('unauthenticated'), []);

  const returnHref = buildSignInReturnHref(
    `/clanstvo${searchParams.toString() ? `?${searchParams.toString()}` : ''}`,
    '/clanstvo',
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
        {language === 'en' ? 'Loading membership options…' : 'Učitavanje opcija članstva…'}
      </div>
    );
  }

  if (!moduleOn) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-sm text-text-muted">
        {language === 'en' ? 'Membership is currently unavailable.' : 'Članstvo trenutno nije dostupno.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {returnStatus === 'confirming' && (
        <div role="status" className="rounded-2xl border border-primary/40 bg-primary/10 px-5 py-4 text-sm text-text">
          {language === 'en'
            ? 'Confirming your payment with the server and activating membership…'
            : 'Potvrđujemo uplatu sa serverom i aktiviramo vaše članstvo…'}
        </div>
      )}

      {returnStatus === 'activated' && (
        <div role="status" className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-4 text-sm text-emerald-300">
          {language === 'en'
            ? 'Payment confirmed! Your membership is active and your digital card is ready below.'
            : 'Uplata je uspješno potvrđena! Vaše članstvo je aktivirano — digitalna kartica je ispod.'}
        </div>
      )}

      {returnStatus === 'unauthenticated' && (
        <div role="alert" className="space-y-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm">
          <p className="font-semibold text-amber-200">
            {language === 'en'
              ? 'Your session expired before payment confirmation completed.'
              : 'Vaša sesija je istekla prije potvrde uplate.'}
          </p>
          <p className="text-text-muted">
            {language === 'en'
              ? 'Sign in again to finish confirming your payment safely without charging twice.'
              : 'Prijavite se ponovo da sigurno dovršimo potvrdu uplate bez duplog zaduženja.'}
          </p>
          <Link
            href={returnHref}
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90"
          >
            {language === 'en' ? 'Sign in to confirm payment' : 'Prijava za potvrdu uplate'}
          </Link>
        </div>
      )}

      {(returnStatus === 'error' || returnStatus === 'pending') && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm">
          <div>
            <p className="font-semibold text-amber-200">
              {returnStatus === 'pending'
                ? (language === 'en' ? 'Payment is still being verified.' : 'Uplata još nije potvrđena na serveru.')
                : (language === 'en' ? 'Payment confirmation could not be verified.' : 'Potvrda uplate nije uspjela.')}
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
            ? 'Online payment was cancelled. No charge was confirmed — you can try again below.'
            : 'Online uplata je otkazana. Možete pokušati ponovo ispod.'}
        </div>
      )}

      {actionError && (
        <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 px-5 py-3 text-sm text-red-300">
          {actionError}
        </div>
      )}

      {user && <MemberHomeStrip current={current} onExpired={handleSessionExpired} />}
      {user && <AccountProfile user={user} onChange={setUser} onExpired={handleSessionExpired} />}

      {user && <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">{(['membership', ...(config?.modulesTicketing !== false ? ['tickets'] : [])] as const).map((tab) => <button key={tab} type="button" onClick={() => setAccountTab(tab as 'membership' | 'tickets')} className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${accountTab === tab ? 'bg-primary text-white' : 'text-text-muted hover:bg-surface'}`}>{tab === 'membership' ? 'Članstvo' : 'Ulaznice'}</button>)}</div>}
      {user && accountTab === 'tickets' && config?.modulesTicketing !== false ? <MemberTickets config={config} onExpired={handleSessionExpired} /> : awaitingPayId && onlineAllowed ? (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm font-semibold text-text">
            {language === 'en' ? 'Choose online payment method:' : 'Odaberite način online plaćanja:'}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {providers.map((provider) => (
              <button
                key={provider}
                type="button"
                disabled={busy}
                onClick={() => void handlePayOnline(awaitingPayId, provider)}
                className="min-h-11 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:opacity-60"
              >
                {busy ? (language === 'en' ? 'Processing…' : 'Obrada…') : PROVIDER_LABELS[provider]}
              </button>
            ))}
          </div>
        </div>
      ) : user && current?.status === 'ACTIVE' ? (
        <MembershipCardView
          membership={current}
          fallbackName={[user.firstName, user.lastName].filter(Boolean).join(' ') || user.email}
          language={language}
        />
      ) : user && current?.status === 'PENDING' ? (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-bold text-text">
            {language === 'en' ? 'Pending membership activation' : 'Članstvo čeka uplatu'}
          </h2>
          <p className="text-sm text-text-muted">
            {language === 'en'
              ? `Signed in as ${user.email}. Complete your annual fee (${annualPrice} KM) to receive your digital membership card.`
              : `Prijavljeni ste kao ${user.email}. Dovršite uplatu godišnje članarine (${annualPrice} KM) kako biste dobili digitalnu karticu.`}
          </p>
          {onlineAllowed ? (
            <div className="flex flex-wrap gap-3">
              {providers.map((provider) => (
                <button
                  key={provider}
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePayOnline(current.id, provider)}
                  className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:opacity-60"
                >
                  {busy
                    ? (language === 'en' ? 'Redirecting…' : 'Preusmjeravanje…')
                    : `${language === 'en' ? 'Pay with' : 'Plati putem'} ${PROVIDER_LABELS[provider]} · ${annualPrice} KM`}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-text-muted">
              {language === 'en'
                ? 'Pay at the stadium ticket office (Stadion Luke) to activate your membership.'
                : 'Uplatu možete izvršiti na blagajni stadiona Luke radi aktivacije članstva.'}
            </p>
          )}
        </div>
      ) : user && current && ['SUSPENDED', 'EXPIRED', 'CANCELLED'].includes(current.status) ? (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-bold text-text">
            {membershipStatusLabel(current.status, language)}
          </h2>
          <p className="text-sm text-text-muted">
            {language === 'en'
              ? `Renew your club membership (${annualPrice} KM / year).`
              : `Obnovite svoje članstvo (${annualPrice} KM godišnje).`}
          </p>
          {onlineAllowed ? (
            <div className="flex flex-wrap gap-3">
              {providers.map((provider) => (
                <button
                  key={provider}
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePayOnline(current.id, provider)}
                  className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
                >
                  {PROVIDER_LABELS[provider]} · {annualPrice} KM
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignedInRegisterAndPay()}
              className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {language === 'en' ? 'Request renewal' : 'Zatraži obnovu članstva'}
            </button>
          )}
        </div>
      ) : user ? (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-bold text-text">
            {language === 'en' ? 'Join FK Gračanica' : 'Učlani se u FK Gračanica'}
          </h2>
          <p className="text-sm text-text-muted">
            {language === 'en'
              ? `Signed in as ${user.email}. Annual membership fee: ${annualPrice} KM.`
              : `Prijavljeni ste kao ${user.email}. Godišnja članarina iznosi ${annualPrice} KM.`}
          </p>
          {onlineAllowed ? (
            <div className="flex flex-wrap gap-3">
              {providers.map((provider) => (
                <button
                  key={provider}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSignedInRegisterAndPay(provider)}
                  className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
                >
                  {busy
                    ? (language === 'en' ? 'Processing…' : 'Obrada…')
                    : `${language === 'en' ? 'Join & pay via' : 'Učlani se putem'} ${PROVIDER_LABELS[provider]} · ${annualPrice} KM`}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignedInRegisterAndPay()}
              className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {busy
                ? (language === 'en' ? 'Submitting…' : 'Slanje…')
                : (language === 'en' ? 'Register membership (box office)' : 'Prijavi članstvo (plaćanje na blagajni)')}
            </button>
          )}
        </div>
      ) : onlineAllowed ? (
        <form onSubmit={(e) => void handleGuestJoin(e)} className="space-y-4">
          <p className="text-sm text-text-muted">
            {language === 'en' ? <>Annual membership: <strong>{annualPrice} KM</strong> — after registration we will redirect you to secure online payment.</> : <>Godišnja članarina: <strong>{annualPrice} KM</strong> — nakon registracije preusmjeravamo na sigurnu online uplatu.</>}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder={language === 'en' ? 'First name' : 'Ime'}
              className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-background px-3 py-2 text-[16px] text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:text-sm"
            />
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder={language === 'en' ? 'Last name' : 'Prezime'}
              className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-background px-3 py-2 text-[16px] text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:text-sm"
            />
          </div>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-background px-3 py-2 text-[16px] text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={language === 'en' ? 'Password (min. 6 characters)' : 'Lozinka (min. 6 znakova)'}
            className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-background px-3 py-2 text-[16px] text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:text-sm"
          />
          <p className="text-xs text-text-muted">
            {language === 'en' ? 'Already have an account? ' : 'Već imate račun? '}
            <Link href="/prijava?next=%2Fclanstvo" className="font-semibold text-primary-light hover:underline">
              {language === 'en' ? 'Sign in' : 'Prijavite se'}
            </Link>
          </p>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-primary px-4 text-[15px] font-bold leading-none text-white hover:bg-primary-light hover:text-background disabled:opacity-50 sm:h-10 sm:px-5 sm:text-base lg:h-11 lg:px-6 xl:h-10 xl:px-5 xl:text-[15px]"
          >
            {busy
              ? (language === 'en' ? 'Processing…' : 'Obrada…')
              : (language === 'en' ? `Continue to payment · ${annualPrice} KM` : `Nastavi na plaćanje · ${annualPrice} KM`)}
          </button>
        </form>
      ) : (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-bold text-text">
            {language === 'en' ? 'Become a club member' : 'Postani član kluba'}
          </h2>
          <p className="text-sm text-text-muted">
            {language === 'en'
              ? `Sign in to register your membership (${annualPrice} KM / year) or visit the stadium box office.`
              : `Prijavite se za registraciju članstva (${annualPrice} KM godišnje) ili posjetite blagajnu stadiona Luke.`}
          </p>
          <Link
            href="/prijava?next=%2Fclanstvo"
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90"
          >
            {language === 'en' ? 'Sign in' : 'Prijava'}
          </Link>
        </div>
      )}
    </div>
  );
}
