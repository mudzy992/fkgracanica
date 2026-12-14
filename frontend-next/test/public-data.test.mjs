import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { safePublicBodyPreview } from '../lib/public-diagnostic.ts';

function load(fetch, errors, now = () => Date.now()) {
  const source = readFileSync(new URL('../lib/public-data.ts', import.meta.url), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  const fetchResponse = async (...args) => {
    const response = await fetch(...args);
    // Existing fixtures use json(); adapt them to the real Response.text API
    // now needed for logging a redacted preview of rejected bodies.
    if (response.ok && !response.text && response.json) response.text = async () => JSON.stringify(await response.json());
    if (response.status === undefined) response.status = 200;
    return response;
  };
  vm.runInNewContext(js, { exports, Date: class extends Date { static now() { return now(); } }, require: name => name.includes('public-diagnostic') ? { safePublicBodyPreview } : ({ getApiUrl: () => 'http://example.invalid/api/v1' }), fetch: fetchResponse, console: { error: (message) => errors.push(message) } });
  return exports;
}

test('public fetch logs one safe line and throws on network, HTTP and invalid payload', async () => {
  for (const [fetcher, expected] of [
    [async () => { throw new Error('secret query and token'); }, 'network-error'],
    [async () => ({ ok: false, status: 503 }), '503'],
    [async () => ({ ok: true, json: async () => { throw new Error('secret'); } }), 'invalid-json'],
    [async () => ({ ok: true, json: async () => ({ secret: 'token' }) }), 'invalid-shape'],
  ]) {
    const errors = [];
    const api = load(fetcher, errors);
    await assert.rejects(api.publicList('/seasons?token=secret', '/seasons'));
    const suffix = expected === 'invalid-json' ? '200 parser=invalid-json body=[empty]' : expected === 'invalid-shape' ? '200 parser=invalid-shape body={}' : expected;
    assert.deepEqual(errors, [`[public-data] endpoint=/seasons status=${suffix}`]);
    assert.doesNotMatch(errors.join(' '), /secret|token/);
  }
});

test('a valid empty array is distinct from a failed upstream response', async () => {
  const errors = [];
  const api = load(async () => ({ ok: true, json: async () => [] }), errors);
  const list = await api.publicList('/seasons', '/seasons');
  assert.equal(list.length, 0);
  assert.deepEqual(errors, []);
});

test('optional missing resource logs 404 once, while other upstream failures throw', async () => {
  const errors = [];
  const api = load(async () => ({ ok: false, status: 404 }), errors);
  assert.equal(await api.publicOptionalData('/news/slug/missing', '/news/slug/:slug', () => true), null);
  assert.deepEqual(errors, ['[public-data] endpoint=/news/slug/:slug status=404']);
});

test('optional 204 response means an absent resource, not malformed JSON', async () => {
  const errors = [];
  const api = load(async () => ({ ok: true, status: 204, json: async () => { throw new Error('empty body'); } }), errors);
  assert.equal(await api.publicOptionalData('/clubs/missing', '/clubs/:id', () => true), null);
  assert.deepEqual(errors, []);
});

test('explicitly optional empty 200 club response is absent, while malformed content still throws', async () => {
  const errors = [];
  const api = load(async () => ({ ok: true, status: 200, text: async () => '' }), errors);
  assert.equal(await api.publicOptionalData('/clubs/missing', '/clubs/:id', () => true, { allowEmptyBody: true }), null);
  assert.deepEqual(errors, []);
  const bad = load(async () => ({ ok: true, status: 200, text: async () => 'not json' }), errors);
  await assert.rejects(bad.publicOptionalData('/clubs/missing', '/clubs/:id', () => true, { allowEmptyBody: true }));
  assert.deepEqual(errors, ['[public-data] endpoint=/clubs/:id status=200 parser=invalid-json body=[unparseable body redacted]']);
});


test('shared cache coalesces concurrent public requests and serves stale on 429 or network failure', async () => {
  let clock = 0, calls = 0, mode = 'ok';
  const errors = [];
  const api = load(async () => {
    calls++;
    if (mode === '429') return { ok: false, status: 429 };
    if (mode === 'network') throw new Error('offline');
    return { ok: true, status: 200, json: async () => [{ id: 'good' }] };
  }, errors, () => clock);
  const many = await Promise.all(Array.from({ length: 100 }, () => api.publicList('/museum', '/museum')));
  assert.equal(calls, 1);
  assert.equal(many[99][0].id, 'good');
  clock = 30_001;
  mode = '429';
  assert.equal((await api.publicList('/museum', '/museum'))[0].id, 'good');
  assert.equal(calls, 2);
  mode = 'network';
  assert.equal((await api.publicList('/museum', '/museum'))[0].id, 'good');
  assert.equal(calls, 3, 'failure was not cached');
  mode = 'ok';
  assert.equal((await api.publicList('/museum', '/museum'))[0].id, 'good');
  assert.equal(calls, 4);
  await api.publicList('/museum', '/museum');
  assert.equal(calls, 4, 'successful refresh is cached');
  assert.deepEqual(errors, ['[public-data] endpoint=/museum status=429', '[public-data] endpoint=/museum status=network-error']);
});

test('429 with no last good result is logged and thrown, never cached', async () => {
  let calls = 0;
  const errors = [];
  const api = load(async () => { calls++; return { ok: false, status: 429 }; }, errors);
  await assert.rejects(api.publicList('/seasons', '/seasons'));
  await assert.rejects(api.publicList('/seasons', '/seasons'));
  assert.equal(calls, 2);
  assert.deepEqual(errors, ['[public-data] endpoint=/seasons status=429', '[public-data] endpoint=/seasons status=429']);
});

test('live scores and unknown endpoints are never cached or served stale', async () => {
  let score = 0, calls = 0, fail = false;
  const errors = [];
  const api = load(async () => {
    calls++;
    if (fail) return { ok: false, status: 429 };
    return { ok: true, status: 200, json: async () => ({ id: 'm1', score }) };
  }, errors);
  const valid = value => !!value && typeof value === 'object' && 'score' in value;
  assert.equal((await api.publicData('/matches/m1', '/matches/:id', valid)).score, 0);
  score = 1;
  assert.equal((await api.publicData('/matches/m1', '/matches/:id', valid)).score, 1);
  fail = true;
  await assert.rejects(api.publicData('/matches/m1', '/matches/:id', valid));
  assert.equal(calls, 3);
  assert.deepEqual(errors, ['[public-data] endpoint=/matches/:id status=429']);
});

test('unclassified endpoint is not cached', async () => {
  let calls = 0;
  const api = load(async () => ({ ok: true, status: 200, json: async () => ({ value: ++calls }) }), []);
  const valid = value => !!value && typeof value === 'object' && 'value' in value;
  assert.equal((await api.publicData('/new-endpoint', '/new-endpoint', valid)).value, 1);
  assert.equal((await api.publicData('/new-endpoint', '/new-endpoint', valid)).value, 2);
});
