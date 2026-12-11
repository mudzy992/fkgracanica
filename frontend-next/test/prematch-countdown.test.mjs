import test from 'node:test';
import assert from 'node:assert/strict';
import { prematchCountdown } from '../lib/prematch-countdown.ts';
test('prematch countdown retains total hours and handles kickoff', () => {
  assert.deepEqual(prematchCountdown(90061000), { started: false, text: '25:01:01' });
  assert.deepEqual(prematchCountdown(-1), { started: true, text: '00:00:00' });
  assert.equal(prematchCountdown(NaN), null);
});
