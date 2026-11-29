import test from 'node:test';
import assert from 'node:assert/strict';
import { applyLiveRealtimeUpdate, resolveRealtimeConfig } from '../lib/live-realtime.ts';

test('uses the same-origin public realtime namespace and Socket.IO path by default', () => {
  assert.deepEqual(resolveRealtimeConfig({ origin: 'https://preview.example.test/' }), {
    url: 'https://preview.example.test/realtime',
    path: '/socket.io',
  });
});

test('accepts explicit public realtime URL and reverse-proxy socket path', () => {
  assert.deepEqual(resolveRealtimeConfig({
    origin: 'https://web.example.test',
    realtimeUrl: 'https://api.example.test/realtime/',
    socketPath: '/backend/socket.io',
  }), { url: 'https://api.example.test/realtime', path: '/backend/socket.io' });
});

test('applies score, clock, status, and event updates while rejecting foreign and malformed payloads', () => {
  const initial = { id: 'match-1', status: 'LIVE', homeScore: 0, awayScore: 0, minute: 4, scheduledAt: '2026-11-27T12:00:00Z', events: [] };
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
});

test('rejects unsafe origins and malformed socket paths in configuration', () => {
  assert.deepEqual(resolveRealtimeConfig({
    origin: 'https://web.example.test',
    realtimeUrl: 'javascript:alert(1)',
    socketPath: '//evil.example/socket.io',
  }), { url: 'https://web.example.test/realtime', path: '/socket.io' });
});
