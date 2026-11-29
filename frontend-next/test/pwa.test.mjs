import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import manifest from '../app/manifest.ts';

const serviceWorker = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
const instrumentation = await readFile(new URL('../instrumentation-client.ts', import.meta.url), 'utf8');
const installBanner = await readFile(new URL('../components/public/PwaInstallBanner.tsx', import.meta.url), 'utf8');
const publicShell = await readFile(new URL('../components/public/PublicShell.tsx', import.meta.url), 'utf8');

test('Next PWA manifest retains the install identity, scope, and maskable icon', () => {
  const result = manifest();
  assert.equal(result.name, 'FK Gračanica');
  assert.equal(result.start_url, '/');
  assert.equal(result.scope, '/');
  assert.equal(result.display, 'standalone');
  assert.ok(result.icons?.some((icon) => icon.src === '/icons/icon-512-maskable.png' && icon.purpose === 'maskable'));
});

test('service worker is network-only for navigation and explicitly bypasses private/API routes', () => {
  assert.match(serviceWorker, /request\.mode === 'navigate'/);
  assert.match(serviceWorker, /fetch\(request\)\.catch/);
  assert.match(serviceWorker, /pathname\.startsWith\('\/api\/'\)/);
  assert.match(serviceWorker, /IMMUTABLE_PREFIX = '\/_next\/static\/'/);
  assert.match(serviceWorker, /url\.origin !== self\.location\.origin \|\| isApiPath\(url\.pathname\)/);
  assert.doesNotMatch(serviceWorker, /caches\.match\(request\).*navigate/s);
  assert.match(serviceWorker, /key === 'fk-gracanica-v3'/);
  assert.doesNotMatch(serviceWorker, /key\.startsWith\('fk-gracanica-'\)/);
});

test('service worker registration is progressive and uses the Next origin root scope', () => {
  assert.match(instrumentation, /'serviceWorker' in navigator/);
  assert.match(instrumentation, /register\('\/sw\.js', \{ scope: '\/' \}\)/);
  assert.match(instrumentation, /\.catch\(/);
});

test('install banner matches legacy dismissal policy and is mounted only in the public shell', () => {
  assert.match(installBanner, /fk_pwa_install_dismissed/);
  assert.match(installBanner, /beforeinstallprompt/);
  assert.match(installBanner, /outcome === 'accepted'/);
  assert.match(installBanner, /Ne sada/);
  assert.match(installBanner, /Instaliraj/);
  assert.match(publicShell, /<PwaInstallBanner \/>/);
  assert.match(publicShell, /if \(!shouldUsePublicShell\(pathname\)\) return children;/);
});
