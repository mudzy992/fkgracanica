import test from 'node:test';
import assert from 'node:assert/strict';
import { applyLiveRealtimeUpdate, resolveRealtimeConfig } from '../lib/live-realtime.ts';

test('uses relative /realtime namespace and /socket.io path by default (reverse-proxy same domain)', () => {
  assert.deepEqual(resolveRealtimeConfig({ origin: 'https://preview.example.test/' }), {
    url: '/realtime',
    path: '/socket.io',
  });
  assert.deepEqual(resolveRealtimeConfig({}), {
    url: '/realtime',
    path: '/socket.io',
  });
});

test('accepts relative namespace and reverse-proxy socket path, normalizing same-origin URLs to relative paths', () => {
  assert.deepEqual(resolveRealtimeConfig({
    origin: 'https://web.example.test',
    realtimeUrl: '/realtime/',
    socketPath: '/backend/socket.io',
  }), { url: '/realtime', path: '/backend/socket.io' });

  assert.deepEqual(resolveRealtimeConfig({
    origin: 'https://web.example.test',
    realtimeUrl: 'https://web.example.test/realtime/',
    socketPath: '/socket.io',
  }), { url: '/realtime', path: '/socket.io' });
});

test('rejects cross-origin realtime URLs and Next BFF proxy paths (Q5 / MOBILE-CRITICAL)', () => {
  // Cross-origin URL must fall back to same-domain relative /realtime (no CORS changes)
  assert.deepEqual(resolveRealtimeConfig({
    origin: 'https://web.example.test',
    realtimeUrl: 'https://api.example.test/realtime',
    socketPath: '/socket.io',
  }), { url: '/realtime', path: '/socket.io' });

  // Next BFF paths (/api/backend, /api/auth) are strictly forbidden for Socket.IO
  assert.deepEqual(resolveRealtimeConfig({
    origin: 'https://web.example.test',
    realtimeUrl: '/api/backend/realtime',
    socketPath: '/api/backend/socket.io',
  }), { url: '/realtime', path: '/socket.io' });

  assert.deepEqual(resolveRealtimeConfig({
    origin: 'https://web.example.test',
    realtimeUrl: 'javascript:alert(1)',
    socketPath: '//evil.example/socket.io',
  }), { url: '/realtime', path: '/socket.io' });
});

test('applies score, clock, status, event, and live commentary updates while rejecting foreign and malformed payloads', () => {
  const initial = {
    id: 'match-1',
    status: 'LIVE',
    homeScore: 0,
    awayScore: 0,
    minute: 4,
    scheduledAt: '2026-11-27T12:00:00Z',
    events: [],
    liveComments: [],
  };
  const foreign = applyLiveRealtimeUpdate(initial, 'match:score', { id: 'match-2', homeScore: 9, awayScore: 9 });
  assert.equal(foreign, initial);
  const scored = applyLiveRealtimeUpdate(initial, 'match:score', { id: 'match-1', homeScore: 1, awayScore: 0, penaltyHomeScore: 0 });
  assert.deepEqual([scored.homeScore, scored.awayScore], [1, 0]);
  const clocked = applyLiveRealtimeUpdate(scored, 'match:clock', { displayMinute: 47 });
  assert.equal(clocked.minute, 47);
  const changed = applyLiveRealtimeUpdate(clocked, 'match:status', { id: 'match-1', status: 'HALFTIME', liveBreak: 'REGULAR_HT' });
  assert.deepEqual([changed.status, changed.liveBreak], ['HALFTIME', 'REGULAR_HT']);
  const event = { id: 'event-1', type: 'GOAL', minute: 47, teamSide: 'home' };
  const withEvent = applyLiveRealtimeUpdate(changed, 'match:event', event);
  assert.deepEqual(withEvent.events, [event]);
  assert.deepEqual(applyLiveRealtimeUpdate(withEvent, 'match:event', event).events, [event]);
  assert.equal(applyLiveRealtimeUpdate(withEvent, 'match:event', { id: 'invalid' }), withEvent);
  assert.equal(applyLiveRealtimeUpdate(withEvent, 'match:score', { homeScore: 'nope' }), withEvent);

  const comment = { id: 'c-1', matchId: 'match-1', minute: 48, message: 'Sjajan šut sa 20 metara!', createdAt: '2026-11-27T12:48:00Z' };
  const withComment = applyLiveRealtimeUpdate(withEvent, 'match:comment', comment);
  assert.deepEqual(withComment.liveComments, [comment]);
  assert.deepEqual(applyLiveRealtimeUpdate(withComment, 'match:comment', comment).liveComments, [comment]);
  assert.equal(applyLiveRealtimeUpdate(withComment, 'match:comment', { id: 'bad' }), withComment);
  // Contract check (F3-0): foreign matchId on match:event and match:comment must be ignored
  assert.equal(
    applyLiveRealtimeUpdate(withComment, 'match:event', { id: 'ev-foreign', matchId: 'match-999', type: 'GOAL', minute: 50 }),
    withComment,
  );
  assert.equal(
    applyLiveRealtimeUpdate(withComment, 'match:comment', { id: 'c-foreign', matchId: 'match-999', minute: 50, message: 'Tuđi meč' }),
    withComment,
  );
});
