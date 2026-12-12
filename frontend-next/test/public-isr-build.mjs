// Run after a production Next build made without a backend. Start it with an
// unavailable backend, then bring the backend up to check recovery/no stale shell.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const manifest = JSON.parse(readFileSync(`${root}/.next/prerender-manifest.json`, 'utf8'));
for (const route of ['/liga', '/muzej', '/galerija', '/o-klubu', '/o-klubu/kuca-slavnih', '/sponzori', '/tim', '/trofeji']) {
  assert.equal(manifest.routes[route], undefined, `${route} must not be prerendered without its backend`);
}
async function port() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const result = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return result;
}
const apiPort = await port();
const nextPort = await port();
const next = spawn(process.execPath, ['../node_modules/next/dist/bin/next', 'start', '-p', String(nextPort), '-H', '127.0.0.1'], {
  cwd: root,
  env: { ...process.env, INTERNAL_API_URL: `http://127.0.0.1:${apiPort}/api/v1`, NEXT_PUBLIC_SITE_URL: 'https://example.test' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let logs = '';
next.stdout.on('data', (chunk) => { logs += chunk; });
next.stderr.on('data', (chunk) => { logs += chunk; });
const base = `http://127.0.0.1:${nextPort}`;
let mock;
let correctStandingsRequested = false;
try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    if (next.exitCode !== null) throw new Error(`Next exited early: ${logs}`);
    try { await fetch(`${base}/api/health`); ready = true; break; } catch { await delay(250); }
  }
  assert.ok(ready, 'Next production server must start');
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(`${base}/liga`);
    const html = await response.text();
    // Next may have already streamed the shell and sent 200 before the server component fails.
    assert.ok(response.status === 500 || (response.status === 200 && html.includes('digest')), 'failure must surface as a server error or streamed error boundary');
    assert.notEqual(response.headers.get('x-nextjs-cache'), 'HIT');
    assert.ok(!html.includes('Tabela trenutno nije dostupna.'), 'failure must not become a valid empty state');
  }
  assert.match(logs, /\[public-data\] endpoint=\/seasons status=network-error/);
  mock = createServer((req, res) => {
    if (req.url === '/api/v1/statistics/standings?seasonId=edition-1') correctStandingsRequested = true;
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(req.url === '/api/v1/seasons' ? JSON.stringify([{ id: 'season-1', name: 'RECOVERY SEASON', isActive: true, competitions: [{ id: 'edition-1', competitionId: 'league-1', competition: { id: 'league-1', name: 'League', isLeague: true } }] }]) : JSON.stringify([]));
  });
  await new Promise((resolve) => mock.listen(apiPort, '127.0.0.1', resolve));
  const recovered = await fetch(`${base}/liga`);
  assert.equal(recovered.status, 200);
  assert.match(await recovered.text(), /RECOVERY SEASON/);
  assert.ok(correctStandingsRequested, 'recovery must request the real standings API');
  console.log('PASS: no prerender, unavailable backend errors without cached shell, and later backend recovery renders fresh data');
} finally {
  if (mock) await new Promise((resolve) => mock.close(resolve));
  next.kill('SIGTERM');
}
