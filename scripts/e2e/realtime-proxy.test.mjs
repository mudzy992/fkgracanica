import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const compose = parse(readFileSync(new URL('../../docker-compose.e2e.yml', import.meta.url), 'utf8'));

test('E2E browser uses same-origin proxy for Next and Socket.IO upgrades', () => {
  const services = compose.services;
  assert.ok(services.proxy, 'a reverse proxy must front the browser origin');
  assert.ok(services.proxy.ports.some((port) => port.includes('E2E_NEXT_PORT')));
  assert.equal(services['frontend-next'].ports, undefined, 'Next must not claim the proxy browser port');
  const args = services['frontend-next'].build.args;
  assert.equal(args.NEXT_PUBLIC_REALTIME_URL, `${args.NEXT_PUBLIC_SITE_URL}/realtime`, 'build requires an absolute same-origin URL');
  const builtUrl = new URL(args.NEXT_PUBLIC_REALTIME_URL.replace('${E2E_NEXT_PORT:-4175}', '4175'));
  assert.equal(builtUrl.pathname, '/realtime');
  const conf = readFileSync(new URL('./nginx-e2e.conf', import.meta.url), 'utf8');
  assert.match(conf, /location\s+\^~\s+\/socket\.io\//);
  assert.match(conf, /proxy_pass\s+http:\/\/backend:3000;/);
  assert.match(conf, /proxy_http_version\s+1\.1;/);
  assert.match(conf, /proxy_set_header\s+Upgrade\s+\$http_upgrade;/);
  assert.match(conf, /proxy_set_header\s+Connection\s+\$connection_upgrade;/);
  assert.match(conf, /proxy_pass\s+http:\/\/frontend-next:3000;/);
});
