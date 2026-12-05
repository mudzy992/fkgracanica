import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(fetch, errors) {
  const source = readFileSync(new URL('../lib/public-data.ts', import.meta.url), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  vm.runInNewContext(js, { exports, require: () => ({ getApiUrl: () => 'http://example.invalid/api/v1' }), fetch, console: { error: (message) => errors.push(message) } });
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
    assert.deepEqual(errors, [`[public-data] endpoint=/seasons status=${expected}`]);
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
  assert.deepEqual(errors, ['[public-data] endpoint=/clubs/:id status=invalid-json']);
});
