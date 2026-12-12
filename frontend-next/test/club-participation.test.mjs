import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarKey, uniqueCalendarSeasons, participationsInCalendar, pickDefaultParticipation } from '../lib/club-participation.ts';

test('team season selection prioritizes active league, groups calendars, and filters competition', () => {
  const rows = [
    { seasonId: 'cup', calendarSeasonId: '2025', seasonName: '2025/26', yearStart: 2025, yearEnd: 2026, isActive: true, isLeague: false, competitionName: 'Kup', competitionId: 'cup' },
    { seasonId: 'league', calendarSeasonId: '2025', seasonName: '2025/26', yearStart: 2025, yearEnd: 2026, isActive: true, isLeague: true, competitionName: 'Liga', competitionId: 'league' },
    { seasonId: 'old', seasonName: '2024/25', yearStart: 2024, yearEnd: 2025, isActive: false, isLeague: true, competitionName: 'Liga', competitionId: 'league' },
  ];
  assert.equal(pickDefaultParticipation(rows)?.seasonId, 'league');
  assert.equal(calendarKey(rows[2]), '2024/2025');
  assert.deepEqual(uniqueCalendarSeasons(rows).map((year) => year.key), ['2025', '2024/2025']);
  assert.deepEqual(participationsInCalendar(rows, '2025').map((p) => p.seasonId), ['cup', 'league']);
  assert.equal(pickDefaultParticipation([rows[2]])?.seasonId, 'old');
});
