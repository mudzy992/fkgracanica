import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { io } from 'socket.io-client';
import { createContractSocketMock, loadGatewayContract } from './socket-contract-mock.mjs';

const connect = (url) => new Promise((resolve, reject) => {
  const client = io(url, { transports: ['websocket'], reconnection: false });
  client.once('connect', () => resolve(client));
  client.once('connect_error', reject);
});
const ack = (client, event, payload) => new Promise((resolve) => client.timeout(1000).emit(event, payload, (err, result) => resolve(err ? { error: err.message } : result)));

test('mock derives event registrations and payload signatures from snapshot; validates typed data', async () => {
  const contract = loadGatewayContract();
  const server = createServer();
  const mock = createContractSocketMock(server, contract);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const client = await connect(`http://127.0.0.1:${server.address().port}${contract.namespace}`);
  try {
    assert.deepEqual(mock.inboundEvents, contract.inboundEvents.map((x) => x.event));
    assert.deepEqual(mock.outboundEvents, contract.outboundEvents.map((x) => x.event));
    const join = contract.inboundEvents.find((x) => x.handler === 'handleMatchJoin');
    const leave = contract.inboundEvents.find((x) => x.handler === 'handleMatchLeave');
    const score = contract.outboundEvents.find((x) => x.handler === 'emitMatchScore');
    assert.equal(join.payloadType, '{ matchId?: string }');
    assert.deepEqual(await ack(client, join.event, { matchId: 123 }), { ok: false, error: 'invalid payload' });
    assert.deepEqual(await ack(client, join.event, { matchId: 'm-1' }), { ok: true, matchId: 'm-1' });
    assert.throws(() => mock.publish(score.handler, 'm-1', { homeScore: 'wrong', awayScore: 0, minute: 1 }), /invalid arguments/i);
    const received = new Promise((resolve) => client.once(score.event, resolve));
    mock.publish(score.handler, 'm-1', { homeScore: 1, awayScore: 0, minute: 1 });
    assert.deepEqual(await received, { id: 'm-1', homeScore: 1, awayScore: 0, minute: 1 });
    assert.deepEqual(await ack(client, leave.event, { matchId: 'm-1' }), { ok: true });
    assert.throws(() => mock.publish('notInSnapshot', {}), /snapshot/);
    const newsletter = contract.inboundEvents.find((x) => x.handler === 'handleNewsletterJoin');
    const newsletterReply = await new Promise((resolve) => client.timeout(1000).emit(newsletter.event, (err, value) => resolve(err ? null : value)));
    assert.deepEqual(newsletterReply, { ok: false }, 'anonymous newsletter join must fail');
  } finally {
    client.disconnect(); await mock.close();
  }
});

test('event names and payload checks follow a changed snapshot, not a handwritten event list', async () => {
  const contract = structuredClone(loadGatewayContract());
  const join = contract.inboundEvents.find((e) => e.handler === 'handleMatchJoin');
  join.event = 'synthetic:join';
  join.payloadType = '{ matchId: string; revision: number }';
  const server = createServer();
  const mock = createContractSocketMock(server, contract);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const client = await connect(`http://127.0.0.1:${server.address().port}${contract.namespace}`);
  try {
    assert.ok(mock.inboundEvents.includes(join.event));
    assert.deepEqual(await ack(client, join.event, { matchId: 'm-1' }), { ok: false, error: 'invalid payload' });
    assert.deepEqual(await ack(client, join.event, { matchId: 'm-1', revision: 2 }), { ok: true, matchId: 'm-1' });
  } finally { client.disconnect(); await mock.close(); }
});
