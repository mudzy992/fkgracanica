import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickHeroMatches } from '../lib/hero-match.ts';

test('Vite hero picks nearest future match and latest finished result', () => {
  const now = Date.parse('2026-11-29T12:00:00Z');
  const matches = [
    { id: 'late', status: 'SCHEDULED', scheduledAt: '2026-12-03T12:00:00Z' },
    { id: 'soon', status: 'SCHEDULED', scheduledAt: '2026-11-30T12:00:00Z' },
    { id: 'past-scheduled', status: 'SCHEDULED', scheduledAt: '2026-11-28T12:00:00Z' },
    { id: 'old', status: 'FINISHED', scheduledAt: '2026-11-20T12:00:00Z' },
    { id: 'last', status: 'FINISHED', scheduledAt: '2026-11-28T12:00:00Z' },
    { id: 'live', status: 'LIVE', scheduledAt: '2026-11-29T12:00:00Z' },
  ];
  const chosen = pickHeroMatches(matches, now);
  assert.equal(chosen.next.id, 'soon'); assert.equal(chosen.last.id, 'last');
  assert.equal(matches[0].id, 'late', 'selection does not mutate input');
  assert.deepEqual(pickHeroMatches([], now), { next: undefined, last: undefined });
});
