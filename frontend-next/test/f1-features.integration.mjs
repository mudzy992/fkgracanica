import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEME_INIT_SCRIPT, THEME_INIT_SCRIPT_SHA256 } from '../lib/theme.ts';

const nextDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const serverCandidates = [
  resolve(nextDir, '.next/standalone/frontend-next/server.js'),
  resolve(nextDir, '.next/standalone/server.js'),
];
const serverJs = serverCandidates.find((p) => existsSync(p));
assert.ok(serverJs, 'Build frontend-next first (missing standalone server.js)');

async function startServer(port, extraEnv = {}) {
  const proc = spawn(process.execPath, [serverJs], {
    cwd: resolve(serverJs, '..'),
    env: {
      ...process.env,
      PORT: String(port),
      HOSTNAME: '127.0.0.1',
      NODE_ENV: 'production',
      INTERNAL_API_URL: 'http://127.0.0.1:9',
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (r.ok) return proc;
    } catch {
      // Wait for standalone server to boot.
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  proc.kill('SIGTERM');
  throw new Error(`Next standalone server failed to start on port ${port}`);
}

async function stopServer(proc) {
  proc.kill('SIGTERM');
  await new Promise((r) => {
    if (proc.exitCode !== null) return r();
    proc.once('exit', r);
    setTimeout(() => {
      proc.kill('SIGKILL');
      r();
    }, 3000).unref();
  });
}

// 1. Default mode: FEATURE_PREMIUM_MODULES unset (OFF per Q1)
const portOff = 4111;
const serverOff = await startServer(portOff, {
  FEATURE_PREMIUM_MODULES: '',
  NEXT_PUBLIC_FEATURE_PREMIUM_MODULES: '',
});
try {
  const base = `http://127.0.0.1:${portOff}`;

  // Q1: /premium/*, /admin/shop, and /admin/loyalty return 404 when feature flag is off
  for (const path of [
    '/premium',
    '/premium/shop',
    '/premium/shop/cart',
    '/premium/shop/checkout',
    '/premium/loyalty',
    '/admin/shop',
    '/admin/loyalty',
  ]) {
    const res = await fetch(`${base}${path}`, { redirect: 'manual' });
    assert.equal(res.status, 404, `Expected 404 on ${path} when FEATURE_PREMIUM_MODULES is off, got ${res.status}`);
  }
  console.log('PASS: Q1: /premium/*, /admin/shop, and /admin/loyalty return 404 when feature flag is off');

  // Q2: Static/ISR page (/kontakt) includes synchronous pre-hydration theme script in <head> before <body>
  const kontaktRes = await fetch(`${base}/kontakt`);
  assert.equal(kontaktRes.status, 200);
  const kontaktHtml = await kontaktRes.text();
  const scriptMatch = kontaktHtml.match(/<script id="fk-theme-init">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'Expected <script id="fk-theme-init"> in rendered HTML');
  assert.equal(scriptMatch[1], THEME_INIT_SCRIPT, 'Rendered inline theme script must match THEME_INIT_SCRIPT byte-for-byte');
  const renderedHash = `'sha256-${createHash('sha256').update(scriptMatch[1], 'utf8').digest('base64')}'`;
  assert.equal(renderedHash, THEME_INIT_SCRIPT_SHA256);
  const headEnd = kontaktHtml.indexOf('</head>');
  const scriptPos = kontaktHtml.indexOf('<script id="fk-theme-init">');
  assert.ok(scriptPos > 0 && scriptPos < headEnd, 'Pre-hydration theme script must appear inside <head> before paint');
  assert.match(kontaktHtml, /<html lang="bs" class="dark" data-theme="dark"/);
  assert.match(kontaktRes.headers.get('content-security-policy') ?? '', /script-src 'self' 'unsafe-inline'/);
  console.log('PASS: Q2: /kontakt serves synchronous pre-hydration theme script inside <head> with exact SHA-256 and CSP compatibility');

  // Prove static/ISR build artifacts actually exist on disk for static/ISR routes
  for (const staticHtml of [
    '.next/server/app/kontakt.html',
    '.next/server/app/clanstvo.html',
    '.next/server/app/ulaznice.html',
    '.next/server/app/sponzori.html',
    '.next/server/app/trofeji.html',
    '.next/server/app/muzej.html',
    '.next/server/app/o-klubu.html',
    '.next/server/app/tim.html',
    '.next/server/app/liga.html',
    '.next/server/app/galerija.html',
  ]) {
    assert.ok(existsSync(resolve(nextDir, staticHtml)), `Expected static/ISR HTML artifact: ${staticHtml}`);
  }
  console.log('PASS: Q2: Static/ISR prerender artifacts generated on disk for 10 public routes');
} finally {
  await stopServer(serverOff);
}

// 2. Enabled mode: FEATURE_PREMIUM_MODULES=true unlocks /premium and /admin/shop (with auth gate)
const portOn = 4112;
const serverOn = await startServer(portOn, {
  FEATURE_PREMIUM_MODULES: 'true',
  NEXT_PUBLIC_FEATURE_PREMIUM_MODULES: 'true',
});
try {
  const base = `http://127.0.0.1:${portOn}`;
  const premiumRes = await fetch(`${base}/premium`, { redirect: 'manual' });
  assert.equal(premiumRes.status, 200, 'Expected /premium to return 200 when FEATURE_PREMIUM_MODULES=true');

  // /admin/shop still requires authentication via proxy.ts when unauthenticated -> 307 to /prijava
  const shopUnauthRes = await fetch(`${base}/admin/shop`, { redirect: 'manual' });
  assert.equal(shopUnauthRes.status, 307);
  assert.match(shopUnauthRes.headers.get('location') ?? '', /\/prijava\?next=%2Fadmin%2Fshop/);
  console.log('PASS: Q1: FEATURE_PREMIUM_MODULES=true unlocks /premium (200) and preserves auth gate on /admin/shop (307)');
} finally {
  await stopServer(serverOn);
}

console.log('\nF1 GREEN CHECK: all Q1/Q2 integration checks passed.');
