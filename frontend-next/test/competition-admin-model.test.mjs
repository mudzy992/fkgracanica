import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidFixture, isValidRoundNumber, isValidSeasonYears, normalizeParticipantIds, toMatchIso } from '../lib/competition-admin-model.ts';

test('season years require integer ordered values in supported range', () => {
  assert.equal(isValidSeasonYears('2026', '2027'), true);
  assert.equal(isValidSeasonYears('2028', '2027'), false);
  assert.equal(isValidSeasonYears('20.5', '2027'), false);
  assert.equal(isValidSeasonYears('1799', '1800'), false);
});

test('round numbers are positive integers', () => {
  assert.equal(isValidRoundNumber('1'), true);
  assert.equal(isValidRoundNumber('0'), false);
  assert.equal(isValidRoundNumber('2.5'), false);
});

test('fixture validation requires distinct teams, datetime and nonnegative integer scores', () => {
  const base = { homeClubId: 'home', awayClubId: 'away', venue: '', scheduledAt: '2026-12-01T18:00', homeScore: '0', awayScore: '0', status: 'SCHEDULED' };
  assert.equal(isValidFixture(base), true);
  assert.equal(isValidFixture({ ...base, awayClubId: 'home' }), false);
  assert.equal(isValidFixture({ ...base, scheduledAt: 'bad' }), false);
  assert.equal(isValidFixture({ ...base, homeScore: '-1' }), false);
});

test('participant ids deduplicate and local fixture dates convert to ISO', () => {
  assert.deepEqual(normalizeParticipantIds(['a', 'a', '', 'b']), ['a', 'b']);
  assert.equal(toMatchIso('not-a-date'), null);
  assert.ok(toMatchIso('2026-12-01T18:00')?.startsWith('2026-12-01T'));
});
