import { sanitizeNextPath } from './sanitize-next-path.mjs';

export type PaymentProviderId = 'monri' | 'stripe' | 'paypal';

export type PaymentKind = 'membership' | 'tickets' | 'season';

export interface PaymentSessionDescriptor {
  kind: PaymentKind;
  sessionId: string;
  userId: string;
  provider?: PaymentProviderId;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ParsedPaymentReturn {
  paid: boolean;
  cancelled: boolean;
  sessionId: string | null;
  provider: PaymentProviderId | undefined;
  kind: string | null;
}

export type PaymentReturnOutcomeStatus =
  | 'idle'
  | 'confirming'
  | 'activated'
  | 'pending'
  | 'unauthenticated'
  | 'error';

export interface ConfirmResponseEnvelope<T = unknown> {
  ok: boolean;
  status: number;
  data?: T;
}

export interface PaymentReturnResult {
  status: Exclude<PaymentReturnOutcomeStatus, 'idle' | 'confirming'>;
  message?: string;
}

export function parsePaymentProvider(raw: string | null | undefined): PaymentProviderId | undefined {
  if (raw === 'monri' || raw === 'stripe' || raw === 'paypal') return raw;
  return undefined;
}

export function getReadyPaymentProviders(config?: {
  readyProviders?: string[];
  onlineReady?: boolean;
  salesModes?: { online?: boolean };
} | null): PaymentProviderId[] {
  const fromConfig = (config?.readyProviders ?? [])
    .map((item) => parsePaymentProvider(item))
    .filter((item): item is PaymentProviderId => Boolean(item));
  if (fromConfig.length > 0) return fromConfig;
  if (config?.salesModes?.online && config.onlineReady) return ['stripe'];
  return [];
}

export function parsePaymentReturnParams(searchParams: URLSearchParams): ParsedPaymentReturn {
  const paid = searchParams.get('paid') === '1';
  const cancelled = searchParams.get('cancelled') === '1';
  const rawSession = searchParams.get('session_id') || searchParams.get('token');
  const sessionId = rawSession && rawSession.trim().length > 0 && rawSession.length <= 250
    ? rawSession.trim()
    : null;
  const provider = parsePaymentProvider(searchParams.get('provider'));
  const kind = searchParams.get('kind');
  return { paid, cancelled, sessionId, provider, kind };
}

/** Server computes authoritative annual membership price; client never sends amount/price/currency. */
export function buildMembershipCheckoutBody(input: {
  membershipId: string;
  provider: PaymentProviderId;
  origin: string;
}) {
  const base = input.origin.replace(/\/+$/, '');
  return {
    membershipId: input.membershipId,
    provider: input.provider,
    successUrl: `${base}/clanstvo?paid=1&provider=${input.provider}&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${base}/clanstvo?cancelled=1`,
  };
}

/** Server computes authoritative order total from persisted order; client never sends amount/price/currency. */
export function buildTicketCheckoutBody(input: {
  orderId: string;
  provider: PaymentProviderId;
  origin: string;
}) {
  const base = input.origin.replace(/\/+$/, '');
  return {
    orderId: input.orderId,
    provider: input.provider,
    successUrl: `${base}/ulaznice?paid=1&provider=${input.provider}&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${base}/ulaznice?cancelled=1`,
  };
}

/** Server computes authoritative season pass price; client never sends amount/price/currency. */
export function buildSeasonPassCheckoutBody(input: {
  passId: string;
  provider: PaymentProviderId;
  origin: string;
}) {
  const base = input.origin.replace(/\/+$/, '');
  return {
    passId: input.passId,
    provider: input.provider,
    successUrl: `${base}/ulaznice?kind=season&paid=1&provider=${input.provider}&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${base}/ulaznice?kind=season&cancelled=1`,
  };
}

export function isSafeCheckoutRedirectUrl(url: string | null | undefined, origin?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  // Relative path on same origin (e.g. Monri bridge '/placanje/monri?sid=...')
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !/^\/\\/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === 'https:') return true;
    // Allow http ONLY when matching local/dev same-origin explicitly
    if (parsed.protocol === 'http:' && origin) {
      const base = new URL(origin);
      return parsed.origin === base.origin;
    }
    return false;
  } catch {
    return false;
  }
}

export function buildSignInReturnHref(returnPath: string, fallback = '/clanstvo'): string {
  const safePath = sanitizeNextPath(returnPath, sanitizeNextPath(fallback, '/clanstvo'));
  return `/prijava?next=${encodeURIComponent(safePath)}`;
}

export function paymentSessionKey(session: PaymentSessionDescriptor): string {
  return `fk_confirm_v2:${JSON.stringify([
    session.userId,
    session.kind,
    session.provider ?? '',
    session.sessionId,
  ])}`;
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

export function isPaymentSessionConfirmed(
  session: PaymentSessionDescriptor,
  storage: StorageLike | null = defaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(paymentSessionKey(session)) === '1';
  } catch {
    return false;
  }
}

export function markPaymentSessionConfirmed(
  session: PaymentSessionDescriptor,
  storage: StorageLike | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(paymentSessionKey(session), '1');
  } catch { /* Storage unavailable; server remains authoritative. */ }
}

const inFlightConfirmations = new Map<string, Promise<PaymentReturnResult>>();

export function confirmPaymentOnce(
  key: string,
  run: () => Promise<PaymentReturnResult>,
): Promise<PaymentReturnResult> {
  const existing = inFlightConfirmations.get(key);
  if (existing) return existing;

  let promise: Promise<PaymentReturnResult>;
  try {
    promise = Promise.resolve(run());
  } catch (error) {
    promise = Promise.reject(error);
  }
  inFlightConfirmations.set(key, promise);
  const cleanup = () => {
    inFlightConfirmations.delete(key);
  };
  void promise.then(cleanup, cleanup);
  return promise;
}

export async function executePaymentReturnConfirm<T>(options: {
  session: PaymentSessionDescriptor;
  confirm: () => Promise<ConfirmResponseEnvelope<T>>;
  isActivated: (data: T | undefined) => boolean;
  storage?: StorageLike | null;
}): Promise<PaymentReturnResult> {
  const storage = options.storage === undefined ? defaultStorage() : options.storage;
  if (isPaymentSessionConfirmed(options.session, storage)) {
    return { status: 'activated' };
  }

  const key = paymentSessionKey(options.session);
  return confirmPaymentOnce(key, async () => {
    try {
      const response = await options.confirm();
      if (response.status === 401 || response.status === 403) {
        return { status: 'unauthenticated' };
      }
      if (!response.ok) {
        const message =
          response.data &&
          typeof response.data === 'object' &&
          'message' in response.data &&
          typeof (response.data as { message?: unknown }).message === 'string'
            ? (response.data as { message: string }).message
            : undefined;
        return { status: 'error', message };
      }
      if (options.isActivated(response.data)) {
        markPaymentSessionConfirmed(options.session, storage);
        return { status: 'activated' };
      }
      return { status: 'pending' };
    } catch {
      return { status: 'error' };
    }
  });
}

/** Prevents rapid double-clicks from submitting duplicate orders or memberships. */
export function createSubmitGuard() {
  let busy = false;
  return {
    get isBusy() {
      return busy;
    },
    async run<T>(fn: () => Promise<T>): Promise<T | undefined> {
      if (busy) return undefined;
      busy = true;
      try {
        return await fn();
      } finally {
        busy = false;
      }
    },
  };
}
