import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSource, loadEventContract } from './check-next-socket-events.mjs';

const contract = loadEventContract();
test('socket scanner rejects unknown, reversed, wrong-direction and dynamic events', () => {
  const source = `import { io } from 'socket.io-client';
    const live = io('/realtime');
    live.emit('join:match', 'm');
    live.emit('match:comment', {});
    live.on('match:join', () => {});
    live.emit(eventName, {});
    const mockSocket = {}; mockSocket.on('match:madeup', () => {});`;
  const errors = checkSource(source, 'sample.ts', contract);
  assert.equal(errors.length, 5, errors.join('\n'));
  assert.match(errors.join('\n'), /join:match/);
  assert.match(errors.join('\n'), /match:comment/);
  assert.match(errors.join('\n'), /match:join/);
  assert.match(errors.join('\n'), /dynamic/);
  assert.match(errors.join('\n'), /match:madeup/);
});

test('socket scanner rejects unknown events through aliases, refs and typed parameters', () => {
  const source = `import { io, type Socket } from 'socket.io-client';
    const client = io('/realtime'); const alias = client;
    alias.emit('wrong:alias', {});
    const ref = useRef<Socket | null>(null); ref.current?.emit('wrong:ref', {});
    function subscribe(conn: Socket) { conn.on('wrong:typed', () => {}); }
    type LiveRealtimeEventName = 'match:score' | 'wrong:union';`;
  const errors = checkSource(source, 'aliases.ts', contract);
  for (const name of ['wrong:alias', 'wrong:ref', 'wrong:typed', 'wrong:union']) assert.match(errors.join('\n'), new RegExp(name));
});

test('socket scanner tracks dynamically imported io aliases without socket-named variables', () => {
  const source = `async function start() {
    const {io: connect} = await import('socket.io-client');
    const conn = connect('/realtime'); conn.emit('wrong:dynamic', {});
  }`;
  assert.match(checkSource(source, 'dynamic.ts', contract).join('\n'), /wrong:dynamic/);
});

test('socket scanner accepts gateway events and Socket.IO lifecycle events', () => {
  const source = `import { io } from 'socket.io-client';
    const s = io('/realtime');
    s.emit('match:join', { matchId: 'm' }); s.emit('match:leave', { matchId: 'm' });
    s.on('match:comment', () => {}); s.off('match:comment', () => {});
    s.on('connect', () => {}); s.on('disconnect', () => {}); s.on('connect_error', () => {});`;
  assert.deepEqual(checkSource(source, 'sample.ts', contract), []);
});
