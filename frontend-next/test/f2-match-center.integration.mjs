import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const MOCK_MATCH = {
  id: 'm-live-1',
  status: 'LIVE',
  homeScore: 2,
  awayScore: 1,
  minute: 67,
  scheduledAt: '2026-11-29T14:00:00.000Z',
  venue: 'Gradski stadion Gračanica',
  homeClubId: 'club-h',
  awayClubId: 'club-a',
  reportStatus: 'PENDING_APPROVAL',
  youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  edition: { competition: { name: 'Prva liga FBiH' }, season: { name: '2026/27' } },
  roundRel: { id: 'r1', number: 12, name: '12. kolo' },
  homeClub: { id: 'club-h', slug: 'fk-gracanica', name: 'FK Gračanica', crestPath: null },
  awayClub: { id: 'club-a', slug: 'fk-bratstvo', name: 'FK Bratstvo', crestPath: null },
  highlights: [
    { id: 'hl-1', title: 'Gol za 1:0', youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ', startSeconds: 45 },
    { id: 'hl-bad', title: 'XSS Clip', youtubeUrl: 'javascript:alert(1)' },
  ],
  lineup: [
    { id: 'l1', clubId: 'club-h', playerId: 'p1', isStarter: true, player: { id: 'p1', firstName: 'Amar', lastName: 'Kovač', number: 10, clubId: 'club-h' } },
    { id: 'l2', clubId: 'club-h', playerId: 'p2', isStarter: false, player: { id: 'p2', firstName: 'Dino', lastName: 'Mehić', number: 17, clubId: 'club-h' } },
    { id: 'l3', clubId: 'club-a', playerId: 'p3', isStarter: true, player: { id: 'p3', firstName: 'Kenan', lastName: 'Sarić', number: 9, clubId: 'club-a' } },
  ],
  events: [
    { id: 'ev-1', type: 'GOAL', minute: 23, teamSide: 'home', playerId: 'p1', player: { id: 'p1', firstName: 'Amar', lastName: 'Kovač' } },
  ],
  liveComments: [
    { id: 'cm-1', minute: 65, message: 'Veliki pritisak domaćih pred sjevernom tribinom!', createdAt: '2026-11-29T15:05:00.000Z' },
  ],
};

const MOCK_STATS = {
  team: {
    home: { clubId: 'club-h', goals: 2, shots: 11, shotsOn: 6, corners: 5, fouls: 9, offsides: 1, yellowCards: 1, redCards: 0, saves: 3, penaltiesScored: 0, penaltiesMissed: 0, possession: 58 },
    away: { clubId: 'club-a', goals: 1, shots: 7, shotsOn: 3, corners: 2, fouls: 12, offsides: 2, yellowCards: 2, redCards: 0, saves: 4, penaltiesScored: 0, penaltiesMissed: 0, possession: 42 },
  },
  players: {
    home: [{ playerId: 'p1', firstName: 'Amar', lastName: 'Kovač', isStarter: true, goals: 1, ownGoals: 0, assists: 1, yellowCards: 0, redCards: 0, shots: 3, shotsOn: 2 }],
    away: [{ playerId: 'p3', firstName: 'Kenan', lastName: 'Sarić', isStarter: true, goals: 1, ownGoals: 0, assists: 0, yellowCards: 1, redCards: 0, shots: 2, shotsOn: 1 }],
  },
};

const MOCK_NEWS = [
  { id: 'n1', slug: 'pobjeda-u-derbiju', title: 'Pobjeda u derbiju na Gradskom stadionu', relatedMatches: [{ matchId: 'm-live-1' }] },
  { id: 'n2', slug: 'nepovezana-vijest', title: 'Nepovezana vijest', relatedMatches: [{ matchId: 'other-match' }] },
];

function startMockBackend() {
  const server = http.createServer((req, res) => {
    const url = req.url ?? '/';
    res.setHeader('Content-Type', 'application/json');
    if (url === '/api/v1/matches/m-live-1') {
      res.end(JSON.stringify(MOCK_MATCH));
      return;
    }
    if (url === '/api/v1/statistics/matches/m-live-1/overview') {
      res.end(JSON.stringify(MOCK_STATS));
      return;
    }
    if (url === '/api/v1/news/published') {
      res.end(JSON.stringify(MOCK_NEWS));
      return;
    }
    if (url.startsWith('/api/v1/settings/public') || url.startsWith('/api/v1/cms/menus')) {
      res.end(JSON.stringify({}));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ message: 'Not found' }));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function waitForHealth(port) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (res.ok) return;
    } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Next standalone server failed to start');
}

const { server: backend, port: backendPort } = await startMockBackend();
const nextPort = 3421;
const serverJs = join(ROOT, '.next/standalone/frontend-next/server.js');
const child = spawn(process.execPath, [serverJs], {
  cwd: join(ROOT, '.next/standalone/frontend-next'),
  env: {
    ...process.env,
    PORT: String(nextPort),
    HOSTNAME: '127.0.0.1',
    NODE_ENV: 'production',
    INTERNAL_API_URL: `http://127.0.0.1:${backendPort}/api/v1`,
    NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${nextPort}`,
  },
  stdio: 'pipe',
});

try {
  await waitForHealth(nextPort);

  const res = await fetch(`http://127.0.0.1:${nextPort}/utakmice/m-live-1`);
  assert.equal(res.status, 200);
  const html = await res.text();

  // Score hero + club links + status + live CTA
  assert.match(html, /FK Gračanica/);
  assert.match(html, /FK Bratstvo/);
  assert.match(html, /\/klub\/fk-gracanica/);
  assert.match(html, /\/live\/m-live-1/);
  assert.match(html, /Gradski stadion Gračanica/);

  // Highlights safe embed + malicious clip dropped
  assert.match(html, /https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?start=45/);
  assert.doesNotMatch(html, /javascript:alert/);
  assert.doesNotMatch(html, /XSS Clip/);

  // Lineups + player links
  assert.match(html, /Startna postava/);
  assert.match(html, /Rezerve/);
  assert.match(html, /\/igrac\/p1/);
  assert.match(html, /Dino Mehić/);

  // Statistics (team + player)
  assert.match(html, /Statistika utakmice/);
  assert.match(html, /58%/);
  assert.match(html, /42%/);

  // Events + Live commentary + Related news (and unrelated news excluded)
  assert.match(html, /Događaji/);
  assert.match(html, /Komentari uživo/);
  assert.match(html, /Veliki pritisak domaćih/);
  assert.match(html, /Povezane vijesti/);
  assert.match(html, /\/vijesti\/pobjeda-u-derbiju/);
  assert.doesNotMatch(html, /nepovezana-vijest/);

  // Not found match returns real HTTP 404 (not soft-404 200)
  const missing = await fetch(`http://127.0.0.1:${nextPort}/utakmice/does-not-exist`);
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /404|nije pronađen|not found/i);

  console.log('F2-1 Match Center HTTP integration passed.');
} finally {
  child.kill('SIGTERM');
  backend.close();
}
