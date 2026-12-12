import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadOwnedTicketQr } from '../lib/ticket-qr-dialog.mjs';
import { generateQrCode } from '../../backend/src/common/utils/qr.util.ts';
import { isHighEntropyTicketQrCode } from '../lib/ticketing-public.ts';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const ACCESS_USER_A = 'access-ticket-user-a';
const ACCESS_USER_B = 'access-ticket-user-b';

function startMockBackend() {
  const secretQr = generateQrCode('ticket');
  assert.equal(isHighEntropyTicketQrCode(secretQr), true);

  let orderStatus = 'pending';
  let ticketStatus = 'RESERVED';
  let lastReserveBody = null;
  let lastCheckoutBody = null;

  const orderA = () => ({
    id: 'ord-a-1',
    userId: 'user-a',
    status: orderStatus,
    total: 10,
    createdAt: '2026-11-29T12:00:00.000Z',
    payment: { status: orderStatus === 'paid' ? 'CONFIRMED' : 'PENDING_ONLINE' },
    tickets: [
      {
        id: 'tkt-a-1',
        category: 'Zapad',
        price: 10,
        qrCode: secretQr,
        status: ticketStatus,
        matchId: 'match-home-1',
        match: {
          id: 'match-home-1',
          scheduledAt: '2026-12-06T14:00:00.000Z',
          homeClub: { name: 'FK Gračanica' },
          awayClub: { name: 'FK Bratstvo' },
        },
      },
    ],
  });

  function userFor(authHeader) {
    if (authHeader === `Bearer ${ACCESS_USER_A}`) return { id: 'user-a', email: 'a@fkgracanica.ba', permissions: [] };
    if (authHeader === `Bearer ${ACCESS_USER_B}`) return { id: 'user-b', email: 'b@fkgracanica.ba', permissions: [] };
    return null;
  }

  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString('utf8');
    const body = raw ? JSON.parse(raw) : {};
    const url = req.url ?? '/';
    const user = userFor(req.headers.authorization ?? '');
    res.setHeader('Content-Type', 'application/json');

    if (url === '/api/v1/auth/login' && req.method === 'POST') {
      const isB = body.email === 'b@fkgracanica.ba';
      res.end(JSON.stringify({
        accessToken: isB ? ACCESS_USER_B : ACCESS_USER_A,
        refreshToken: isB ? 'refresh-b' : 'refresh-a',
        user: { id: isB ? 'user-b' : 'user-a', email: body.email, permissions: [] },
      }));
      return;
    }
    if (url === '/api/v1/auth/refresh') {
      res.statusCode = 401;
      res.end(JSON.stringify({ message: 'Expired' }));
      return;
    }
    if (url === '/api/v1/ticketing/config') {
      res.end(JSON.stringify({
        modulesTicketing: true,
        onlineReady: true,
        readyProviders: ['monri'],
        salesModes: { boxOffice: true, online: true, onlineReady: true },
        categories: [{ id: 'cat-west', label: 'Zapad', price: 10, isActive: true }],
        activeTicketMatch: {
          id: 'match-home-1',
          scheduledAt: '2026-12-06T14:00:00.000Z',
          homeClub: { name: 'FK Gračanica' },
          awayClub: { name: 'FK Bratstvo' },
        },
      }));
      return;
    }
    if (url === '/api/v1/ticketing/reserve' && req.method === 'POST') {
      if (!user) { res.statusCode = 401; res.end(JSON.stringify({ message: 'Unauthorized' })); return; }
      lastReserveBody = body;
      res.statusCode = 201;
      res.end(JSON.stringify(orderA()));
      return;
    }
    if (url === '/api/v1/payments/checkout/tickets' && req.method === 'POST') {
      if (!user) { res.statusCode = 401; res.end(JSON.stringify({ message: 'Unauthorized' })); return; }
      lastCheckoutBody = body;
      const checkoutOrigin = new URL(body.successUrl).origin;
      res.statusCode = 201;
      res.end(JSON.stringify({
        url: `${checkoutOrigin}/placanje/monri?sid=t-ord-a-1`,
        sessionId: 't-ord-a-1',
        provider: 'monri',
      }));
      return;
    }
    if (url === '/api/v1/payments/tickets/confirm-session' && req.method === 'POST') {
      if (!user) { res.statusCode = 401; res.end(JSON.stringify({ message: 'Unauthorized' })); return; }
      // Ownership check (matches MonriOps.confirmTicket: where: { id, userId })
      if (user.id !== 'user-a') {
        res.statusCode = 400;
        res.end(JSON.stringify({ message: 'Narudžba nije pronađena' }));
        return;
      }
      if (body.sessionId === 't-bad-digest') {
        res.statusCode = 400;
        res.end(JSON.stringify({ message: 'Monri potpis povrata nije validan' }));
        return;
      }
      orderStatus = 'paid';
      ticketStatus = 'PAID_AT_BOX_OFFICE';
      res.statusCode = 201;
      res.end(JSON.stringify({ orderId: 'ord-a-1', status: 'paid' }));
      return;
    }
    if (url === '/api/v1/ticketing/orders' && req.method === 'GET') {
      if (!user) { res.statusCode = 401; res.end(JSON.stringify({ message: 'Unauthorized' })); return; }
      // Strict per-user scoping (matches TicketingService.findOrders(user.id))
      res.end(JSON.stringify(user.id === 'user-a' ? [orderA()] : []));
      return;
    }
    if (url === '/api/v1/ticketing/orders/ord-a-1' && req.method === 'GET') {
      if (!user) { res.statusCode = 401; res.end(JSON.stringify({ message: 'Unauthorized' })); return; }
      // Matches BE-07/P-B07-3: TicketingService.findOrderById returns 404 to non-owner
      if (user.id !== 'user-a' && !user.permissions.includes('ticketing.manage')) {
        res.statusCode = 404;
        res.end(JSON.stringify({ message: 'Narudžba nije pronađena' }));
        return;
      }
      res.end(JSON.stringify(orderA()));
      return;
    }
    if (url.startsWith('/api/v1/settings/public') || url.startsWith('/api/v1/cms/menus')) {
      res.end(JSON.stringify({}));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ message: 'Not found' }));
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () =>
      resolve({
        server,
        port: server.address().port,
        secretQr,
        stats: () => ({ orderStatus, ticketStatus, lastReserveBody, lastCheckoutBody }),
      }),
    );
  });
}

