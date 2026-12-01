import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const nextDir = resolve(fileURLToPath(new URL('..', import.meta.url)));

function findFreePort() {
  return new Promise((resolvePort, reject) => {
    const srv = http.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      srv.close(() => resolvePort(addr.port));
    });
    srv.on('error', reject);
  });
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const backendPort = await findFreePort();
const nextPort = await findFreePort();

// Mutable mid-session permissions per token to prove live DB revalidation on /auth/me & 403 enforcement
const tokenPermissions = new Map([
  ['tok-admin', ['dashboard.read', 'settings.read', 'users.read', 'rbac.read']],
  ['tok-member', []],
]);
let simulateMeFailure = false;

const mockBackend = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${backendPort}`);
  const path = url.pathname.replace(/^\/api\/v1/, '');
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';

  if (path === '/auth/refresh') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      if (JSON.parse(body || '{}').refreshToken !== 'refresh-valid') {
        res.writeHead(401, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ message: 'Unauthorized' }));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ accessToken: 'tok-admin', refreshToken: 'refresh-rotated' }));
    });
    return;
  }

  if (path === '/auth/me') {
    if (simulateMeFailure) {
      res.writeHead(503, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: 'Service Unavailable' }));
      return;
    }
    if (!token || !tokenPermissions.has(token)) {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: 'Unauthorized' }));
      return;
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({
        id: token === 'tok-admin' ? 'u-admin' : 'u-member',
        email: token === 'tok-admin' ? 'admin@fk.ba' : 'clan@fk.ba',
        permissions: tokenPermissions.get(token),
      }),
    );
    return;
  }

  if (path === '/settings/private') {
    const perms = tokenPermissions.get(token);
    if (!perms) {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: 'Unauthorized' }));
      return;
    }
    if (!perms.includes('settings.read')) {
      res.writeHead(403, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: 'Nedovoljna dozvola' }));
      return;
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ club_name: 'FK Gračanica' }));
    return;
  }

  if (path === '/notifications') {
    if (!token || !tokenPermissions.has(token)) {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: 'Unauthorized' }));
      return;
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ items: [{ id: 'n1', title: 'Nova vijest', readAt: null }], unreadCount: 1 }));
    return;
  }

  if (path === '/auth/logout') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  res.writeHead(404, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ message: 'Not found' }));
});

await new Promise((r) => mockBackend.listen(backendPort, '127.0.0.1', r));

const nextBin = resolve(nextDir, '../node_modules/next/dist/bin/next');
const server = spawn(process.execPath, [nextBin, 'start', '-p', String(nextPort), '-H', '127.0.0.1'], {
  cwd: nextDir,
  env: {
    ...process.env,
    NODE_ENV: 'production',
    INTERNAL_API_URL: `http://127.0.0.1:${backendPort}/api/v1`,
    NEXT_PUBLIC_API_URL: '/api/backend',
    NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${nextPort}`,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

try {
  await waitForServer(`http://127.0.0.1:${nextPort}/prijava`);

  // 1. Unauthenticated /admin and /admin/postavke -> 307 redirect to /prijava?next=...
  for (const path of ['/admin', '/admin/postavke', '/admin/vijesti']) {
    const r = await fetch(`http://127.0.0.1:${nextPort}${path}`, { redirect: 'manual' });
    assert.equal(r.status, 307, `${path} without cookie must 307 redirect`);
    assert.equal(
      r.headers.get('location'),
      `/prijava?next=${encodeURIComponent(path)}`,
    );
  }

  // F6: same-origin session endpoint is quiet for guests, but never trusts cookies
  // without backend verification and must not expose either token.
  const guestSession = await fetch(`http://127.0.0.1:${nextPort}/api/auth/me`);
  assert.equal(guestSession.status, 200);
  assert.equal(await guestSession.json(), null);
  assert.match(guestSession.headers.get('cache-control'), /no-store/);
  const expiredSession = await fetch(`http://127.0.0.1:${nextPort}/api/auth/me`, {
    headers: { cookie: 'fk_access_token=expired-tok' },
  });
  assert.equal(expiredSession.status, 200);
  assert.equal(await expiredSession.json(), null);
  const rotatedSession = await fetch(`http://127.0.0.1:${nextPort}/api/auth/me`, {
    headers: { cookie: 'fk_access_token=expired-tok; fk_refresh_token=refresh-valid' },
  });
  assert.equal(rotatedSession.status, 200);
  assert.equal((await rotatedSession.json()).id, 'u-admin');
  assert.match(rotatedSession.headers.get('set-cookie'), /fk_access_token=/);
  assert.match(rotatedSession.headers.get('cache-control'), /no-store/);
  const invalidRefresh = await fetch(`http://127.0.0.1:${nextPort}/api/auth/me`, {
    headers: { cookie: 'fk_refresh_token=refresh-invalid' },
  });
  assert.equal(invalidRefresh.status, 200);
  assert.equal(await invalidRefresh.json(), null);
  assert.match(invalidRefresh.headers.get('set-cookie'), /fk_refresh_token=/);

  // 2. Authenticated Admin BFF /auth/me + /settings/private + /notifications (Q3) -> 200
  const adminCookie = 'fk_access_token=tok-admin';
  const session = await fetch(`http://127.0.0.1:${nextPort}/api/auth/me`, { headers: { cookie: adminCookie } });
  assert.equal(session.status, 200);
  const sessionBody = await session.json();
  assert.ok(sessionBody.permissions.includes('settings.read'));
  assert.equal('accessToken' in sessionBody, false);
  assert.equal('refreshToken' in sessionBody, false);
  const meBefore = await fetch(`http://127.0.0.1:${nextPort}/api/backend/auth/me`, {
    headers: { cookie: adminCookie },
  });
  assert.equal(meBefore.status, 200);
  const meBeforeJson = await meBefore.json();
  assert.ok(meBeforeJson.permissions.includes('settings.read'));

  const settingsOk = await fetch(`http://127.0.0.1:${nextPort}/api/backend/settings/private`, {
    headers: { cookie: adminCookie },
  });
  assert.equal(settingsOk.status, 200);

  const notifOk = await fetch(
    `http://127.0.0.1:${nextPort}/api/backend/notifications?unreadOnly=true&limit=10`,
    { headers: { cookie: adminCookie } },
  );
  assert.equal(notifOk.status, 200);
  const notifJson = await notifOk.json();
  assert.equal(notifJson.unreadCount, 1);

  // 3. Mid-session permission revocation (same token, backend DB downgraded to Writer):
  //    /settings/private immediately returns 403 and /auth/me immediately returns new permissions
  tokenPermissions.set('tok-admin', ['news.manage', 'news.submit']);
  const settingsRevoked = await fetch(`http://127.0.0.1:${nextPort}/api/backend/settings/private`, {
    headers: { cookie: adminCookie },
  });
  assert.equal(settingsRevoked.status, 403);

  const meAfter = await fetch(`http://127.0.0.1:${nextPort}/api/backend/auth/me`, {
    headers: { cookie: adminCookie },
  });
  assert.equal(meAfter.status, 200);
  const meAfterJson = await meAfter.json();
  assert.deepEqual(meAfterJson.permissions, ['news.manage', 'news.submit']);

  // 4. Auth verification outage (503) propagates 503 cleanly (AuthProvider enters fail-closed error state)
  simulateMeFailure = true;
  const meFail = await fetch(`http://127.0.0.1:${nextPort}/api/backend/auth/me`, {
    headers: { cookie: adminCookie },
  });
  assert.equal(meFail.status, 503);
  const sessionFail = await fetch(`http://127.0.0.1:${nextPort}/api/auth/me`, { headers: { cookie: adminCookie } });
  assert.equal(sessionFail.status, 503, 'session verification outages must fail closed');
  simulateMeFailure = false;

  // 5. Logout clears cookies (Max-Age=0)
  const logoutRes = await fetch(`http://127.0.0.1:${nextPort}/api/auth/logout`, {
    method: 'POST',
    headers: { cookie: adminCookie },
  });
  assert.equal(logoutRes.status, 200);
  const setCookies = logoutRes.headers.getSetCookie?.() || [];
  assert.ok(setCookies.some((c) => c.includes('fk_access_token=') && /Max-Age=0/i.test(c)));
  assert.ok(setCookies.some((c) => c.includes('fk_refresh_token=') && /Max-Age=0/i.test(c)));

  // 6. Session expiry (unknown/expired token) -> 401
  const expiredRes = await fetch(`http://127.0.0.1:${nextPort}/api/backend/auth/me`, {
    headers: { cookie: 'fk_access_token=expired-tok' },
  });
  assert.equal(expiredRes.status, 401);

  console.log('F4-0 RBAC shell HTTP integration checks passed (6/6).');
} finally {
  server.kill('SIGTERM');
  mockBackend.close();
}
