import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const serverPath = resolve(root, '.next/standalone/frontend-next/server.js');
const limits = new Map();
const requests = [];
let force429 = false;
const backend = createServer((req, res) => {
  const ip = req.headers['x-forwarded-for']?.split(',').at(-1)?.trim() || req.socket.remoteAddress;
  const bucket = limits.get(ip) ?? { start: Date.now(), count: 0 };
  if (Date.now() - bucket.start >= 60_000) { bucket.start = Date.now(); bucket.count = 0; }
  bucket.count++; limits.set(ip, bucket);
  requests.push({ ip, path: req.url });
  res.setHeader('content-type', 'application/json');
  if (force429 || bucket.count > 100) { res.statusCode = 429; return res.end(JSON.stringify({ statusCode: 429 })); }
  if (req.url.startsWith('/api/v1/search?')) return res.end(JSON.stringify({ news: [], players: [], matches: [] }));
  if (req.url === '/api/v1/museum') return res.end(JSON.stringify([{ id: 'exhibit', title: 'Historijski eksponat', year: 1984, category: 'photo' }]));
  res.statusCode = 404; res.end('{}');
});
backend.listen(0, '127.0.0.1'); await once(backend, 'listening');
const probe = createServer(); probe.listen(0, '127.0.0.1'); await once(probe, 'listening');
const port = probe.address().port; await new Promise(done => probe.close(done));
const child = spawn(process.execPath, [serverPath], { cwd: dirname(serverPath), env: { ...process.env, HOSTNAME:'127.0.0.1', PORT:String(port), NODE_ENV:'production', INTERNAL_API_URL:`http://127.0.0.1:${backend.address().port}/api/v1` }, stdio: ['ignore', 'ignore', 'pipe'] });
let logs = ''; child.stderr.on('data', data => { logs += data; });
const origin = `http://127.0.0.1:${port}`;
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw Error(`Next exited: ${child.exitCode}\n${logs}`);
    try { const r = await fetch(`${origin}/prijava`); if (r.ok) { ready = true; break; } } catch { /* starting */ }
    await new Promise(done => setTimeout(done, 500));
  }
  assert.ok(ready, 'Next server must start');
  for (let i = 1; i <= 101; i++) {
    const response = await fetch(`${origin}/pretraga?q=client${i}`, { headers: { 'x-forwarded-for': `198.51.100.${i}` } });
    await response.text();
  }
  const searches = requests.filter(r => r.path.startsWith('/api/v1/search?'));
  const uniqueIps = new Set(searches.map(r => r.ip));
  console.log(`101 clients, ${searches.length} backend search requests, ${uniqueIps.size} backend client IPs; 429 logs: ${(logs.match(/status=429/g) ?? []).length}`);
  assert.equal(searches.length, 101);
  assert.equal(uniqueIps.size, 101, `Expected one forwarded IP per client, got ${[...uniqueIps].join(', ')}`);
  assert.doesNotMatch(logs, /status=429/);
  const before = requests.length;
  for (let i = 1; i <= 100; i++) {
    const response = await fetch(`${origin}/muzej`, { headers: { 'x-forwarded-for': `203.0.113.${i}` } });
    const museumHtml = await response.text();
    assert.match(museumHtml, /Historijski eksponat/);
    assert.match(museumHtml, /Artefakti, uspomene i historijski trenuci kluba/);
    assert.match(museumHtml, /Predmeta/);
    assert.match(museumHtml, /Kategorije/);
  }
  const museumCount = requests.slice(before).filter(r => r.path === '/api/v1/museum').length;
  console.log(`100 museum renders: ${museumCount} backend requests`);
  assert.ok(museumCount <= 2, `Expected at most 2 museum requests, got ${museumCount}`);
  // Wait past the real 30 second TTL to exercise the deployed SSR path.
  await new Promise(done => setTimeout(done, 31_000));
  force429 = true;
  for (let i = 0; i < 2; i++) {
    const stale = await fetch(`${origin}/muzej`, { headers: { 'x-forwarded-for': '203.0.113.199' } });
    assert.match(await stale.text(), /Historijski eksponat/, '429 must serve the last good page content');
  }
  assert.equal(requests.slice(before).filter(r => r.path === '/api/v1/museum').length, 3, '429 must not be cached');
  assert.match(logs, /endpoint=\/museum status=429/);
  console.log('expired museum cache: 429 served last good content; second 429 retried and logged');
  const failedPage = await fetch(`${origin}/pretraga?q=uncached-throttle`, { headers: { 'x-forwarded-for': '203.0.113.200' } });
  const failedHtml = await failedPage.text();
  assert.doesNotMatch(failedHtml, /Nema rezultata za/, '429 must not masquerade as an empty successful search');
  assert.match(logs, /endpoint=\/search status=429/, 'server logs endpoint and 429');
  assert.match(failedHtml, /digest|Došlo je do greške|Something went wrong/, 'Next error boundary handles failed SSR');
  console.log('uncached 429: error boundary, no empty results, endpoint/status logged');
  for (const [route, endpoint] of [['/live/uncached-live', '/matches/:id'], ['/platforma', '/public/showcase']]) {
    const response = await fetch(`${origin}${route}`, { headers: { 'x-forwarded-for': '203.0.113.201' } });
    const html = await response.text();
    assert.notEqual(response.status, 404, `${route}: 429 is not a missing resource`);
    assert.match(html, /digest|Došlo je do greške|Something went wrong/, `${route}: error boundary`);
    assert.ok(logs.includes(`endpoint=${endpoint} status=429`), `${route}: endpoint/status logged`);
  }
  console.log('live and showcase: uncached 429 reaches error boundary, not 404');
  for (const route of ['/robots.txt', '/sitemap.xml']) {
    const response = await fetch(`${origin}${route}`, { headers: { 'x-forwarded-for': '203.0.113.202' } });
    await response.text();
    assert.ok(response.status >= 500, `${route}: do not silently return partial success on 429`);
  }
  assert.ok(requests.some(r => r.ip === '203.0.113.202' && r.path === '/api/v1/settings/public'));
  assert.match(logs, /endpoint=\/settings\/public status=429/);
  console.log('robots and sitemap: forwarded client IP and 429 is not a silent success');
} finally {
  child.kill('SIGTERM');
  await new Promise(done => backend.close(done));
}
