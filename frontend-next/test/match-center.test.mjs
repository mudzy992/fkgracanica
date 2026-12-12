import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterRelatedNewsForMatch,
  hasTeamMatchStats,
  highlightEmbedUrl,
  matchCenterShareMeta,
  splitMatchLineup,
} from '../lib/match-center.ts';

test('splitMatchLineup groups home and away starters and substitutes accurately', () => {
  const match = {
    id: 'm1',
    homeClubId: 'club-h',
    awayClubId: 'club-a',
    lineup: [
      { id: 'l1', clubId: 'club-h', playerId: 'p1', isStarter: true, player: { id: 'p1', firstName: 'Amar', lastName: 'K', number: 1 } },
      { id: 'l2', clubId: 'club-h', playerId: 'p2', isStarter: false, player: { id: 'p2', firstName: 'Dino', lastName: 'M', number: 14 } },
      { id: 'l3', clubId: 'club-a', playerId: 'p3', isStarter: true, player: { id: 'p3', firstName: 'Kenan', lastName: 'S', number: 9 } },
    ],
  };

  const split = splitMatchLineup(match);
  assert.equal(split.total, 3);
  assert.equal(split.home.starters.length, 1);
  assert.equal(split.home.subs.length, 1);
  assert.equal(split.away.starters.length, 1);
  assert.equal(split.away.subs.length, 0);
});

test('hasTeamMatchStats detects non-zero metrics and possession', () => {
  const zero = {
    clubId: 'c1', goals: 0, shots: 0, shotsOn: 0, corners: 0, fouls: 0,
    offsides: 0, yellowCards: 0, redCards: 0, saves: 0,
    penaltiesScored: 0, penaltiesMissed: 0, possession: null,
  };
  assert.equal(hasTeamMatchStats(zero, { ...zero, clubId: 'c2' }), false);
  assert.equal(hasTeamMatchStats({ ...zero, shots: 4 }, { ...zero, clubId: 'c2' }), true);
  assert.equal(hasTeamMatchStats({ ...zero, possession: 55 }, { ...zero, clubId: 'c2', possession: 45 }), true);
});

test('filterRelatedNewsForMatch keeps only articles linked to matchId', () => {
  const items = [
    { id: 'n1', slug: 'pobjeda', title: 'Pobjeda', relatedMatches: [{ matchId: 'm1' }] },
    { id: 'n2', slug: 'druga', title: 'Druga', relatedMatches: [{ match: { id: 'm2' } }] },
    { id: 'n3', slug: 'derbi', title: 'Derbi', relatedMatches: [{ match: { id: 'm1' } }] },
    { id: 'n4', slug: 'opce', title: 'Opće' },
  ];
  assert.deepEqual(
    filterRelatedNewsForMatch(items, 'm1').map((n) => n.slug),
    ['pobjeda', 'derbi'],
  );
});

test('highlightEmbedUrl enforces HTTPS YouTube/Vimeo allowlist and appends safe startSeconds', () => {
  assert.equal(
    highlightEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 75),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=75',
  );
  assert.equal(
    highlightEmbedUrl('https://vimeo.com/123456789', 30),
    'https://player.vimeo.com/video/123456789',
  );
  assert.equal(highlightEmbedUrl('javascript:alert(1)', 10), null);
  assert.equal(highlightEmbedUrl('https://evil.example/embed/abc', 10), null);
});

test('matchCenterShareMeta builds localized title and description', () => {
  const meta = matchCenterShareMeta(
    {
      id: 'm1',
      homeClub: { name: 'FK Gračanica' },
      awayClub: { name: 'FK Bratstvo' },
      homeScore: 2,
      awayScore: 1,
      status: 'LIVE',
      scheduledAt: '2026-11-29T14:00:00Z',
      venue: 'Gradski stadion',
    },
    'bs',
  );
  assert.equal(meta.title, 'FK Gračanica 2:1 FK Bratstvo');
  assert.match(meta.description, /Uživo/);
  assert.match(meta.description, /Gradski stadion/);
  assert.match(meta.description, /15:00/); // Sarajevo, independent of the server timezone.
});
