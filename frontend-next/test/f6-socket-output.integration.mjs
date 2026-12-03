// Run after a production build. Test only the traced Socket.IO dependency;
// Next's separately bundled fallback ws remains in standalone and is reported.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const full = path.join(dir, item.name);
    return item.isDirectory() ? files(full) : [full];
  });
}
const next = new URL('../.next/', import.meta.url).pathname;
const server = files(path.join(next, 'server'));
const standalone = files(path.join(next, 'standalone'));
for (const filename of [...server, ...standalone]) {
  if (!/\.(?:js|cjs|mjs|map)$/.test(filename)) continue;
  const source = fs.readFileSync(filename, 'utf8');
  assert.ok(!source.includes('node_modules/engine.io-client/node_modules/ws/'), `${filename} traces the vulnerable client ws`);
  assert.ok(!source.includes('_autoPong'), `${filename} contains the vulnerable client ws implementation marker`);
}
const browserChunks = files(path.join(next, 'static', 'chunks')).filter((p) => p.endsWith('.js'));
assert.ok(browserChunks.some((filename) => fs.readFileSync(filename, 'utf8').includes('websocket error')), 'browser Socket.IO transport must still be bundled');
const nextFallback = standalone.filter((p) => p.includes('/next/dist/compiled/ws/'));
console.log(`PASS: client ws absent from SSR code; browser transport present. Next internal compiled ws fallback files still present: ${nextFallback.length}.`);
