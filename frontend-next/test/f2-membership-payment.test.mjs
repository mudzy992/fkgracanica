import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMembershipCheckoutBody,
  buildSignInReturnHref,
  createSubmitGuard,
  executePaymentReturnConfirm,
  isSafeCheckoutRedirectUrl,
  parsePaymentReturnParams,
} from '../lib/payment-return.ts';
import {
  isMembershipConfirmActivated,
  pickCurrentMembership,
  validateMembershipJoinInput,
} from '../lib/membership-public.ts';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
  };
}

test('membership checkout payload never sends client amount, price, or currency', () => {
  const body = buildMembershipCheckoutBody({
    membershipId: 'mem-123',
    provider: 'monri',
    origin: 'https://fkgracanica.ba',
  });
  assert.equal(body.membershipId, 'mem-123');
  assert.equal(body.provider, 'monri');
  assert.equal(body.successUrl, 'https://fkgracanica.ba/clanstvo?paid=1&provider=monri&session_id={CHECKOUT_SESSION_ID}');
  assert.equal(body.cancelUrl, 'https://fkgracanica.ba/clanstvo?cancelled=1');
  assert.equal('amount' in body, false);
  assert.equal('price' in body, false);
  assert.equal('currency' in body, false);
});

test('checkout redirect validation accepts relative Monri bridge and HTTPS gateway URLs only', () => {
  assert.equal(isSafeCheckoutRedirectUrl('/placanje/monri?sid=m-abc123', 'https://fkgracanica.ba'), true);
  assert.equal(isSafeCheckoutRedirectUrl('https://checkout.stripe.com/c/pay/cs_test', 'https://fkgracanica.ba'), true);
  assert.equal(isSafeCheckoutRedirectUrl('javascript:alert(1)', 'https://fkgracanica.ba'), false);
  assert.equal(isSafeCheckoutRedirectUrl('//evil.example/pay', 'https://fkgracanica.ba'), false);
  assert.equal(isSafeCheckoutRedirectUrl('http://insecure.example/pay', 'https://fkgracanica.ba'), false);
});

test('payment return params parse success, cancel, and provider safely without trusting paid flag alone', () => {
  const paid = parsePaymentReturnParams(new URLSearchParams('paid=1&provider=monri&session_id=m-order-1'));
  assert.deepEqual(paid, { paid: true, cancelled: false, sessionId: 'm-order-1', provider: 'monri', kind: null });

  const cancelled = parsePaymentReturnParams(new URLSearchParams('cancelled=1'));
  assert.deepEqual(cancelled, { paid: false, cancelled: true, sessionId: null, provider: undefined, kind: null });

  const unknownProvider = parsePaymentReturnParams(new URLSearchParams('paid=1&provider=bogus&session_id=m-1'));
  assert.equal(unknownProvider.provider, undefined);
});

