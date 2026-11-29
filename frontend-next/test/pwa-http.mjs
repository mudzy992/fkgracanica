import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cp, mkdir } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { legacyRouteRedirects } from '../lib/legacy-route-redirects.mjs';

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const standaloneDir = path.join(projectDir, '.next/standalone/frontend-next');
const publicDir = path.join(projectDir, 'public');
const standaloneStaticDir = path.join(standaloneDir, '.next/static');

// Next's standalone output intentionally omits public and .next/static. Stage
// them exactly as the eventual runtime image must, without touching source.
await mkdir(path.dirname(standaloneStaticDir), { recursive: true });
await cp(path.join(projectDir, '.next/static'), standaloneStaticDir, { recursive: true, force: true });
await cp(publicDir, path.join(standaloneDir, 'public'), { recursive: true, force: true });

const portServer = net.createServer();
await new Promise((resolve, reject) => {
  portServer.once('error', reject);
  portServer.listen(0, '127.0.0.1', resolve);
});
const { port } = portServer.address();
await new Promise((resolve, reject) => portServer.close((error) => error ? reject(error) : resolve()));

const server = spawn(process.execPath, ['server.js'], {
  cwd: standaloneDir,
  env: { ...process.env, PORT: String(port), HOSTNAME: '127.0.0.1', NODE_ENV: 'production' },
  stdio: ['ignore', 'ignore', 'pipe'],
});
let stderr = '';
server.stderr.setEncoding('utf8');
server.stderr.on('data', (chunk) => { stderr += chunk; });
const baseUrl = `http://127.0.0.1:${port}`;

try {
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Standalone Next server exited (${server.exitCode}): ${stderr}`);
    try {
      const response = await fetch(`${baseUrl}/sw.js`);
      if (response.ok) { ready = true; break; }
    } catch { /* wait for startup */ }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.ok(ready, `Standalone Next server did not serve the service worker: ${stderr}`);

  const manifestResponse = await fetch(`${baseUrl}/manifest.webmanifest`);
  assert.equal(manifestResponse.status, 200);
  const manifest = await manifestResponse.json();
  assert.equal(manifest.name, 'FK Gračanica');
  assert.equal(manifest.scope, '/');
  for (const asset of ['/sw.js', '/offline.html', '/favicon.svg', '/icon.svg', '/apple-icon.png', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-512-maskable.png']) {
    const response = await fetch(`${baseUrl}${asset}`);
    assert.equal(response.status, 200, `${asset} should be served by the standalone Next runtime`);
  }
  const worker = await (await fetch(`${baseUrl}/sw.js`)).text();
  assert.match(worker, /fk-gracanica-next-v1/);

  const routeParams = { id: 'smoke-id', seasonId: 'smoke-season', editionId: 'smoke-edition' };
  for (const rule of legacyRouteRedirects) {
    const resolvePattern = (pattern) => pattern.replace(/:([A-Za-z0-9_]+)/g, (_, key) => routeParams[key]);
    const source = resolvePattern(rule.source);
    const destination = new URL(resolvePattern(rule.destination), baseUrl);
    const response = await fetch(`${baseUrl}${source}`, { redirect: 'manual' });
    assert.equal(response.status, 307, `${source} should return a temporary compatibility redirect`);
    const location = new URL(response.headers.get('location'), baseUrl);
    assert.equal(location.pathname, destination.pathname, `${source} should redirect to ${destination.pathname}`);
    assert.equal(location.search, destination.search, `${source} should preserve the configured destination query`);
  }
  console.log(`Next standalone HTTP smoke: PWA assets plus ${legacyRouteRedirects.length} temporary route redirects — OK`);
} finally {
  server.kill('SIGTERM');
  await new Promise((resolve) => {
    if (server.exitCode !== null) return resolve();
    server.once('exit', resolve);
    setTimeout(() => { server.kill('SIGKILL'); resolve(); }, 3000).unref();
  });
}
