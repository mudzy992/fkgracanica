import assert from 'node:assert/strict';
import { test } from 'node:test';
import { showcaseGateState } from '../lib/showcase-gate.ts';
test('Vite gate waits for flags unless explicit preview, and defaults off', () => {
  assert.equal(showcaseGateState(true, undefined, null), 'loading');
  assert.equal(showcaseGateState(true, undefined, '1'), 'showcase');
  assert.equal(showcaseGateState(false, undefined, null), 'content');
  assert.equal(showcaseGateState(false, 'false', null), 'content');
  assert.equal(showcaseGateState(false, 'true', null), 'showcase');
  assert.equal(showcaseGateState(false, 'TRUE', '0'), 'content');
});
