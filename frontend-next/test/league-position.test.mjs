import test from 'node:test';
import assert from 'node:assert/strict';
import { leaguePositionChanges } from '../lib/league-position.ts';
test('league movement compares previous and current rankings by club', () => {
  assert.deepEqual([...leaguePositionChanges([{clubId:'b'}, {clubId:'a'}, {clubId:'new'}], [{clubId:'a'}, {clubId:'b'}])], [['b',1],['a',-1]]);
});
