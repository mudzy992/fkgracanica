import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultClubRound, matchIsInRound, roundLabel } from '../lib/club-round.ts';
test('club competition selects latest played round and respects round IDs', () => {
  const rounds = [{ id: 'r3', number: 3 }, { id: 'r1', number: 1, name: 'Uvod' }, { id: 'r2', number: 2 }];
  const matches = [{ roundId: 'r1', status: 'FINISHED' }, { roundRel: { number: 2 }, status: 'LIVE' }, { roundId: 'r3', status: 'SCHEDULED' }];
  assert.equal(defaultClubRound(rounds, matches), 2);
  assert.equal(defaultClubRound(rounds, []), 3);
  assert.equal(roundLabel(rounds[1]), 'Uvod');
  assert.equal(roundLabel(rounds[0]), '3. kolo');
  assert.equal(matchIsInRound({ roundId: 'other', roundRel: { number: 2 }, status: 'LIVE' }, rounds[2]), false);
  assert.equal(matchIsInRound(matches[1], rounds[2]), true);
});
