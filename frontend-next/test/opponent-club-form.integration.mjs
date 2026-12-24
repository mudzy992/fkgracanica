import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function freePort() { const server = net.createServer(); await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve)); const { port } = server.address(); await new Promise((resolve) => server.close(resolve)); return port; }
const apiPort = await freePort(), port = await freePort();
const api = http.createServer((req, res) => {
  res.setHeader('content-type', 'application/json');
  if (req.url === '/api/v1/clubs/public/opponent') return res.end(JSON.stringify({
    club: { id: 'opponent', slug: 'opponent', name: 'NK Protivnik', isOwnClub: false },
    seasonStats: { season: { id: 's1', name: '2026' }, standing: { clubName: 'NK Protivnik', points: 3, goalsFor: 2, goalsAgainst: 1, played: 1, won: 1, drawn: 0, lost: 0, form: 'W', formMatches: [{ result: 'W', matchId: 'match-1', scheduledAt: '2026-11-01T12:00:00Z', isHome: true, goalsFor: 2, goalsAgainst: 1, opponentName: 'FK Gračanica', opponentSlug: 'fk-gracanica' }] }, totals: { appearances: 0, goals: 0, assists: 0, yellowCards: 0, redCards: 0, minutes: 0 }, players: [] },
    squad: { formation: { def: 4, mid: 4, fwd: 2 }, slots: [] }, players: [], participations: [], stadium: null,
  }));
  if (req.url?.startsWith('/api/v1/settings/') || req.url?.startsWith('/api/v1/cms/menus')) return res.end('{}');
  if (req.url === '/api/v1/clubs/own') return res.end(JSON.stringify({ id: 'own', name: 'FK Gračanica', slug: 'fk-gracanica' }));
  res.statusCode = 404; res.end('{}');
});
await new Promise((resolve) => api.listen(apiPort, '127.0.0.1', resolve));
const server = spawn(process.execPath, ['server.js'], { cwd: path.join(root, '.next/standalone/frontend-next'), env: { ...process.env, PORT: String(port), HOSTNAME: '127.0.0.1', INTERNAL_API_URL: `http://127.0.0.1:${apiPort}/api/v1` }, stdio: ['ignore', 'pipe', 'pipe'] });
let logs = '';
server.stdout.on('data', (chunk) => { logs += chunk; }); server.stderr.on('data', (chunk) => { logs += chunk; });
try {
  for (let i = 0; i < 120; i++) { try { const response = await fetch(`http://127.0.0.1:${port}/api/health`); if (response.ok) break; } catch { /* wait for server */ } await new Promise((resolve) => setTimeout(resolve, 250)); }
  const response = await fetch(`http://127.0.0.1:${port}/klub/opponent`);
  const html = await response.text();
  assert.equal(response.status, 200, `opponent club with form must render HTTP 200; server logs: ${logs}`);
  assert.match(html, /NK Protivnik/);
  assert.match(html, /FK Gračanica/);
  assert.match(html, /Detalji utakmice/);
  assert.match(html, /utakmice\/match-1/);
  assert.doesNotMatch(html, /NEXT_HTTP_ERROR_FALLBACK;500/);
  console.log('PASS: opponent club with populated form renders HTTP 200');
} finally { server.kill(); api.close(); }
