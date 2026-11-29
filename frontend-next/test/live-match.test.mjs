import test from 'node:test';
import assert from 'node:assert/strict';
import { canShowMatchTicketCta, formatKickoffCountdown, liveEventLabel, liveEventPeople, liveStatusLabel, liveStreamEmbedUrl, resolvePrematchLineup } from '../lib/live-match.ts';
import { computeLiveClock, formatLiveClock } from '../lib/live-clock.ts';
import { buildLiveStats } from '../lib/live-stats.ts';

test('labels live match states and football events', () => {
  assert.equal(liveStatusLabel('LIVE'), 'Uživo');
  assert.equal(liveStatusLabel('HALFTIME'), 'Poluvrijeme');
  assert.equal(liveStatusLabel('SCHEDULED'), 'Uskoro');
  assert.equal(liveEventLabel('SECOND_YELLOW'), 'Drugi žuti karton');
  assert.equal(liveEventLabel('CUSTOM_EVENT'), 'CUSTOM EVENT');
  assert.equal(liveStatusLabel('SCHEDULED', 'en'), 'Upcoming');
  assert.equal(liveEventLabel('SECOND_YELLOW', 'en'), 'Second yellow card');
});

test('formats event player names without duplicating the same person', () => {
  assert.equal(liveEventPeople({ id: '1', type: 'GOAL', minute: 9, player: { firstName: 'Amir', lastName: 'Hodžić' } }), 'Amir Hodžić');
  assert.equal(liveEventPeople({ id: '2', type: 'SUBSTITUTION', minute: 70, player: { firstName: 'Amir', lastName: 'Hodžić' }, relatedPlayer: { firstName: 'Ena', lastName: 'Karić' } }), 'Amir Hodžić · Ena Karić');
});

test('shows ticket CTA only for scheduled home matches with an enabled sales mode', () => {
  const base = { status: 'SCHEDULED', ownHomeClub: true, moduleSetting: 'true', modulesTicketing: true, boxOffice: false, online: true };
  assert.equal(canShowMatchTicketCta(base), true);
  assert.equal(canShowMatchTicketCta({ ...base, status: 'LIVE' }), false);
  assert.equal(canShowMatchTicketCta({ ...base, ownHomeClub: false }), false);
  assert.equal(canShowMatchTicketCta({ ...base, moduleSetting: 'false' }), false);
  assert.equal(canShowMatchTicketCta({ ...base, modulesTicketing: false }), false);
  assert.equal(canShowMatchTicketCta({ ...base, online: false }), false);
});

test('formats kickoff countdowns, including long delays and expired times', () => {
  assert.equal(formatKickoffCountdown(90_000), '00:01:30');
  assert.equal(formatKickoffCountdown(90_061_000), '1 d · 01:01:01');
  assert.equal(formatKickoffCountdown(0), 'Utakmica uskoro počinje');
  assert.equal(formatKickoffCountdown(0, 'en'), 'The match is about to start');
  assert.equal(formatKickoffCountdown(Number.NaN), '--:--:--');
});

test('uses saved starters, falls back to configured squad slots, and respects an intentionally empty lineup', () => {
  const official = { id: 'saved', clubId: 'home', playerId: 'saved-player', isStarter: true, player: { firstName: 'Saved' } };
  const squad = [
    { id: 'bench', playerId: 'bench-player', slotIndex: 0, isBench: true, player: { firstName: 'Bench' } },
    { id: 'starter-b', playerId: 'b', slotIndex: 2, isBench: false, player: { firstName: 'B' } },
    { id: 'starter-a', playerId: 'a', slotIndex: 1, isBench: false, player: { firstName: 'A' } },
    { id: 'empty', playerId: null, slotIndex: 3, isBench: false, player: null },
  ];
  assert.deepEqual(resolvePrematchLineup({ lineup: [official], homeClubId: 'home' }, squad), [official]);
  assert.deepEqual(resolvePrematchLineup({ homeClubId: 'home', awayClubId: 'away' }, squad).map(({ playerId }) => playerId), ['a', 'b']);
  assert.deepEqual(resolvePrematchLineup({ lineupConfigured: true, homeClubId: 'home' }, squad), []);
});

