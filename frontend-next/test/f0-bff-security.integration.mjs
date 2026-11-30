import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const standaloneDir = resolve(appDir, '.next/standalone/frontend-next');
const standaloneServer = resolve(standaloneDir, 'server.js');

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((done) => server.close(done));
  return port;
}

const backendPort = await freePort();
const nextPort = await freePort();
const seenRequests = [];
let refreshCount = 0;

const backend = createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString();
  seenRequests.push({
    method: request.method,
    url: request.url,
    xff: request.headers['x-forwarded-for'],
    realIp: request.headers['x-real-ip'],
    auth: request.headers.authorization,
    body,
  });

  const send = (status, value, extraHeaders = {}) => {
    response.writeHead(status, { 'content-type': 'application/json', ...extraHeaders });
    response.end(JSON.stringify(value));
  };

  if (request.url === '/api/v1/public/ping' && request.method === 'GET') {
    return send(200, { ok: true, xff: request.headers['x-forwarded-for'] ?? null });
  }
  if (request.url?.startsWith('/api/v1/uploads/files/') && request.method === 'GET') {
    const payload = Buffer.from('fake-webp-bytes');
    response.writeHead(200, {
      'content-type': 'image/webp',
      'content-length': String(payload.length),
      etag: '"logo-v1"',
    });
    return response.end(payload);
  }
  if (request.url === '/api/v1/public/app-releases/android/latest' && request.method === 'GET') {
    return send(200, { version: '2.1.0', apkSizeBytes: 5 * 1024 * 1024, releaseNotes: 'Stabilnost' });
  }
  if (request.url === '/api/v1/public/app-releases/android/latest/download' && request.method === 'GET') {
    const apk = Buffer.from('PK\x03\x04fake-apk');
    response.writeHead(200, {
      'content-type': 'application/vnd.android.package-archive',
      'content-disposition': 'attachment; filename="fk-gracanica-2.1.0.apk"',
      'content-length': String(apk.length),
    });
    return response.end(apk);
  }
  if (request.url === '/api/v1/news/slug/xss-test' && request.method === 'GET') {
    return send(200, {
      id: 'nx-1',
      slug: 'xss-test',
      title: 'XSS Test',
      content: '<p>Test tekst</p>',
      videoUrl: 'javascript:alert(1)',
    });
  }
  if (request.url === '/api/v1/news/slug/evil-iframe' && request.method === 'GET') {
    return send(200, {
      id: 'nx-2',
      slug: 'evil-iframe',
      title: 'Evil Frame Test',
      content: '<p>Test tekst</p>',
      videoUrl: 'https://evil.example/phish',
    });
  }
  if (request.url === '/api/v1/news/slug/valid-yt' && request.method === 'GET') {
    return send(200, {
      id: 'nx-3',
      slug: 'valid-yt',
      title: 'Valid YouTube Test',
      content: '<p>Test tekst</p>',
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });
  }
  if (request.url === '/api/v1/auth/login' && request.method === 'POST') {
    return send(200, {
      user: { id: 'u1', email: 'test@example.com' },
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
    });
  }
  if (request.url === '/api/v1/auth/refresh' && request.method === 'POST') {
    const parsed = JSON.parse(body || '{}');
    refreshCount += 1;
    if (parsed.refreshToken === 'refresh-1') {
      return send(200, { accessToken: 'access-2', refreshToken: 'refresh-2' });
    }
    if (parsed.refreshToken === 'refresh-2') {
      return send(200, { accessToken: 'access-3', refreshToken: 'refresh-3' });
    }
    return send(401, { message: 'invalid refresh' });
  }
  if (request.url === '/api/v1/auth/me' && request.method === 'GET') {
    return request.headers.authorization === 'Bearer access-1'
      ? send(200, { id: 'u1', email: 'test@example.com' })
      : send(401, { message: 'unauthorized' });
  }
  if (request.url === '/api/v1/news' && request.method === 'POST') {
    if (request.headers.authorization !== 'Bearer access-2') {
      return send(401, { message: 'expired access token' });
    }
    return send(201, { saved: JSON.parse(body) });
  }
  if (request.url === '/api/v1/news/n1' && request.method === 'PATCH') {
    if (request.headers.authorization !== 'Bearer access-3') {
      return send(401, { message: 'expired access token' });
    }
    return send(200, { updated: JSON.parse(body) });
  }
  return send(404, { message: `Unhandled ${request.method} ${request.url}` });
});

