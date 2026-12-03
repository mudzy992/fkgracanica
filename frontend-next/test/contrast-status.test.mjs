import test from 'node:test';
import assert from 'node:assert/strict';
import { navigationFailure } from '../e2e/helpers/contrast-status.ts';

test('route navigation failures are classified without calling a 404 a scan', () => {
  assert.equal(navigationFailure(200, '/admin/a', '/admin/a'), null);
  assert.equal(navigationFailure(404, '/admin/a', '/admin/a'), 'http-404');
  assert.equal(navigationFailure(200, '/admin/a', '/prijava'), 'redirect');
  assert.equal(navigationFailure(403, '/admin/a', '/admin/a'), 'http-error');
  assert.equal(navigationFailure(undefined, '/admin/a', '/admin/a'), 'http-error');
});
