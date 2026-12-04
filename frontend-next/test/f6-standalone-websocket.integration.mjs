// Run against a built production standalone server, never the dev server or proxy.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import net from 'node:net';
import { once } from 'node:events';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverPath = path.join(root, '.next/standalone/frontend-next/server.js');
const probe = net.createServer();
probe.listen(0, '127.0.0.1');
await once(probe, 'listening');
const { port } = probe.address();
await new Promise((resolve, reject) => probe.close((e) => e ? reject(e) : resolve()));
const server = spawn(process.execPath, [serverPath], { cwd: path.dirname(serverPath), env: { ...process.env, NODE_ENV: 'production', HOSTNAME: '127.0.0.1', PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] });
let output = '';
for (const stream of [server.stdout, server.stderr]) stream.on('data', (data) => { output += data; });
try {
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`standalone did not become ready: ${output}`)), 20000);
    server.stdout.on('data', (data) => { if (String(data).includes('Ready')) { clearTimeout(timer); resolve(); } });
    server.once('exit', (code) => { clearTimeout(timer); reject(new Error(`standalone exited ${code}: ${output}`)); });
  });
  await ready;
  for (const urlPath of ['/', '/api/health', '/socket.io/?EIO=4&transport=websocket', '/realtime', '/_next/webpack-hmr']) {
    const result = await new Promise((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port, path: urlPath, headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==' } });
      req.setTimeout(5000, () => req.destroy(Object.assign(new Error(`upgrade timed out for ${urlPath}`), { code: 'UPGRADE_TIMEOUT' })));
      req.on('upgrade', (res, socket) => { socket.destroy(); resolve(res.statusCode); });
      req.on('response', (res) => { res.resume(); resolve(res.statusCode); });
      // Next's production server may reject an upgrade by closing the socket
      // without any HTTP response. That is not a 101; other errors are failures.
      req.on('error', (error) => error.code === 'ECONNRESET' ? resolve('connection closed without HTTP response') : error.code === 'UPGRADE_TIMEOUT' ? resolve('timeout without HTTP response') : reject(error));
      req.end();
    });
    assert.notEqual(result, 101, `${urlPath} accepted WebSocket upgrade`);
    console.log(`${urlPath}: ${result}`);
    // RISK-02 accepts no 101 during this bounded probe, including closed or
    // silent sockets. This is not proof of a non-101 HTTP response, nor proof
    // that outbound ws use or every possible upgrade path is non-exploitable.
  }
} finally {
  server.kill('SIGTERM');
  await once(server, 'exit').catch(() => {});
}
