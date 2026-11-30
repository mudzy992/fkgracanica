import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const nextDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nextBin = path.resolve(nextDir, '..', 'node_modules', 'next', 'dist', 'bin', 'next');

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      srv.close(() => resolve(addr.port));
    });
    srv.on('error', reject);
  });
}

async function waitForReady(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const backendPort = await freePort();
const nextPort = await freePort();

const MEMBER_A_TOKEN = 'member-a-jwt';
const MEMBER_A_ORDERS = [
  {
    id: 'order-a-1',
    userId: 'user-member-a',
    status: 'PAID',
    tickets: [{ id: 't-a-1', status: 'PAID', qrCode: 'QR-MEMBER-A-SECRET', category: 'Zapad' }],
  },
];
const MEMBER_B_ORDER_ID = 'order-b-secret-999';

const mockBackend = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${backendPort}`);
  const pathname = url.pathname;
  const auth = req.headers.authorization ?? '';

  const send = (status, body) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };

  if (auth !== `Bearer ${MEMBER_A_TOKEN}`) {
    return send(401, { statusCode: 401, message: 'Unauthorized' });
  }

  if (pathname === '/api/v1/auth/me') {
    return send(200, {
      id: 'user-member-a',
      email: 'clan.a@fkgracanica.ba',
      firstName: 'Amir',
      lastName: 'Član',
      permissions: [],
    });
  }

  if (pathname === '/api/v1/membership/me') {
    return send(200, [
      {
        id: 'mem-a-1',
        status: 'ACTIVE',
        card: { id: 'card-a-1', cardNumber: 'FKG-2026-0001', qrCode: 'MEMBER-QR-A' },
      },
    ]);
  }

  if (pathname === '/api/v1/ticketing/orders') {
    return send(200, MEMBER_A_ORDERS);
  }

  // IDOR check matching backend TicketingService.findOrderById(orderId, user)
  if (pathname === `/api/v1/ticketing/orders/${MEMBER_B_ORDER_ID}`) {
    return send(403, { statusCode: 403, message: 'Forbidden resource' });
  }

  if (pathname === '/api/v1/ticketing/orders/nonexistent-order-404') {
    return send(404, { statusCode: 404, message: 'Narudžba nije pronađena' });
  }

  // Member attempting to read another member's membership or admin endpoints -> 403
  if (pathname === '/api/v1/membership/mem-b-2' || pathname === '/api/v1/users' || pathname === '/api/v1/audit') {
    return send(403, { statusCode: 403, message: 'Forbidden resource' });
  }

  return send(404, { statusCode: 404, message: 'Not Found' });
});

await new Promise((resolve) => mockBackend.listen(backendPort, '127.0.0.1', resolve));

const nextProc = spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', String(nextPort)], {
  cwd: nextDir,
  env: {
    ...process.env,
    NODE_ENV: 'production',
    INTERNAL_API_URL: `http://127.0.0.1:${backendPort}/api/v1`,
    NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${nextPort}`,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

try {
  await waitForReady(`http://127.0.0.1:${nextPort}/api/health`);

  // 1. Unauthenticated /moj-racun redirects cleanly to /prijava?next=/moj-racun
  const unauthMemberPage = await fetch(`http://127.0.0.1:${nextPort}/moj-racun`, {
    redirect: 'manual',
  });
  assert.equal(unauthMemberPage.status, 307);
  assert.match(unauthMemberPage.headers.get('location') ?? '', /\/prijava\?next=%2Fmoj-racun/);

  const cookieHeader = `fk_access_token=${MEMBER_A_TOKEN}`;

  // 2. Authenticated Član renders /moj-racun with 200 OK and robots noindex
  const memberPage = await fetch(`http://127.0.0.1:${nextPort}/moj-racun`, {
    headers: { cookie: cookieHeader },
    redirect: 'manual',
  });
  assert.equal(memberPage.status, 200);
  const html = await memberPage.text();
  assert.match(html, /noindex/);

  // 3. Authenticated Član reads own membership & own tickets through BFF
  const ownMem = await fetch(`http://127.0.0.1:${nextPort}/api/backend/membership/me`, {
    headers: { cookie: cookieHeader },
  });
  assert.equal(ownMem.status, 200);
  const ownMemJson = await ownMem.json();
  assert.equal(ownMemJson[0].card.cardNumber, 'FKG-2026-0001');

  const ownOrders = await fetch(`http://127.0.0.1:${nextPort}/api/backend/ticketing/orders`, {
    headers: { cookie: cookieHeader },
  });
  assert.equal(ownOrders.status, 200);
  const ownOrdersJson = await ownOrders.json();
  assert.equal(ownOrdersJson[0].id, 'order-a-1');

  // 4. IDOR proof: Član A attempting to fetch Član B's order gets 403 Forbidden (zero data leak)
  const idorOrder = await fetch(
    `http://127.0.0.1:${nextPort}/api/backend/ticketing/orders/${MEMBER_B_ORDER_ID}`,
    { headers: { cookie: cookieHeader } },
  );
  assert.equal(idorOrder.status, 403);
  const idorOrderText = await idorOrder.text();
  assert.doesNotMatch(idorOrderText, /QR-|ticket|secret/i);

  // 5. Missing order returns 404 Not Found
  const missingOrder = await fetch(
    `http://127.0.0.1:${nextPort}/api/backend/ticketing/orders/nonexistent-order-404`,
    { headers: { cookie: cookieHeader } },
  );
  assert.equal(missingOrder.status, 404);

  // 6. IDOR / privilege escalation proof: Član A reading other membership / users / audit -> 403
  for (const forbiddenPath of ['/api/backend/membership/mem-b-2', '/api/backend/users', '/api/backend/audit']) {
    const res = await fetch(`http://127.0.0.1:${nextPort}${forbiddenPath}`, {
      headers: { cookie: cookieHeader },
    });
    assert.equal(res.status, 403, `Član must receive 403 on ${forbiddenPath}`);
  }

  console.log('F4-6 Member portal (/moj-racun) & IDOR 403/404 HTTP checks passed (6/6).');
} finally {
  nextProc.kill('SIGTERM');
  mockBackend.close();
}
