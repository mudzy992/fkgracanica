import test from 'node:test';
import assert from 'node:assert/strict';
import { browserRealtimeConfig, resolveRealtimeConfig } from '../lib/live-realtime.ts';

const api = 'https://api.fkgracanica.ba101.top/realtime';
const web = 'https://fkgracanica.ba101.top';
test('browser uses exactly the configured HTTPS backend origin and namespace', () => {
  const previousUrl = process.env.NEXT_PUBLIC_REALTIME_URL;
  const previousPath = process.env.NEXT_PUBLIC_SOCKET_IO_PATH;
  const previousWindow = globalThis.window;
  try {
    process.env.NEXT_PUBLIC_REALTIME_URL = api;
    process.env.NEXT_PUBLIC_SOCKET_IO_PATH = '/socket.io';
    globalThis.window = { location: { origin: web } };
    assert.deepEqual(browserRealtimeConfig(), { url: api, path: '/socket.io' });
  } finally {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_REALTIME_URL; else process.env.NEXT_PUBLIC_REALTIME_URL = previousUrl;
    if (previousPath === undefined) delete process.env.NEXT_PUBLIC_SOCKET_IO_PATH; else process.env.NEXT_PUBLIC_SOCKET_IO_PATH = previousPath;
    if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
  }
});
test('rejects non-HTTPS, unsafe, BFF and unconfigured origins', () => {
  for (const url of ['http://evil.example/realtime', '//evil.example/realtime', 'javascript:alert(1)', 'https://evil.example/realtime', 'https://fkgracanica.ba101.top/realtime', 'https://api.fkgracanica.ba101.top/api/backend/realtime', 'https://user@api.fkgracanica.ba101.top/realtime', 'https://api.fkgracanica.ba101.top/realtime?x=1']) {
    assert.deepEqual(resolveRealtimeConfig({ realtimeUrl: url, configuredRealtimeUrl: api, origin: web, socketPath: '/api/backend/socket.io' }), { url: '/realtime', path: '/socket.io' }, url);
  }
  assert.deepEqual(resolveRealtimeConfig({ realtimeUrl: api, configuredRealtimeUrl: api, origin: web, socketPath: '/socket.io' }), { url: api, path: '/socket.io' });
});
test('same-origin relative E2E and loopback HTTP remain supported', () => {
  assert.deepEqual(resolveRealtimeConfig({ realtimeUrl: '/realtime', origin: 'http://127.0.0.1:4175', socketPath: '/backend/socket.io' }), { url: '/realtime', path: '/backend/socket.io' });
  assert.deepEqual(resolveRealtimeConfig({ realtimeUrl: 'http://127.0.0.1:4175/realtime', origin: 'http://127.0.0.1:4175', socketPath: '/backend/socket.io' }), { url: '/realtime', path: '/backend/socket.io' });
});
