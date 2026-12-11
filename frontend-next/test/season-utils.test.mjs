import test from 'node:test';
import assert from 'node:assert/strict';
import { pickDefaultCalendarId, leagueEdition, sortedEditions } from '../lib/season-utils.ts';

test('home table selects latest active calendar and its league edition, sorted league first', () => {
  const calendars = [{ id: 'new-inactive', yearStart: 2027 }, { id: 'active-old', yearStart: 2024, isActive: true }, { id: 'active-new', yearStart: 2025, isActive: true, competitions: [{ id: 'cup', competitionId: 'c', competition: { name: 'Kup' } }, { id: 'league', competitionId: 'l', competition: { name: 'Liga', isLeague: true } }] }];
  assert.equal(pickDefaultCalendarId(calendars), 'active-new');
  assert.equal(leagueEdition(calendars[2]).id, 'league');
  assert.deepEqual(sortedEditions(calendars[2]).map(item => item.id), ['league', 'cup']);
  assert.equal(pickDefaultCalendarId([]), undefined);
});
