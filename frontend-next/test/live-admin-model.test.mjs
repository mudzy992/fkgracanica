import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLiveActions, eventLabel, LIVE_EVENT_TYPES } from '../lib/live-admin-model.ts';

test('live clock actions follow match phase and tied extra-time transitions', () => {
  assert.deepEqual(buildLiveActions({ status: 'SCHEDULED', homeScore: 0, awayScore: 0 }).map(a => a.path), ['start']);
  assert.ok(buildLiveActions({ status: 'LIVE', matchPeriod: 'FIRST_HALF', homeScore: 0, awayScore: 0 }).some(a => a.path === 'halftime'));
  assert.equal(buildLiveActions({ status: 'LIVE', matchPeriod: 'SECOND_HALF', homeScore: 1, awayScore: 0 }).find(a => a.path === 'end')?.confirm, true);
  assert.equal(buildLiveActions({ status: 'LIVE', matchPeriod: 'SECOND_HALF', homeScore: 1, awayScore: 1 })[0]?.path, 'regular-time/end');
  assert.equal(buildLiveActions({ status: 'HALFTIME', liveBreak: 'POST_REGULATION', homeScore: 2, awayScore: 2 })[0]?.path, 'extra-time/start');
  assert.equal(buildLiveActions({ status: 'HALFTIME', liveBreak: 'POST_REGULATION', homeScore: 2, awayScore: 1 }).length, 0);
  assert.equal(buildLiveActions({ status: 'LIVE', matchPeriod: 'PENALTIES', homeScore: 1, awayScore: 1 })[0]?.path, 'penalties/end');
});

test('live event catalogue has localized labels for common events', () => {
  assert.ok(LIVE_EVENT_TYPES.includes('GOAL'));
  assert.equal(eventLabel('YELLOW_CARD'), 'Žuti karton');
  assert.equal(eventLabel('UNKNOWN_EVENT'), 'UNKNOWN_EVENT');
});
