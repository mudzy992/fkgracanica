import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildLiveEventPayload,
  createLiveSingleFlightGuard,
  deriveLiveConnectionState,
} from '../lib/live-admin-model.ts';

const nextRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

test('F4-4: createLiveSingleFlightGuard blocks rapid double-click / concurrent goal submissions (idempotency)', async () => {
  const guard = createLiveSingleFlightGuard({ dedupeWindowMs: 1200 });
  let calls = 0;

  const slowGoal = () =>
    guard.run('event:GOAL:home:player-9:44', async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 25));
      return { ok: true };
    });

  const [a, b, c] = await Promise.all([slowGoal(), slowGoal(), slowGoal()]);
  assert.equal(calls, 1, 'Concurrent taps must execute exactly once');
  assert.deepEqual(a, { ok: true });
  assert.equal(b, undefined);
  assert.equal(c, undefined);

  // Immediately tapping the exact same signature again within dedupeWindowMs is ignored
  const duplicate = await slowGoal();
  assert.equal(duplicate, undefined);
  assert.equal(calls, 1, 'Duplicate tap within dedupe window must not emit double goal');

  // A different player/event runs immediately
  await guard.run('event:YELLOW_CARD:away:player-4:45', async () => {
    calls += 1;
    return { ok: true };
  });
  assert.equal(calls, 2);

  // Failed request releases guard so commentator can retry immediately on stadium network error
  await assert.rejects(() =>
    guard.run('event:GOAL:home:player-10:50', async () => {
      throw new Error('Network down');
    }),
  );
  let retried = false;
  await guard.run('event:GOAL:home:player-10:50', async () => {
    retried = true;
    return { ok: true };
  });
  assert.equal(retried, true, 'Failed submit must clear dedupe so immediate retry works');
});

test('F4-4: buildLiveEventPayload matches backend AddEventDto and mobile realtime contract', () => {
  const payload = buildLiveEventPayload({
    type: 'GOAL',
    teamSide: 'home',
    minute: '67',
    playerId: 'p-11',
    relatedPlayerId: '',
    description: '  Sjajan udarac sa 20m  ',
  });

  assert.deepEqual(payload, {
    type: 'GOAL',
    teamSide: 'home',
    minute: 67,
    playerId: 'p-11',
    relatedPlayerId: undefined,
    description: 'Sjajan udarac sa 20m',
  });

  assert.throws(
    () =>
      buildLiveEventPayload({
        type: 'GOAL',
        teamSide: 'home',
        minute: '140',
        playerId: 'p-11',
      }),
    /Minuta/,
  );
});

test('F4-4: deriveLiveConnectionState reflects browser offline, socket reconnecting, and live connected states', () => {
  assert.equal(deriveLiveConnectionState(false, 'connected'), 'OFFLINE');
  assert.equal(deriveLiveConnectionState(true, 'reconnecting'), 'RECONNECTING');
  assert.equal(deriveLiveConnectionState(true, 'disconnected'), 'RECONNECTING');
  assert.equal(deriveLiveConnectionState(true, 'connected'), 'ONLINE');
});

test('F4-4: CommentatorDashboard and LiveMatchDesk enforce role boundary, >=48px touch targets, and relative /realtime', () => {
  const dashSrc = readFileSync(
    resolve(nextRoot, 'components/admin/dashboards/CommentatorDashboard.tsx'),
    'utf8',
  );
  assert.doesNotMatch(dashSrc, /\/approve['"`]|Odobri izvještaj|Obriši utakmicu/);
  assert.match(dashSrc, /min-h-12/);

  const deskSrc = readFileSync(
    resolve(nextRoot, 'components/admin/live/LiveMatchDesk.tsx'),
    'utf8',
  );
  assert.match(deskSrc, /createLiveSingleFlightGuard/);
  assert.match(deskSrc, /deriveLiveConnectionState/);
  assert.match(deskSrc, /browserRealtimeConfig/);
  assert.match(deskSrc, /min-h-12/);
  assert.doesNotMatch(deskSrc, /localhost|127\.0\.0\.1/);
});