async function waitForHealth(port) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (res.ok) return;
    } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Next standalone server failed to start');
}

async function loginCookies(origin, email) {
  const res = await fetch(`${origin}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ email, password: 'secret123' }),
  });
  assert.equal(res.status, 200);
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}

const { server: backend, port: backendPort, secretQr, stats } = await startMockBackend();
const nextPort = 3423;
const origin = `http://127.0.0.1:${nextPort}`;
const serverJs = join(ROOT, '.next/standalone/frontend-next/server.js');
const child = spawn(process.execPath, [serverJs], {
  cwd: join(ROOT, '.next/standalone/frontend-next'),
  env: {
    ...process.env,
    PORT: String(nextPort),
    HOSTNAME: '127.0.0.1',
    NODE_ENV: 'production',
    INTERNAL_API_URL: `http://127.0.0.1:${backendPort}/api/v1`,
    NEXT_PUBLIC_SITE_URL: origin,
  },
  stdio: 'pipe',
});

try {
  await waitForHealth(nextPort);

  // 1. /ulaznice renders cleanly (200) without Monri secrets
  const pageRes = await fetch(`${origin}/ulaznice`);
  assert.equal(pageRes.status, 200);
  const pageHtml = await pageRes.text();
  assert.match(pageHtml, /Ulaznice/);
  assert.doesNotMatch(pageHtml, /merchantKey/i);

  // 2. Sign in User A and User B via httpOnly cookies
  const cookiesA = await loginCookies(origin, 'a@fkgracanica.ba');
  const cookiesB = await loginCookies(origin, 'b@fkgracanica.ba');

  // 3. User A reserves & initiates Monri checkout (exact backend contract: HTTP 201 + absolute bridge URL, NO client price/amount/currency)
  const reserveRes = await fetch(`${origin}/api/backend/ticketing/reserve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookiesA },
    body: JSON.stringify({ matchId: 'match-home-1', category: 'Zapad', categoryId: 'cat-west', quantity: 1, paymentIntent: 'online' }),
  });
  assert.equal(reserveRes.status, 201);
  assert.equal('price' in stats().lastReserveBody, false);

  const checkoutRes = await fetch(`${origin}/api/backend/payments/checkout/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookiesA },
    body: JSON.stringify({
      orderId: 'ord-a-1',
      provider: 'monri',
      successUrl: `${origin}/ulaznice?paid=1&provider=monri&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${origin}/ulaznice?cancelled=1`,
    }),
  });
  assert.equal(checkoutRes.status, 201);
  const checkoutPayload = await checkoutRes.json();
  assert.equal(checkoutPayload.url, `${origin}/placanje/monri?sid=t-ord-a-1`);
  assert.equal(checkoutPayload.sessionId, 't-ord-a-1');
  assert.equal(checkoutPayload.provider, 'monri');
  assert.equal('amount' in stats().lastCheckoutBody, false);
  assert.equal('currency' in stats().lastCheckoutBody, false);

  // 4. Failure & Expired Session returns leave order pending
  const failRes = await fetch(`${origin}/api/backend/payments/tickets/confirm-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookiesA },
    body: JSON.stringify({ sessionId: 't-bad-digest', provider: 'monri' }),
  });
  assert.equal(failRes.status, 400);
  assert.equal(stats().orderStatus, 'pending');

  const expiredRes = await fetch(`${origin}/api/backend/payments/tickets/confirm-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: 'fk_access_token=expired; fk_refresh_token=expired' },
    body: JSON.stringify({ sessionId: 't-ord-a-1', provider: 'monri' }),
  });
  assert.equal(expiredRes.status, 401);
  assert.equal(stats().orderStatus, 'pending');

  // 5. User B CANNOT confirm User A's session
  const hijackConfirm = await fetch(`${origin}/api/backend/payments/tickets/confirm-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookiesB },
    body: JSON.stringify({ sessionId: 't-ord-a-1', provider: 'monri' }),
  });
  assert.equal(hijackConfirm.status, 400);

  // 6. User A confirms payment -> order paid (HTTP 201) + QR active + Cache-Control: no-store
  const okRes = await fetch(`${origin}/api/backend/payments/tickets/confirm-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookiesA },
    body: JSON.stringify({ sessionId: 't-ord-a-1', provider: 'monri', returnUrl: `${origin}/ulaznice?paid=1&digest=ok` }),
  });
  assert.equal(okRes.status, 201);
  assert.equal((await okRes.json()).status, 'paid');

  const ordersARes = await fetch(`${origin}/api/backend/ticketing/orders`, { headers: { Cookie: cookiesA } });
  assert.equal(ordersARes.status, 200);
  assert.equal(ordersARes.headers.get('cache-control'), 'no-store');
  const ordersA = await ordersARes.json();
  assert.equal(ordersA.length, 1);
  assert.equal(ordersA[0].tickets[0].status, 'PAID_AT_BOX_OFFICE');
  assert.equal(ordersA[0].tickets[0].qrCode, secretQr);

  // 7. QR AUTHORIZATION PROOF: User B & unauthenticated CANNOT fetch User A's ticket/QR!
  const unauthOrder = await fetch(`${origin}/api/backend/ticketing/orders/ord-a-1`);
  assert.equal(unauthOrder.status, 401);

  const userBDirect = await fetch(`${origin}/api/backend/ticketing/orders/ord-a-1`, { headers: { Cookie: cookiesB } });
  assert.equal(userBDirect.status, 404);
  const userBDirectText = await userBDirect.text();
  assert.doesNotMatch(userBDirectText, new RegExp(secretQr));

  // There is no public ticket-by-ID route; submitting a foreign ticket ID to the existing order route cannot reveal QR.
  const foreignTicketId = await fetch(`${origin}/api/backend/ticketing/orders/tkt-a-1`, { headers: { Cookie: cookiesB } });
  assert.ok([403, 404].includes(foreignTicketId.status));
  assert.doesNotMatch(await foreignTicketId.text(), new RegExp(secretQr));

  // Exercise the dialog loader through the actual BFF with each user's session.
  const asUser = (cookie) => (path, options) => fetch(`${origin}${path}`, { ...options, headers: { Cookie: cookie } });
  const deniedDialog = await loadOwnedTicketQr('ord-a-1', 'tkt-a-1', undefined, asUser(cookiesB));
  assert.deepEqual(deniedDialog, { kind: 'unavailable' });
  const ownerDialog = await loadOwnedTicketQr('ord-a-1', 'tkt-a-1', undefined, asUser(cookiesA));
  assert.deepEqual(ownerDialog, { kind: 'ready', qr: secretQr });
  const foreignTicketInOwnOrder = await loadOwnedTicketQr('ord-a-1', 'some-other-ticket', undefined, asUser(cookiesA));
  assert.deepEqual(foreignTicketInOwnOrder, { kind: 'unavailable' });

  const userBList = await fetch(`${origin}/api/backend/ticketing/orders`, { headers: { Cookie: cookiesB } });
  assert.equal(userBList.status, 200);
  assert.deepEqual(await userBList.json(), []);

  console.log('F2-3 Ticketing + Monri + QR Authorization HTTP integration passed.');
} finally {
  child.kill('SIGTERM');
  backend.close();
}