test('computes period clocks, stoppage time, and penalty state', () => {
  const start = new Date('2026-11-27T12:00:00Z').getTime();
  const firstHalf = computeLiveClock({ status: 'LIVE', matchPeriod: 'FIRST_HALF', clockStartedAt: new Date(start).toISOString(), stoppageFirstHalf: 4 }, start + 46 * 60_000 + 7_000);
  assert.deepEqual(firstHalf, { minute: 46, second: 7, stoppage: 4, showStoppage: true, periodLabel: '1. poluvrijeme', needsStoppageInput: false });
  assert.equal(formatLiveClock(firstHalf), '46:07 (+4)');
  assert.equal(computeLiveClock({ status: 'LIVE', matchPeriod: 'FIRST_HALF', clockStartedAt: new Date(start).toISOString() }, start + 60_000, 'en')?.periodLabel, '1st half');
  assert.equal(computeLiveClock({ status: 'LIVE', matchPeriod: 'PENALTIES', clockStartedAt: new Date(start).toISOString() }, start + 1000), null);
  assert.equal(computeLiveClock({ status: 'HALFTIME', matchPeriod: 'FIRST_HALF', clockStartedAt: new Date(start).toISOString() }, start + 1000), null);
});

test('builds live-stat popup feed from attributed match events', () => {
  const match = { homeClubId: 'h', awayClubId: 'a', homeClub: { name: 'Domaći' }, awayClub: { name: 'Gosti' }, events: [
    { id: 'g1', type: 'GOAL', minute: 13, teamSide: 'home', player: { firstName: 'Amir', lastName: 'Hodžić' } },
    { id: 'c1', type: 'CORNER', minute: 24, teamSide: 'away' },
    { id: 'y1', type: 'YELLOW_CARD', minute: 37, teamSide: 'away', player: { firstName: 'Ena', lastName: 'Karić' } },
    { id: 'unknown', type: 'FOUL', minute: 40 },
  ] };
  const feed = buildLiveStats(match);
  assert.deepEqual(feed.map((item) => item.id), ['goals', 'yellow', 'corners']);
  assert.deepEqual(feed[0], { kind: 'players', id: 'goals', label: 'Golovi', home: [{ name: 'Amir Hodžić', minute: 13, ownGoal: false }], away: [], homeClub: 'Domaći', awayClub: 'Gosti' });
  assert.equal(feed[2]?.kind, 'comparison');
  assert.equal(buildLiveStats(match, 'en')[0]?.label, 'Goals');
  if (feed[2]?.kind === 'comparison') assert.deepEqual([feed[2].home, feed[2].away], [0, 1]);
});

test('creates embeds only for valid HTTPS YouTube live/video URLs', () => {
  assert.equal(liveStreamEmbedUrl('https://youtu.be/abc123XYZ01'), 'https://www.youtube-nocookie.com/embed/abc123XYZ01?autoplay=1&playsinline=1');
  assert.equal(liveStreamEmbedUrl('https://www.youtube.com/watch?v=abc123XYZ01'), 'https://www.youtube-nocookie.com/embed/abc123XYZ01?autoplay=1&playsinline=1');
  assert.equal(liveStreamEmbedUrl('https://www.youtube.com/live/abc123XYZ01'), 'https://www.youtube-nocookie.com/embed/abc123XYZ01?autoplay=1&playsinline=1');
  assert.equal(liveStreamEmbedUrl('javascript:alert(1)'), null);
  assert.equal(liveStreamEmbedUrl('https://youtube.com.evil.example/live/abc123XYZ01'), null);
  assert.equal(liveStreamEmbedUrl('https://youtube.com/live/not-a-valid-id'), null);
});