backend.listen(backendPort, '127.0.0.1');
await once(backend, 'listening');

const next = spawn(process.execPath, [standaloneServer], {
  cwd: standaloneDir,
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(nextPort),
    HOSTNAME: '127.0.0.1',
    INTERNAL_API_URL: `http://127.0.0.1:${backendPort}/api/v1`,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

const base = `http://127.0.0.1:${nextPort}`;
async function waitReady() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`${base}/api/backend/public/ping`);
      if (res.status === 200) return;
    } catch {
      // wait for server startup
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Standalone Next server did not become ready');
}

const failures = [];
async function check(name, fn) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name} -> ${err.message}`);
    failures.push({ name, error: err.message });
  }
}

try {
  await waitReady();
  seenRequests.length = 0;

  // F-SEC-001: Client IP forwarding (extract rightmost Coolify hop, strip spoofed left entry)
  await check('F-SEC-001: /api/backend forwards single rightmost X-Forwarded-For IP', async () => {
    const res = await fetch(`${base}/api/backend/public/ping`, {
      headers: { 'x-forwarded-for': '9.9.9.9, 203.0.113.42' },
    });
    assert.equal(res.status, 200);
    const last = seenRequests.at(-1);
    assert.equal(last.xff, '203.0.113.42');
    assert.equal(last.realIp, '203.0.113.42');
  });

  await check('F-SEC-001: /api/auth/login forwards single rightmost X-Forwarded-For IP', async () => {
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: {
        origin: base,
        'content-type': 'application/json',
        'x-forwarded-for': '1.1.1.1, 198.51.100.77',
      },
      body: JSON.stringify({ email: 'test@example.com', password: 'secret' }),
    });
    assert.equal(res.status, 200);
    const last = seenRequests.at(-1);
    assert.equal(last.url, '/api/v1/auth/login');
    assert.equal(last.xff, '198.51.100.77');
    assert.equal(last.realIp, '198.51.100.77');
  });

  // F-SEC-003: 401 refresh retry must preserve POST & PATCH bodies (never 502)
  await check('F-SEC-003: POST 401 refresh retry preserves JSON body without 502', async () => {
    const res = await fetch(`${base}/api/backend/news`, {
      method: 'POST',
      headers: {
        origin: base,
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.88',
        cookie: 'fk_access_token=expired; fk_refresh_token=refresh-1',
      },
      body: JSON.stringify({ title: 'Refresh Retry POST' }),
    });
    assert.equal(res.status, 201, `expected 201 after 401 refresh retry, got ${res.status}`);
    const payload = await res.json();
    assert.deepEqual(payload, { saved: { title: 'Refresh Retry POST' } });
    assert.ok(res.headers.getSetCookie().some((c) => c.startsWith('fk_refresh_token=refresh-2')));
    const refreshReq = seenRequests.find((r) => r.url === '/api/v1/auth/refresh');
    assert.equal(refreshReq?.xff, '203.0.113.88', 'refresh call must also forward client IP');
  });

  await check('F-SEC-003: PATCH 401 refresh retry preserves JSON body without 502', async () => {
    const res = await fetch(`${base}/api/backend/news/n1`, {
      method: 'PATCH',
      headers: {
        origin: base,
        'content-type': 'application/json',
        cookie: 'fk_access_token=expired; fk_refresh_token=refresh-2',
      },
      body: JSON.stringify({ title: 'Refresh Retry PATCH' }),
    });
    assert.equal(res.status, 200, `expected 200 after 401 refresh retry, got ${res.status}`);
    assert.deepEqual(await res.json(), { updated: { title: 'Refresh Retry PATCH' } });
  });

  // F-SEC-007: Block raw /auth/login, /auth/refresh, /auth/logout via generic BFF proxy
  await check('F-SEC-007: /api/backend/auth/login|refresh|logout blocked with 403 (auth/me stays 200)', async () => {
    const countBefore = seenRequests.length;
    for (const blocked of ['auth/login', 'auth/refresh', 'auth/logout']) {
      const res = await fetch(`${base}/api/backend/${blocked}`, {
        method: 'POST',
        headers: { origin: base, 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'a@b.c', password: 'x', refreshToken: 'refresh-1' }),
      });
      assert.equal(res.status, 403, `/api/backend/${blocked} must return 403, got ${res.status}`);
    }
    assert.equal(seenRequests.length, countBefore, 'blocked auth routes must never reach backend');

    const meRes = await fetch(`${base}/api/backend/auth/me`, {
      headers: { cookie: 'fk_access_token=access-1' },
    });
    assert.equal(meRes.status, 200, '/api/backend/auth/me must remain accessible');
  });

  // F-SEC-002 + F-DAT-002: Public uploads are cacheable — immutable ONLY for UUIDv4 originals/,
  // while renditions (thumbs/, medium/) and non-UUID/seeded files use max-age=86400 SWR=604800.
  await check('F-SEC-002 + F-DAT-002: UUIDv4 originals/ are immutable; thumbs/medium/non-UUID use 24h+SWR; non-upload stays no-store', async () => {
    const uuidOriginal = 'uploads/files/originals/550e8400-e29b-41d4-a716-446655440000.webp';
    const uuidRes = await fetch(`${base}/api/backend/${uuidOriginal}`, {
      headers: { cookie: 'fk_access_token=access-1' },
    });
    assert.equal(uuidRes.status, 200);
    assert.equal(uuidRes.headers.get('cache-control'), 'public, max-age=31536000, immutable');
    assert.equal(uuidRes.headers.get('content-type'), 'image/webp');
    assert.equal(uuidRes.headers.get('etag'), '"logo-v1"');
    assert.equal(Buffer.from(await uuidRes.arrayBuffer()).toString(), 'fake-webp-bytes');
    const uuidBackendReq = seenRequests.find((r) => r.url === `/api/v1/${uuidOriginal}`);
    assert.equal(uuidBackendReq?.auth, undefined, 'public upload fetch must not forward user Authorization header');

    for (const revalidatingPath of [
      'uploads/files/thumbs/550e8400-e29b-41d4-a716-446655440000.webp',
      'uploads/files/medium/550e8400-e29b-41d4-a716-446655440000.webp',
      'uploads/files/originals/club-logo.webp',
    ]) {
      const res = await fetch(`${base}/api/backend/${revalidatingPath}`, {
        headers: { cookie: 'fk_access_token=access-1' },
      });
      assert.equal(res.status, 200);
      assert.equal(
        res.headers.get('cache-control'),
        'public, max-age=86400, stale-while-revalidate=604800',
        `expected 24h+SWR for ${revalidatingPath}`,
      );
      const reqRecord = seenRequests.find((r) => r.url === `/api/v1/${revalidatingPath}`);
      assert.equal(reqRecord?.auth, undefined);
    }

    const apiRes = await fetch(`${base}/api/backend/public/ping`);
    assert.equal(apiRes.headers.get('cache-control'), 'no-store', 'dynamic API responses must stay no-store');
  });

  // F-B-001: /aplikacija SSR page must emit public relative APK download URL, never INTERNAL_API_URL
  await check('F-B-001: /aplikacija renders relative /api/backend APK link (never INTERNAL_API_URL) and streams APK', async () => {
    const pageRes = await fetch(`${base}/aplikacija`);
    assert.equal(pageRes.status, 200);
    const html = await pageRes.text();
    assert.doesNotMatch(
      html,
      new RegExp(`http://127\\.0\\.0\\.1:${backendPort}`),
      'HTML must never leak INTERNAL_API_URL to browser',
    );
    assert.match(
      html,
      /href="\/api\/backend\/public\/app-releases\/android\/latest\/download"/,
      'APK link must point to public relative /api/backend proxy route',
    );

    const apkRes = await fetch(`${base}/api/backend/public/app-releases/android/latest/download`);
    assert.equal(apkRes.status, 200);
    assert.match(apkRes.headers.get('content-disposition') ?? '', /fk-gracanica-2\.1\.0\.apk/);
    assert.equal(Buffer.from(await apkRes.arrayBuffer()).toString(), 'PK\x03\x04fake-apk');
  });

  // F-SEC-004: proxy.ts must allow /admin when fk_refresh_token is present (even if 15m access cookie expired)
  await check('F-SEC-004: proxy.ts accepts fk_refresh_token without fk_access_token and redirects when unauthenticated', async () => {
    const unauth = await fetch(`${base}/admin`, { redirect: 'manual' });
    assert.equal(unauth.status, 307);
    assert.match(unauth.headers.get('location') ?? '', /\/prijava\?next=%2Fadmin/);

    const refreshOnly = await fetch(`${base}/admin`, {
      redirect: 'manual',
      headers: { cookie: 'fk_refresh_token=refresh-1' },
    });
    assert.equal(
      refreshOnly.status,
      200,
      `expected 200 when fk_refresh_token cookie is present, got ${refreshOnly.status}`,
    );
  });

  // F-SEC-005: /prijava must sanitize ?next= server-side & client-side (block //evil.tld and external URLs)
  await check('F-SEC-005: /prijava?next=//evil.tld sanitizes redirect target to /admin', async () => {
    const evilRes = await fetch(`${base}/prijava?next=//evil.tld/phish`);
    assert.equal(evilRes.status, 200);
    const evilHtml = await evilRes.text();
    assert.match(evilHtml, /data-safe-next="\/admin"/, '/prijava must expose sanitized fallback /admin');
    assert.doesNotMatch(evilHtml, /data-safe-next="[^"]*evil\.tld/, 'data-safe-next must never contain external host');
    assert.doesNotMatch(evilHtml, /initialNext\\":\\"[^"]*evil\.tld/, 'client prop initialNext must never receive external host');

    const safeRes = await fetch(`${base}/prijava?next=%2Fadmin%2Fvijesti`);
    assert.equal(safeRes.status, 200);
    const safeHtml = await safeRes.text();
    assert.match(safeHtml, /data-safe-next="\/admin\/vijesti"/, '/prijava must preserve valid internal next path');
  });

  // F-SEC-006: /vijesti/[slug] must reject untrusted videoUrl iframes and normalize valid YouTube URLs
  await check('F-SEC-006: /vijesti/[slug] blocks javascript:/untrusted iframe URLs and normalizes YouTube to youtube-nocookie', async () => {
    const xssRes = await fetch(`${base}/vijesti/xss-test`);
    assert.equal(xssRes.status, 200);
    const xssHtml = await xssRes.text();
    assert.doesNotMatch(xssHtml, /<iframe/i, 'javascript: videoUrl must not render an iframe');

    const evilRes = await fetch(`${base}/vijesti/evil-iframe`);
    assert.equal(evilRes.status, 200);
    const evilHtml = await evilRes.text();
    assert.doesNotMatch(evilHtml, /<iframe/i, 'arbitrary external videoUrl must not render an iframe');
    assert.doesNotMatch(evilHtml, /evil\.example/i, 'arbitrary external host must not appear in iframe');

    const ytRes = await fetch(`${base}/vijesti/valid-yt`);
    assert.equal(ytRes.status, 200);
    const ytHtml = await ytRes.text();
    assert.match(
      ytHtml,
      /src="https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ"/,
      'valid YouTube URL must normalize to youtube-nocookie embed',
    );
    assert.match(ytHtml, /sandbox="/, 'iframe must include sandbox attribute');
  });

  // F-SEC-008: Production security headers on Next responses
  await check('F-SEC-008: responses include CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy', async () => {
    const res = await fetch(`${base}/aplikacija`);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(res.headers.get('permissions-policy') ?? '', /camera=\(self\)/);
    const csp = res.headers.get('content-security-policy') ?? '';
    assert.match(csp, /frame-ancestors 'self'/);
    assert.match(csp, /object-src 'none'/);
    assert.match(res.headers.get('strict-transport-security') ?? '', /max-age=31536000/);
  });

  // F-SEC-009: CSRF check must reject cross-site Referer when Origin header is omitted
  await check('F-SEC-009: BFF rejects cross-site Referer when Origin is absent', async () => {
    const res = await fetch(`${base}/api/backend/news`, {
      method: 'POST',
      headers: {
        referer: 'https://evil.example/csrf.html',
        'content-type': 'application/json',
        cookie: 'fk_access_token=access-2',
      },
      body: JSON.stringify({ title: 'CSRF attempt' }),
    });
    assert.equal(res.status, 403, `expected 403 for cross-site Referer without Origin, got ${res.status}`);
  });

  // F0-3 health endpoint
  await check('F0-3: GET /api/health returns 200 ok with Cache-Control: no-store', async () => {
    const res = await fetch(`${base}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await res.json(), { status: 'ok', service: 'frontend-next' });
  });

  if (failures.length > 0) {
    console.error(`\nF0 RED CHECK: ${failures.length} check(s) failed as expected on old code.`);
    process.exitCode = 1;
  } else {
    console.log(`\nF0 GREEN CHECK: all checks passed (refreshCount=${refreshCount}).`);
  }
} finally {
  next.kill('SIGTERM');
  backend.close();
}
