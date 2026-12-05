import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { browserRealtimeConfig } from '../lib/live-realtime.ts';

// Execute the component's actual socket effect with React/IO boundaries mocked.
// This checks the values handed to io(), not just a text pattern in the source.
test('LiveMatchDesk passes the browser realtime configuration to Socket.IO', async () => {
  const file = new URL('../components/admin/live/LiveMatchDesk.tsx', import.meta.url);
  const source = ts.createSourceFile('LiveMatchDesk.tsx', readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let effect;
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'useEffect' && node.arguments[0]?.getText(source).includes("import('socket.io-client')")) effect = node.arguments[0];
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(effect, 'socket effect must exist');
  const js = ts.transpileModule(`module.exports = (${effect.getText(source)});`, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const calls = [];
  const socket = { on() {}, emit() {}, disconnect() {} };
  const previousPath = process.env.NEXT_PUBLIC_SOCKET_IO_PATH;
  const previousUrl = process.env.NEXT_PUBLIC_REALTIME_URL;
  const previousWindow = globalThis.window;
  try {
    process.env.NEXT_PUBLIC_SOCKET_IO_PATH = '/backend/socket.io';
    process.env.NEXT_PUBLIC_REALTIME_URL = 'https://example.test/realtime';
    globalThis.window = { location: { origin: 'https://example.test' }, addEventListener() {}, removeEventListener() {} };
    const context = { module: { exports: {} }, exports: {}, window: globalThis.window, browserRealtimeConfig, id: 'match-1', qc: { invalidateQueries() {} }, key: () => [], setIsOnline() {}, setSocketState() {}, require: (name) => { assert.equal(name, 'socket.io-client'); return { io: (...args) => { calls.push(args); return socket; } }; } };
    vm.runInNewContext(js, context);
    const cleanup = context.module.exports();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], '/realtime');
    assert.equal(calls[0][1].path, '/backend/socket.io');
    cleanup();
  } finally {
    if (previousPath === undefined) delete process.env.NEXT_PUBLIC_SOCKET_IO_PATH; else process.env.NEXT_PUBLIC_SOCKET_IO_PATH = previousPath;
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_REALTIME_URL; else process.env.NEXT_PUBLIC_REALTIME_URL = previousUrl;
    if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
  }
});
