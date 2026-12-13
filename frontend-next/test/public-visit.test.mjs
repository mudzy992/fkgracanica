import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { recordPublicVisit } from '../lib/public-visit.ts';

const oldWindow = globalThis.window;
const oldFetch = globalThis.fetch;
afterEach(() => { globalThis.window = oldWindow; globalThis.fetch = oldFetch; });
function storage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}
test('Vite visitor id persists and session sends once before POST completes', () => {
  const localStorage = storage(), sessionStorage = storage(), calls = [];
  globalThis.window = { localStorage, sessionStorage, crypto: { getRandomValues: bytes => bytes.fill(171) } };
  globalThis.fetch = (...args) => { calls.push(args); return Promise.resolve({ ok: true }); };
  recordPublicVisit(); recordPublicVisit();
  assert.equal(calls.length, 1);
  assert.equal(localStorage.getItem('fk_visitor_id'), 'ab'.repeat(16));
  assert.equal(sessionStorage.getItem('fk_visit_sent'), '1');
  assert.equal(calls[0][0], '/api/backend/public-analytics/visit');
  assert.deepEqual(JSON.parse(calls[0][1].body), { platform: 'web', visitorId: 'ab'.repeat(16) });
});
test('existing visitor id is reused in a new session', () => {
  const localStorage = storage(), sessionStorage = storage(); localStorage.setItem('fk_visitor_id', 'existing');
  globalThis.window = { localStorage, sessionStorage, crypto: { getRandomValues: () => { throw Error('unexpected'); } } };
  let body;
  globalThis.fetch = (_url, options) => { body = JSON.parse(options.body); return Promise.reject(Error('offline')); };
  recordPublicVisit();
  assert.deepEqual(body, { platform: 'web', visitorId: 'existing' });
  assert.equal(sessionStorage.getItem('fk_visit_sent'), '1');
});
test('unsubscribe token page never sends analytics or initializes visitor storage', () => {
  const localStorage = storage(), sessionStorage = storage();
  globalThis.window = { location: { pathname: '/newsletter/unsubscribe', search: '?token=secret' }, localStorage, sessionStorage, crypto: { getRandomValues: () => { throw Error('unexpected'); } } };
  globalThis.fetch = () => { throw Error('analytics must not run'); };
  recordPublicVisit();
  assert.equal(localStorage.getItem('fk_visitor_id'), null);
  assert.equal(sessionStorage.getItem('fk_visit_sent'), null);
});
