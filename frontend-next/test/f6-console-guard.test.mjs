import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { attachConsoleErrorGuard } from '../e2e/helpers/e2e-env.ts';

function resource(page, status, path) {
  page.emit('console', { type: () => 'error', text: () => `Failed to load resource: the server responded with a status of ${status} (Bad Request)`, location: () => ({ url: `http://127.0.0.1:4175${path}` }) });
}

test('console guard matches only exact expected resource statuses and paths', () => {
  const page = new EventEmitter();
  const guard = attachConsoleErrorGuard(page);
  resource(page, 400, '/api/backend/ticketing/validate');
  resource(page, 404, '/api/backend/ticketing/validate');
  const expected = [{ path: '/api/backend/ticketing/validate', status: 400 }, { path: '/api/backend/ticketing/validate', status: 404 }];
  assert.doesNotThrow(() => guard.assertClean(expected));
  resource(page, 404, '/unexpected');
  assert.throws(() => guard.assertClean(expected), /Unexpected browser console errors/);
  assert.throws(() => guard.assertClean([{ path: '/api/backend/ticketing/validate', status: 403 }]), /Missing expected browser resource error/);
  page.emit('pageerror', new Error('Unexpected page exception'));
  assert.throws(() => guard.assertClean(expected), /Uncaught page errors/);
});
