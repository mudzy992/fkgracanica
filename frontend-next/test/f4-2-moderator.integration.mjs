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

const modToken = 'tok-moderator';
const adminToken = 'tok-admin';
const settingsHitsByModerator = [];

const mockBackend = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${backendPort}`);
  const path = url.pathname.replace(/^\/api\/v1/, '');
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';

  if (path === '/settings/private' || path === '/email-log') {
    if (token === modToken) {
      settingsHitsByModerator.push(path);
      res.writeHead(403, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: 'Forbidden: missing settings.read' }));
      return;
    }
    if (token === adminToken) {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        path === '/email-log'
          ? JSON.stringify({ data: [{ id: 'e1', to: 'user@fk.ba', subject: 'Test', error: 'SMTP timeout', createdAt: '2026-11-29T10:00:00Z' }], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } })
          : JSON.stringify({ 'newsletter.blastEnabled': 'true' }),
      );
      return;
    }
  }

  if (path === '/dashboard/kpis' && (token === modToken || token === adminToken)) {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ pendingNews: 3, pendingGalleries: 1, pendingLive: 2, unreadInbox: 4 }));
    return;
  }

  if (path === '/newsletter/campaigns' && req.method === 'GET' && token === modToken) {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify([
        { id: 'c1', subject: 'Derbi kola', htmlBody: '<p>Dobrodošli</p>', textBody: 'Dobrodošli', status: 'DRAFT', sentCount: 0, failCount: 0, targetCount: 100, createdAt: '2026-11-29T09:00:00Z' },
      ]),
    );
    return;
  }

  if (path === '/newsletter/campaigns/c1/send' && req.method === 'POST' && token === modToken) {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id: 'c1', status: 'SENDING' }));
    return;
  }

  if (path === '/newsletter/export/csv' && req.method === 'GET' && token === modToken) {
    res.writeHead(200, {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="newsletter.csv"',
    });
    res.end('email,isActive\nclan@fk.ba,true\n');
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

  const modHeaders = { cookie: `fk_access_token=${modToken}` };
  const modMutationHeaders = {
    cookie: `fk_access_token=${modToken}`,
    origin: `http://127.0.0.1:${nextPort}`,
  };

  // 1. Moderator dashboard KPIs -> 200
  const kpisRes = await fetch(`http://127.0.0.1:${nextPort}/api/backend/dashboard/kpis`, {
    headers: modHeaders,
  });
  assert.equal(kpisRes.status, 200);

  // 2. Moderator lists newsletter campaigns & sends campaign WITHOUT settings.read -> 200 (0 HTTP 403)
  const listRes = await fetch(`http://127.0.0.1:${nextPort}/api/backend/newsletter/campaigns`, {
    headers: modHeaders,
  });
  assert.equal(listRes.status, 200);

  const sendRes = await fetch(`http://127.0.0.1:${nextPort}/api/backend/newsletter/campaigns/c1/send`, {
    method: 'POST',
    headers: modMutationHeaders,
  });
  assert.equal(sendRes.status, 200);

  // 3. Moderator exports newsletter CSV -> 200 text/csv
  const csvRes = await fetch(`http://127.0.0.1:${nextPort}/api/backend/newsletter/export/csv`, {
    headers: modHeaders,
  });
  assert.equal(csvRes.status, 200);
  assert.match(csvRes.headers.get('content-type') || '', /text\/csv/i);
  assert.match(await csvRes.text(), /clan@fk\.ba/);
  assert.equal(settingsHitsByModerator.length, 0, 'Moderator flow made 0 calls to /settings/private or /email-log');

  // 4. Administrator with settings.read accesses /email-log -> 200
  const emailLogRes = await fetch(`http://127.0.0.1:${nextPort}/api/backend/email-log?page=1&limit=20`, {
    headers: { cookie: `fk_access_token=${adminToken}` },
  });
  assert.equal(emailLogRes.status, 200);
  const emailLogJson = await emailLogRes.json();
  assert.equal(emailLogJson.data.length, 1);

  console.log('F4-2 Moderator communications & EmailLogPanel HTTP integration checks passed (4/4).');
} finally {
  server.kill('SIGTERM');
  mockBackend.close();
}
