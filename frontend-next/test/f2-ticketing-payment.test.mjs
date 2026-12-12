import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSeasonPassCheckoutBody,
  buildSignInReturnHref,
  buildTicketCheckoutBody,
  createSubmitGuard,
  executePaymentReturnConfirm,
  parsePaymentReturnParams,
} from '../lib/payment-return.ts';
import {
  buildTicketReserveBody,
  canCancelOrder,
  canPayOrderOnline,
  canRequestRefund,
  canShowTicketQr,
  filterTicketOrders,
  isHighEntropyTicketQrCode,
  isSeasonPassConfirmActivated,
  isTicketConfirmActivated,
} from '../lib/ticketing-public.ts';
import { generateQrCode } from '../../backend/src/common/utils/qr.util.ts';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
  };
}

test('ticketing reserve and checkout payloads never send client price, amount, or currency', () => {
  const reserveBody = buildTicketReserveBody({
    matchId: 'match-1',
    category: 'Zapad',
    categoryId: 'cat-west',
    quantity: 2,
    paymentIntent: 'online',
  });
  assert.deepEqual(reserveBody, {
    matchId: 'match-1',
    category: 'Zapad',
    categoryId: 'cat-west',
    quantity: 2,
    paymentIntent: 'online',
  });
  assert.equal('price' in reserveBody, false);
  assert.equal('amount' in reserveBody, false);
  assert.equal('currency' in reserveBody, false);

  const checkoutBody = buildTicketCheckoutBody({
    orderId: 'ord-1',
    provider: 'monri',
    origin: 'https://fkgracanica.ba',
  });
  assert.equal(checkoutBody.orderId, 'ord-1');
  assert.equal(checkoutBody.provider, 'monri');
  assert.equal('price' in checkoutBody, false);
  assert.equal('amount' in checkoutBody, false);
  assert.equal('currency' in checkoutBody, false);

  const seasonBody = buildSeasonPassCheckoutBody({
    passId: 'sp-1',
    provider: 'monri',
    origin: 'https://fkgracanica.ba',
  });
  assert.equal(seasonBody.passId, 'sp-1');
  assert.equal('price' in seasonBody, false);
  assert.equal('amount' in seasonBody, false);
  assert.equal('currency' in seasonBody, false);
});

