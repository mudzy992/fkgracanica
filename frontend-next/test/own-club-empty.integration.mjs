import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function freePort() { const server = net.createServer(); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); const {port} = server.address(); await new Promise(resolve => server.close(resolve)); return port; }
const apiPort = await freePort(), port = await freePort();
let ownStatus = 200;
let ownBody = '';
const api = http.createServer((req,res) => {
  res.setHeader('content-type', 'application/json');
  if (req.url === '/api/v1/clubs/own') { res.statusCode = ownStatus; return res.end(ownStatus === 200 ? ownBody : '{}'); }
  if (req.url?.startsWith('/api/v1/settings/') || req.url?.startsWith('/api/v1/cms/menus')) return res.end('{}');
  if (req.url === '/api/v1/club-timeline' || req.url === '/api/v1/hall-of-fame') return res.end('[]');
  res.statusCode = 404; res.end('{}');
});
await new Promise(resolve => api.listen(apiPort, '127.0.0.1', resolve));
const server = spawn(process.execPath, ['server.js'], {cwd:path.join(root,'.next/standalone/frontend-next'),env:{...process.env, PORT:String(port), HOSTNAME:'127.0.0.1', INTERNAL_API_URL:`http://127.0.0.1:${apiPort}/api/v1`},stdio:['ignore','pipe','pipe']});
let logs = '';
server.stdout.on('data', chunk => { logs += chunk; });
server.stderr.on('data', chunk => { logs += chunk; });
try {
  for (let i=0;i<80;i++) { try { await fetch(`http://127.0.0.1:${port}/tim`); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
  for (const route of ['/tim', '/o-klubu']) {
    const res = await fetch(`http://127.0.0.1:${port}${route}`);
    assert.equal(res.status, 200, `${route} must render with Nest empty 200 when no own club`);
    const body = await res.text();
    assert.match(body, route === '/tim' ? /Prvi tim/ : /Historija kluba trenutno nije dostupna/);
    assert.doesNotMatch(body, /digest/); 
  }
  ownBody = 'null';
  for (const route of ['/tim', '/o-klubu']) {
    const res = await fetch(`http://127.0.0.1:${port}${route}`);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.ok(!body.includes('digest'), `${route} must render JSON null`);
  }
  ownBody = JSON.stringify({ club: { id: 'secret-id', name: 'Person Name', email: 'person@example.test' } });
  const rejected = await fetch(`http://127.0.0.1:${port}/tim`);
  assert.ok((await rejected.text()).includes('digest'), 'invalid shape must not render as success');
  assert.match(logs, /endpoint=\/clubs\/own status=200 parser=invalid-shape body=/);
  assert.doesNotMatch(logs, /secret-id|Person Name|person@example\.test/);
  ownBody = 'broken private-token';
  const malformed = await fetch(`http://127.0.0.1:${port}/tim`);
  assert.ok((await malformed.text()).includes('digest'), 'invalid JSON must not render as success');
  assert.match(logs, /endpoint=\/clubs\/own status=200 parser=invalid-json body=\[unparseable body redacted\]/);
  assert.doesNotMatch(logs, /private-token/);
  ownStatus = 429;
  for (const route of ['/tim', '/o-klubu']) {
    const res = await fetch(`http://127.0.0.1:${port}${route}`);
    const body = await res.text();
    assert.ok(res.status === 500 || /digest/.test(body), `${route} must surface a rate limit instead of empty success`);
  }
  console.log('empty own club and HTTP 429 contract passed');
} finally { server.kill(); api.close(); }
