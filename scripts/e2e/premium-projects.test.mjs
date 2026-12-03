import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
const file = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('isolated premium on/off services share the same production image but not runtime flag', () => {
  const compose = parse(file('docker-compose.e2e.yml'));
  const off = compose.services['frontend-next'];
  const on = compose.services['frontend-next-premium'];
  assert.equal(off.image, on.image);
  assert.equal(off.environment.FEATURE_PREMIUM_MODULES, undefined);
  assert.equal(on.environment.FEATURE_PREMIUM_MODULES, 'true');
  assert.ok(compose.services['proxy-premium'].ports.some((port) => port.includes('E2E_PREMIUM_PORT')));
  const proxy = file('scripts/e2e/nginx-e2e-premium.conf');
  assert.match(proxy, /proxy_pass http:\/\/frontend-next-premium:3000/);
  assert.match(proxy, /proxy_pass http:\/\/backend:3000/);
});