test('ticket return: SUCCESS confirms strictly from backend paid status and unlocks QR only for paid tickets', async () => {
  const storage = memoryStorage();
  let confirmCalls = 0;

  // Unpaid/pending backend status must NOT activate despite ?paid=1
  const pending = await executePaymentReturnConfirm({
    session: { kind: 'tickets', sessionId: 't-ord-pending', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isTicketConfirmActivated,
    confirm: async () => {
      confirmCalls += 1;
      return { ok: true, status: 200, data: { orderId: 'ord-1', status: 'pending' } };
    },
  });
  assert.equal(pending.status, 'pending');

  // Paid backend status activates and persists confirmation marker
  const paid = await executePaymentReturnConfirm({
    session: { kind: 'tickets', sessionId: 't-ord-1', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isTicketConfirmActivated,
    confirm: async () => {
      confirmCalls += 1;
      return { ok: true, status: 200, data: { orderId: 'ord-1', status: 'paid' } };
    },
  });
  assert.equal(paid.status, 'activated');
  assert.equal(confirmCalls, 2);

  // Page refresh does NOT re-call backend confirm or create duplicate orders
  const afterRefresh = await executePaymentReturnConfirm({
    session: { kind: 'tickets', sessionId: 't-ord-1', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isTicketConfirmActivated,
    confirm: async () => {
      confirmCalls += 1;
      return { ok: true, status: 200, data: { orderId: 'ord-1', status: 'paid' } };
    },
  });
  assert.equal(afterRefresh.status, 'activated');
  assert.equal(confirmCalls, 2);

  // QR shown ONLY when ticket status is PAID_AT_BOX_OFFICE
  assert.equal(canShowTicketQr('PAID_AT_BOX_OFFICE'), true);
  assert.equal(canShowTicketQr('RESERVED'), false);
  assert.equal(canShowTicketQr('CANCELLED'), false);
  assert.equal(canShowTicketQr('REFUND_REQUESTED'), false);
  assert.equal(canShowTicketQr('USED'), false);
});

test('ticket return: CANCEL, FAILURE, and EXPIRED SESSION (401) are handled safely', async () => {
  const cancelledParams = parsePaymentReturnParams(new URLSearchParams('cancelled=1'));
  assert.equal(cancelledParams.cancelled, true);
  assert.equal(cancelledParams.paid, false);

  const storage = memoryStorage();
  const failed = await executePaymentReturnConfirm({
    session: { kind: 'tickets', sessionId: 't-bad', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isTicketConfirmActivated,
    confirm: async () => ({ ok: false, status: 400, data: { message: 'Invalid Monri return digest' } }),
  });
  assert.equal(failed.status, 'error');

  const expired = await executePaymentReturnConfirm({
    session: { kind: 'tickets', sessionId: 't-exp', userId: 'u-1', provider: 'monri' },
    storage,
    isActivated: isTicketConfirmActivated,
    confirm: async () => ({ ok: false, status: 401 }),
  });
  assert.equal(expired.status, 'unauthenticated');
  assert.equal(
    buildSignInReturnHref('/ulaznice?paid=1&provider=monri&session_id=t-exp', '/ulaznice'),
    '/prijava?next=%2Fulaznice%3Fpaid%3D1%26provider%3Dmonri%26session_id%3Dt-exp',
  );
  assert.equal(isSeasonPassConfirmActivated({ status: 'ACTIVE' }), true);
  assert.equal(isSeasonPassConfirmActivated({ status: 'PENDING' }), false);
});

test('double-submit on reserve/checkout never creates duplicate ticket orders', async () => {
  const guard = createSubmitGuard();
  let reserveCalls = 0;

  const reserveOnce = () =>
    guard.run(async () => {
      reserveCalls += 1;
      await new Promise((r) => setTimeout(r, 20));
      return { id: 'ord-single' };
    });

  const [first, second] = await Promise.all([reserveOnce(), reserveOnce()]);
  assert.equal(reserveCalls, 1);
  assert.deepEqual(first, { id: 'ord-single' });
  assert.equal(second, undefined);
});

test('QR ticket codes have 128-bit cryptographic entropy (unguessable) and reject predictable formats', () => {
  const generated = new Set();
  for (let i = 0; i < 100; i += 1) {
    const code = generateQrCode('ticket');
    assert.equal(isHighEntropyTicketQrCode(code), true, `Invalid QR code format: ${code}`);
    assert.equal(generated.has(code), false, 'Duplicate QR code generated');
    generated.add(code);
  }
  // Predictable / low-entropy codes must be rejected
  assert.equal(isHighEntropyTicketQrCode('ticket_1'), false);
  assert.equal(isHighEntropyTicketQrCode('ticket_00000001'), false);
  assert.equal(isHighEntropyTicketQrCode('ticket_zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz'), false);
  assert.equal(isHighEntropyTicketQrCode(''), false);
});

test('order state helpers enforce payment, cancellation, refund, and filter rules', () => {
  const pendingOrder = {
    id: 'o1',
    status: 'pending',
    total: 20,
    payment: { status: 'PENDING_BOX_OFFICE' },
    tickets: [{ id: 't1', category: 'Zapad', price: 10, qrCode: 'ticket_a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4', status: 'RESERVED' }],
  };
  const paidOrder = {
    id: 'o2',
    status: 'paid',
    total: 10,
    payment: { status: 'CONFIRMED' },
    tickets: [{ id: 't2', category: 'Zapad', price: 10, qrCode: 'ticket_11112222333344445555666677778888', status: 'PAID_AT_BOX_OFFICE' }],
  };
  const usedOrder = {
    id: 'o3',
    status: 'paid',
    total: 10,
    payment: { status: 'CONFIRMED' },
    tickets: [{ id: 't3', category: 'Zapad', price: 10, qrCode: 'ticket_99998888777766665555444433332222', status: 'USED' }],
  };

  assert.equal(canPayOrderOnline(pendingOrder, true), true);
  assert.equal(canPayOrderOnline(paidOrder, true), false);
  assert.equal(canCancelOrder(pendingOrder), true);
  assert.equal(canCancelOrder(paidOrder), false);
  assert.equal(canRequestRefund(paidOrder), true);
  assert.equal(canRequestRefund(usedOrder), false);
  assert.equal(filterTicketOrders([pendingOrder, paidOrder], 'active').length, 1);
  assert.equal(filterTicketOrders([pendingOrder, paidOrder], 'reserved').length, 1);
});

test('ticket reservation and actions preserve the sign-in return on expired session', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../app/ulaznice/TicketsClient.tsx', import.meta.url), 'utf8');
  for (const [start, end] of [['handleReserveAndOptionallyPay', 'handlePayExistingOrder'], ['handleOrderAction', 'handleSeasonPassCheckout'], ['handleSeasonPassCheckout', 'const returnHref']]) {
    const section = source.slice(source.indexOf(`async function ${start}`), source.indexOf(end === 'const returnHref' ? end : `async function ${end}`));
    assert.match(section, /status === 401[^\n]*403[^\n]*\n\s*setReturnStatus\('unauthenticated'\)/, start);
    if (start === 'handleSeasonPassCheckout') assert.match(section, /checkoutRes\.status === 401[^\n]*403[^\n]*\n\s*setReturnStatus\('unauthenticated'\)/);
  }
});

test('account tickets use BFF, server checkout amounts and confirmed ticket statuses', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../app/clanstvo/MemberTickets.tsx', import.meta.url), 'utf8');
  const list = await readFile(new URL('../app/ulaznice/TicketOrderList.tsx', import.meta.url), 'utf8');
  assert.match(source, /\/api\/backend\/ticketing\/orders/);
  assert.match(source, /buildTicketCheckoutBody\(\{ orderId, provider, origin:/);
  assert.match(source, /guard\.current\.run/);
  assert.match(source, /pass\?\.status === 'ACTIVE' && pass\.qrCode/);
  assert.match(list, /canShowTicketQr\(ticket\.status\)/);
  assert.match(list, /timeZone: 'Europe\/Sarajevo'/);
  assert.doesNotMatch(source, /getAccessToken|getRefreshToken|localStorage|Authorization/);
});
