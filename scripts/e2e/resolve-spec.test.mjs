import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { resolveSpecs } from './resolve-spec.mjs';
import { specFromCommit } from './spec-from-commit.mjs';

const dir = fileURLToPath(new URL('../../frontend-next/e2e/', import.meta.url));

test('blank selects the full suite; existing basenames select only those specs', () => {
  assert.deepEqual(resolveSpecs('', dir), []);
  const selected = resolveSpecs('language.spec.ts, public-flows.spec.ts', dir);
  assert.deepEqual(selected, ['e2e/language[.]spec[.]ts$', 'e2e/public-flows[.]spec[.]ts$']);
  assert.ok(new RegExp(selected[0]).test('/work/frontend-next/e2e/language.spec.ts'));
  assert.ok(!new RegExp(selected[0]).test('/work/frontend-next/e2e/other-language.spec.ts'));
});

test('rejects injection, options, paths, globs, duplicates, and unknown files', () => {
  for (const input of ['../../language.spec.ts', '--grep foo', 'language.spec.ts;id', '*.spec.ts',
    'no-such.spec.ts', 'language.spec.ts,language.spec.ts', 'language.spec.ts,', 'e2e/language.spec.ts']) {
    assert.throws(() => resolveSpecs(input, dir), input);
  }
});

test('push trailer only accepts an explicit validated spec list', () => {
  assert.equal(specFromCommit('fix: text\n\nE2E-SPEC: language.spec.ts, public-flows.spec.ts', dir), 'language.spec.ts,public-flows.spec.ts');
  assert.equal(specFromCommit('fix: full suite', dir), '');
  assert.throws(() => specFromCommit('E2E-SPEC: language.spec.ts;touch /tmp/x', dir));
  assert.throws(() => specFromCommit('E2E-SPEC: language.spec.ts\nE2E-SPEC: language.spec.ts', dir));
});
