import test from 'node:test';
import assert from 'node:assert/strict';
import { isHydrationDiagnostic } from '../e2e/helpers/hydration-diagnostics.ts';

test('hydration console diagnostics include development and production React failures', () => {
  for (const message of [
    'Hydration failed because the server rendered HTML did not match the client',
    'Minified React error #418; visit https://react.dev/errors/418',
    'Minified React error #423; visit https://react.dev/errors/423',
  ]) assert.equal(isHydrationDiagnostic(message), true, message);
  assert.equal(isHydrationDiagnostic('Minified React error #42'), false);
  assert.equal(isHydrationDiagnostic('Unrelated error'), false);
});
