import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const ACCESS_VALID = 'access-mem-user-1';
const REFRESH_VALID = 'refresh-mem-user-1';

function startMockBackend() {
  let membershipStatus = 'PENDING';
  let checkoutCount = 0;
  let confirmCalls = 0;
  let lastCheckoutBody = null;

  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString('utf8');
    const body = raw ? JSON.parse(raw) : {};
    const url = req.url ?? '/';
    const auth = req.headers.authorization ?? '';
    res.setHeader('Content-Type', 'application/json');

    if (url === '/api/v1/auth/login' && req.method === 'POST') {
      res.end(JSON.stringify({
        accessToken: ACCESS_VALID,
        refreshToken: REFRESH_VALID,
        user: { id: 'u-mem-1', email: body.email, firstName: 'Amar', lastName: 'Član', permissions: [] },
      }));
      return;
    }
    if (url === '/api/v1/auth/me') {
      if (auth !== `Bearer ${ACCESS_VALID}`) {
        res.statusCode = 401;
        res.end(JSON.stringify({ message: 'Unauthorized' }));
        return;
      }
      res.end(JSON.stringify({ id: 'u-mem-1', email: 'clan@fkgracanica.ba', firstName: 'Amar', lastName: 'Član', permissions: [] }));
      return;
    }
    if (url === '/api/v1/ticketing/config') {
      res.end(JSON.stringify({
        modulesMembership: true,
        modulesTicketing: true,
        membershipAnnualPrice: 50,
        membershipOnlineEnabled: true,
        onlineReady: true,
        readyProviders: ['monri'],
      }));
      return;
    }
    if (url === '/api/v1/membership/public/join' && req.method === 'POST') {
      if (body.email === 'existing@fkgracanica.ba') {
        res.statusCode = 409;
        res.end(JSON.stringify({
          statusCode: 409,
          error: 'Conflict',
          message: 'Račun s ovim emailom već postoji. Prijavite se i nastavite kupovinu članstva.',
        }));
        return;
      }
      res.statusCode = 201;
      res.end(JSON.stringify({
        membership: { id: 'mem-1', status: 'PENDING' },
        user: { id: 'u-mem-1', email: body.email },
        accessToken: ACCESS_VALID,
        refreshToken: REFRESH_VALID,
      }));
      return;
    }
    if (url === '/api/v1/membership/me') {
      if (auth !== `Bearer ${ACCESS_VALID}`) {
        res.statusCode = 401;
        res.end(JSON.stringify({ message: 'Unauthorized' }));
        return;
      }
      res.end(JSON.stringify([
        {
          id: 'mem-1',
          status: membershipStatus,
          endDate: '2027-11-29T00:00:00.000Z',
          card: membershipStatus === 'ACTIVE'
            ? { id: 'card-1', cardNumber: 'FK-0000MEM1', qrCode: 'member_9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d' }
            : null,
        },
      ]));
      return;
    }
    if (url === '/api/v1/payments/checkout/membership' && req.method === 'POST') {
      if (auth !== `Bearer ${ACCESS_VALID}`) {
        res.statusCode = 401;
        res.end(JSON.stringify({ message: 'Unauthorized' }));
        return;
      }
      checkoutCount += 1;
      lastCheckoutBody = body;
      const checkoutOrigin = new URL(body.successUrl).origin;
      res.statusCode = 201;
      res.end(JSON.stringify({
        url: `${checkoutOrigin}/placanje/monri?sid=m-mem-1`,
        sessionId: 'm-mem-1',
        provider: 'monri',
      }));
      return;
    }
    if (url.startsWith('/api/v1/payments/monri/form')) {
      if (auth !== `Bearer ${ACCESS_VALID}`) {
        res.statusCode = 401;
        res.end(JSON.stringify({ message: 'Unauthorized' }));
        return;
      }
      res.end(JSON.stringify({
        action: 'https://ipgtest.monri.com/v2/form',
        fields: {
          authenticity_token: 'mock-auth-token',
          digest: 'mock-sha512-digest',
          amount: '5000',
          currency: 'BAM',
          order_number: 'm-mem-1',
          order_info: 'Clanstvo FK Gracanica',
          transaction_type: 'purchase',
          language: 'ba',
          ch_full_name: 'Amar Clan',
          ch_email: 'clan@fkgracanica.ba',
        },
      }));
      return;
    }
    if (url === '/api/v1/payments/membership/confirm-session' && req.method === 'POST') {
      if (auth !== `Bearer ${ACCESS_VALID}`) {
        res.statusCode = 401;
        res.end(JSON.stringify({ message: 'Unauthorized' }));
        return;
      }
      confirmCalls += 1;
      if (body.sessionId === 'm-bad-digest') {
        res.statusCode = 400;
        res.end(JSON.stringify({ message: 'Monri potpis povrata nije validan' }));
        return;
      }
      membershipStatus = 'ACTIVE';
      res.statusCode = 201;
      res.end(JSON.stringify({ membershipId: 'mem-1', status: 'ACTIVE' }));
      return;
    }
    if (url === '/api/v1/auth/refresh') {
      res.statusCode = 401;
      res.end(JSON.stringify({ message: 'Expired refresh token' }));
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
        stats: () => ({ membershipStatus, checkoutCount, confirmCalls, lastCheckoutBody }),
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

const { server: backend, port: backendPort, stats } = await startMockBackend();
const nextPort = 3422;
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

const serverLogs = [];
child.stdout?.on('data', (chunk) => serverLogs.push(chunk.toString('utf8')));
child.stderr?.on('data', (chunk) => serverLogs.push(chunk.toString('utf8')));

try {
  await waitForHealth(nextPort);

  // 1. Public /clanstvo renders cleanly (200) and contains zero Monri secrets, passwords, or tokens
  const pageRes = await fetch(`${origin}/clanstvo`);
  assert.equal(pageRes.status, 200);
  const pageHtml = await pageRes.text();
  assert.match(pageHtml, /Članstvo/);
  assert.doesNotMatch(pageHtml, /merchantKey|accessToken|refreshToken|SuperTajnaLozinka99/i);

  // 2a. F3-0 SECURITY: raw /api/backend/membership/public/join MUST be blocked (403) so JWTs never leak in JSON
  const blockedJoin = await fetch(`${origin}/api/backend/membership/public/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ email: 'clan@fkgracanica.ba', password: 'SuperTajnaLozinka99', firstName: 'Amar' }),
  });
  assert.equal(blockedJoin.status, 403);

  // 2b. F3-0 SECURITY: cross-origin CSRF to /api/auth/join-membership MUST be blocked (403)
  const csrfJoin = await fetch(`${origin}/api/auth/join-membership`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    body: JSON.stringify({ email: 'clan@fkgracanica.ba', password: 'SuperTajnaLozinka99' }),
  });
  assert.equal(csrfJoin.status, 403);
  assert.equal(csrfJoin.headers.get('cache-control'), 'no-store');

  // 2c. F3-0 SECURITY: 409 existing email returns neutral UI message (no "već postoji" echo) + no-store
  const dupJoin = await fetch(`${origin}/api/auth/join-membership`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ email: 'existing@fkgracanica.ba', password: 'SuperTajnaLozinka99' }),
  });
  assert.equal(dupJoin.status, 409);
  assert.equal(dupJoin.headers.get('cache-control'), 'no-store');
  const dupJson = await dupJoin.json();
  assert.doesNotMatch(dupJson.message, /već postoji/i);

  // 2d. F3-0 SECURITY: dedicated /api/auth/join-membership sets httpOnly cookies, strips tokens, sets no-store
  const joinRes = await fetch(`${origin}/api/auth/join-membership`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ email: 'clan@fkgracanica.ba', password: 'SuperTajnaLozinka99', firstName: 'Amar' }),
  });
  assert.equal(joinRes.status, 201);
  assert.equal(joinRes.headers.get('cache-control'), 'no-store');
  const joinRaw = await joinRes.text();
  assert.doesNotMatch(joinRaw, new RegExp(ACCESS_VALID));
  assert.doesNotMatch(joinRaw, new RegExp(REFRESH_VALID));
  assert.doesNotMatch(joinRaw, /accessToken|refreshToken|SuperTajnaLozinka99/);
  const joinJson = JSON.parse(joinRaw);
  assert.equal(joinJson.membership.id, 'mem-1');
  const rawSetCookies = joinRes.headers.getSetCookie();
  assert.equal(rawSetCookies.some((c) => c.startsWith('fk_access_token=') && /httponly/i.test(c)), true);
  assert.equal(rawSetCookies.some((c) => c.startsWith('fk_refresh_token=') && /httponly/i.test(c)), true);
  const cookies = rawSetCookies.map((c) => c.split(';')[0]).join('; ');

  // 3. Membership Monri checkout (exact real backend contract: HTTP 201 + absolute bridge URL + sessionId + provider)
  const checkoutRes = await fetch(`${origin}/api/backend/payments/checkout/membership`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookies },
    body: JSON.stringify({
      membershipId: 'mem-1',
      provider: 'monri',
      successUrl: `${origin}/clanstvo?paid=1&provider=monri&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${origin}/clanstvo?cancelled=1`,
    }),
  });
  assert.equal(checkoutRes.status, 201);
  const checkoutJson = await checkoutRes.json();
  assert.equal(checkoutJson.url, `${origin}/placanje/monri?sid=m-mem-1`);
  assert.equal(checkoutJson.sessionId, 'm-mem-1');
  assert.equal(checkoutJson.provider, 'monri');
  assert.equal('amount' in stats().lastCheckoutBody, false);
  assert.equal('currency' in stats().lastCheckoutBody, false);

  // 4. Monri bridge page & form fetch via httpOnly cookie
  const bridgePage = await fetch(`${origin}/placanje/monri?sid=m-mem-1`);
  assert.equal(bridgePage.status, 200);
  const monriFormRes = await fetch(`${origin}/api/backend/payments/monri/form?sessionId=m-mem-1&origin=${encodeURIComponent(origin)}`, {
    headers: { Cookie: cookies },
  });
  assert.equal(monriFormRes.status, 200);
  assert.equal(monriFormRes.headers.get('cache-control'), 'no-store');
  const monriForm = await monriFormRes.json();
  assert.equal(monriForm.action, 'https://ipgtest.monri.com/v2/form');

  // 5. Return FAILURE (invalid digest -> 400; membership remains PENDING)
  const failConfirm = await fetch(`${origin}/api/backend/payments/membership/confirm-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookies },
    body: JSON.stringify({ sessionId: 'm-bad-digest', provider: 'monri', returnUrl: `${origin}/clanstvo?paid=1` }),
  });
  assert.equal(failConfirm.status, 400);
  assert.equal(stats().membershipStatus, 'PENDING');

  // 6. Return EXPIRED SESSION (expired cookie -> 401; membership remains PENDING)
  const expiredConfirm = await fetch(`${origin}/api/backend/payments/membership/confirm-session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      Cookie: 'fk_access_token=expired; fk_refresh_token=expired',
    },
    body: JSON.stringify({ sessionId: 'm-mem-1', provider: 'monri', returnUrl: `${origin}/clanstvo?paid=1` }),
  });
  assert.equal(expiredConfirm.status, 401);
  assert.equal(stats().membershipStatus, 'PENDING');

  // 7. Return SUCCESS -> ACTIVE (HTTP 201) + /membership/me returns card + Cache-Control: no-store
  const okConfirm = await fetch(`${origin}/api/backend/payments/membership/confirm-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookies },
    body: JSON.stringify({ sessionId: 'm-mem-1', provider: 'monri', returnUrl: `${origin}/clanstvo?paid=1&digest=ok` }),
  });
  assert.equal(okConfirm.status, 201);
  const okJson = await okConfirm.json();
  assert.equal(okJson.status, 'ACTIVE');

  const meMem = await fetch(`${origin}/api/backend/membership/me`, { headers: { Cookie: cookies } });
  assert.equal(meMem.status, 200);
  assert.equal(meMem.headers.get('cache-control'), 'no-store');
  const meMemJson = await meMem.json();
  assert.equal(meMemJson[0].status, 'ACTIVE');
  assert.equal(meMemJson[0].card.cardNumber, 'FK-0000MEM1');

  // 8. F3-0 SECURITY: verify password and tokens NEVER appeared in Next server stdout/stderr logs
  const combinedLogs = serverLogs.join('');
  assert.doesNotMatch(combinedLogs, /SuperTajnaLozinka99/);
  assert.doesNotMatch(combinedLogs, new RegExp(ACCESS_VALID));
  assert.doesNotMatch(combinedLogs, new RegExp(REFRESH_VALID));

  console.log('F2-2 Membership + Monri + F3-0 Join Security HTTP integration passed.');
} finally {
  child.kill('SIGTERM');
  backend.close();
}