test('membership return: SUCCESS confirms strictly from backend ACTIVE response, never from URL alone', async () => {
  const storage = memoryStorage();
  let calls = 0;

  // Non-ACTIVE backend response must NOT activate even with ?paid=1
  const pendingResult = await executePaymentReturnConfirm({
    session: { kind: 'membership', sessionId: 'm-pending', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isMembershipConfirmActivated,
    confirm: async () => {
      calls += 1;
      return { ok: true, status: 200, data: { membershipId: 'mem-1', status: 'PENDING' } };
    },
  });
  assert.equal(pendingResult.status, 'pending');
  assert.equal(calls, 1);

  // Backend ACTIVE response activates and persists idempotent confirmation marker
  const okResult = await executePaymentReturnConfirm({
    session: { kind: 'membership', sessionId: 'm-success', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isMembershipConfirmActivated,
    confirm: async () => {
      calls += 1;
      return { ok: true, status: 200, data: { membershipId: 'mem-1', status: 'ACTIVE' } };
    },
  });
  assert.equal(okResult.status, 'activated');
  assert.equal(calls, 2);

  // Page refresh / repeated call with same session does NOT re-call backend or duplicate orders
  const afterRefresh = await executePaymentReturnConfirm({
    session: { kind: 'membership', sessionId: 'm-success', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isMembershipConfirmActivated,
    confirm: async () => {
      calls += 1;
      return { ok: true, status: 200, data: { membershipId: 'mem-1', status: 'ACTIVE' } };
    },
  });
  assert.equal(afterRefresh.status, 'activated');
  assert.equal(calls, 2);
});

test('membership return: FAILURE (400/500) returns error and does not mark session confirmed', async () => {
  const storage = memoryStorage();
  let calls = 0;

  const failed = await executePaymentReturnConfirm({
    session: { kind: 'membership', sessionId: 'm-fail', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isMembershipConfirmActivated,
    confirm: async () => {
      calls += 1;
      return { ok: false, status: 400, data: { message: 'Monri potpis povrata nije validan' } };
    },
  });
  assert.equal(failed.status, 'error');
  assert.equal(calls, 1);

  // Retry after transient failure still hits backend (was NOT falsely cached)
  const retry = await executePaymentReturnConfirm({
    session: { kind: 'membership', sessionId: 'm-fail', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isMembershipConfirmActivated,
    confirm: async () => {
      calls += 1;
      return { ok: true, status: 200, data: { membershipId: 'mem-1', status: 'ACTIVE' } };
    },
  });
  assert.equal(retry.status, 'activated');
  assert.equal(calls, 2);
});

test('membership return: EXPIRED SESSION (401/403) returns unauthenticated and builds safe /prijava?next= URL', async () => {
  const storage = memoryStorage();
  const expired = await executePaymentReturnConfirm({
    session: { kind: 'membership', sessionId: 'm-expired', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isMembershipConfirmActivated,
    confirm: async () => ({ ok: false, status: 401, data: { message: 'Unauthorized' } }),
  });
  assert.equal(expired.status, 'unauthenticated');

  const signInHref = buildSignInReturnHref('/clanstvo?paid=1&provider=monri&session_id=m-expired');
  assert.equal(
    signInHref,
    '/prijava?next=%2Fclanstvo%3Fpaid%3D1%26provider%3Dmonri%26session_id%3Dm-expired',
  );
  // Open redirect attempt falls back to safe path
  assert.equal(buildSignInReturnHref('//evil.example/steal'), '/prijava?next=%2Fclanstvo');
  assert.equal(buildSignInReturnHref('/clanstvo\r\nInjected: true'), '/prijava?next=%2Fclanstvo');
  assert.equal(buildSignInReturnHref('/prijava'), '/prijava?next=%2Fclanstvo');
});

test('double-submit guard and single-flight confirm prevent duplicate memberships/orders', async () => {
  const guard = createSubmitGuard();
  let createCalls = 0;

  const work = () =>
    guard.run(async () => {
      createCalls += 1;
      await new Promise((r) => setTimeout(r, 20));
      return { id: 'mem-1' };
    });

  // Two simultaneous button clicks share single execution (never creates 2 memberships)
  const [r1, r2] = await Promise.all([work(), work()]);
  assert.equal(createCalls, 1);
  assert.deepEqual(r1, { id: 'mem-1' });
  assert.equal(r2, undefined);

  // Concurrent confirm-session calls for same session share single in-flight request
  const storage = memoryStorage();
  let confirmCalls = 0;
  const session = { kind: 'membership', sessionId: 'm-race', userId: 'u-1', provider: 'monri' };
  const [c1, c2] = await Promise.all([
    executePaymentReturnConfirm({
      session,
      storage,
      isActivated: isMembershipConfirmActivated,
      confirm: async () => {
        confirmCalls += 1;
        await new Promise((r) => setTimeout(r, 20));
        return { ok: true, status: 200, data: { membershipId: 'mem-1', status: 'ACTIVE' } };
      },
    }),
    executePaymentReturnConfirm({
      session,
      storage,
      isActivated: isMembershipConfirmActivated,
      confirm: async () => {
        confirmCalls += 1;
        await new Promise((r) => setTimeout(r, 20));
        return { ok: true, status: 200, data: { membershipId: 'mem-1', status: 'ACTIVE' } };
      },
    }),
  ]);
  assert.equal(confirmCalls, 1);
  assert.equal(c1.status, 'activated');
  assert.equal(c2.status, 'activated');
});

test('membership helpers pick active > pending > fallback and validate guest join input', () => {
  assert.equal(
    pickCurrentMembership([
      { id: 'm1', status: 'EXPIRED' },
      { id: 'm2', status: 'PENDING' },
      { id: 'm3', status: 'ACTIVE' },
    ])?.id,
    'm3',
  );
  assert.equal(pickCurrentMembership([{ id: 'm1', status: 'PENDING' }])?.id, 'm1');
  assert.ok(validateMembershipJoinInput({ email: 'bad', password: '123' }, 'bs'));
  assert.equal(validateMembershipJoinInput({ email: 'clan@fkgracanica.ba', password: 'secret123' }, 'bs'), null);
});

test('membership registration handles an expired session before generic errors', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../app/clanstvo/MembershipClient.tsx', import.meta.url), 'utf8');
  const register = source.slice(source.indexOf('async function handleSignedInRegisterAndPay'), source.indexOf('async function handleGuestJoin'));
  assert.match(register, /res\.status === 401[^\n]*403[^\n]*\n\s*setReturnStatus\('unauthenticated'\)/);
});

test('missing public config never invents a membership or season-pass price', async () => {
  const { readFile } = await import('node:fs/promises');
  const member = await readFile(new URL('../app/clanstvo/MembershipClient.tsx', import.meta.url), 'utf8');
  const tickets = await readFile(new URL('../app/ulaznice/TicketsClient.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(member, /membershipAnnualPrice\s*\?\?\s*50/);
  assert.doesNotMatch(tickets, /seasonPassPrice\s*\?\?\s*0/);
});

test('account avatar and live preference actions use the cookie BFF without token access', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../app/clanstvo/AccountProfile.tsx', import.meta.url), 'utf8');
  assert.match(source, /fetch\(`\/api\/backend\$\{path\}`/);
  assert.match(source, /credentials: 'same-origin'/);
  assert.doesNotMatch(source, /getAccessToken|getRefreshToken|localStorage|Authorization/);
  assert.match(source, /onExpired\(\)/);
});

test('member overview uses BFF with no browser token handling and fixed-zone dates', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../app/clanstvo/MemberHomeStrip.tsx', import.meta.url), 'utf8');
  assert.match(source, /\/api\/backend\/public\/next-home-match/);
  assert.match(source, /\/api\/backend\/notifications\?unreadOnly=true/);
  assert.match(source, /formatSarajevoDateTime/);
  assert.doesNotMatch(source, /getAccessToken|getRefreshToken|localStorage|Authorization|toLocaleString/);
});

test('membership card export escapes member text and protects QR behind active status', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../app/clanstvo/MembershipCardView.tsx', import.meta.url), 'utf8');
  const doc = await readFile(new URL('../lib/membership-card-document.ts', import.meta.url), 'utf8');
  assert.match(source, /membership\.status === 'ACTIVE' && card\.qrCode/);
  assert.match(source, /buildMembershipCardsHtml/);
  assert.match(doc, /escapeHtml\(data\.memberName\)/);
  assert.match(doc, /escapeHtml\(data\.cardNumber\)/);
});
