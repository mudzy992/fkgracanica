import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, chmod, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertSafeE2eDatabase } from './assert-safe-database.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const secret = 'synthetic-DO-NOT-LOG-password';

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, env: { ...process.env, ...env } });
    let output = '';
    child.stdout.on('data', (data) => { output += data; });
    child.stderr.on('data', (data) => { output += data; });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, output }));
  });
}

test('allowlist requires an exact isolated host and E2E/test DB; rejects URL overrides', () => {
  for (const host of ['localhost', '127.0.0.1', 'e2e-postgres']) {
    assert.doesNotThrow(() => assertSafeE2eDatabase(`postgresql://u:p@${host}:5433/fk_e2e?schema=public`, '1'));
  }
  for (const url of [
    'postgresql://user:secret@production.example.com/fk_e2e',
    'postgresql://user:secret@postgres/fk_e2e',
    'postgresql://user:secret@localhost/production',
    'postgresql://user:secret@127.0.0.1/e2e?host=production.example.com',
    'postgresql://user:secret@localhost/e2e?hostaddr=8.8.8.8',
    'postgresql://user:secret@localhost/e2e?dbname=production',
    'postgresql://user:secret@localhost/e2e?service=production',
    'postgresql://user:secret@localhost/e2e?schema=public&schema=private',
    'postgresql://user:secret@localhost/e2e#fragment',
    'postgresql://user:secret@localhost/e2e%2Fproduction',
    'mysql://localhost/e2e',
  ]) assert.throws(() => assertSafeE2eDatabase(url, '1'), /safety check failed/);
  assert.throws(() => assertSafeE2eDatabase('postgresql://localhost/e2e', '0'));
});

test('seed and scanner reset entrypoints reject unsafe URLs before spawning DB tools or opening a local socket', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'seed-guard-'));
  const marker = path.join(dir, 'db-tool-invoked');
  let connections = 0;
  const server = createServer((socket) => { connections++; socket.destroy(); });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    for (const cmd of ['npm', 'npx']) {
      const filename = path.join(dir, cmd);
      await writeFile(filename, `#!/bin/sh\necho invoked >> "$MARKER"\nexit 0\n`);
      await chmod(filename, 0o755);
    }
    const urls = [
      `postgresql://user:${secret}@127.0.0.1:${port}/production`,
      `postgresql://user:${secret}@localhost:${port}/production`,
      `postgresql://user:${secret}@unknown.example/e2e`,
      `postgresql://user:${secret}@production.example.com/fkgracanica`,
      `postgresql://user:${secret}@production.example.com/fkgracanica_e2e`,
      `postgresql://user:${secret}@127.0.0.1:${port}/e2e?host=unknown.example`,
    ];
    for (const url of urls) {
      const env = { DATABASE_URL: url, ALLOW_E2E_SEED: '1', E2E_PASSWORD: secret,
        PATH: `${dir}:${process.env.PATH}`, MARKER: marker };
      for (const [command, args] of [
        ['bash', ['-x', 'scripts/e2e/seed.sh']],
        [process.execPath, ['scripts/e2e/seed-e2e.mjs']],
        [process.execPath, ['scripts/e2e/reset-scanner-ticket.mjs']],
      ]) {
        const result = await run(command, args, env);
        assert.notEqual(result.code, 0, `${command} should reject`);
        assert.ok(!result.output.includes(secret), 'credential leaked in output');
      }
    }
    assert.equal(connections, 0, 'unsafe URL caused a database socket connection');
    await assert.rejects(readFile(marker), { code: 'ENOENT' });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
});

test('seed.sh suppresses credential-bearing output from child tools, including under bash -x', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'seed-redact-'));
  try {
    for (const cmd of ['npm', 'npx']) {
      const filename = path.join(dir, cmd);
      await writeFile(filename, '#!/bin/sh\necho "$E2E_PASSWORD"\necho "$DATABASE_URL" >&2\nexit 0\n');
      await chmod(filename, 0o755);
    }
    // Use the real Node for the guard, and a harmless stub for the fixture seed.
    const node = path.join(dir, 'node');
    await writeFile(node, `#!/bin/sh\ncase "$1" in *assert-safe-database.mjs) exec "${process.execPath}" "$@";; *) echo "$E2E_PASSWORD"; echo "$DATABASE_URL" >&2; exit 0;; esac\n`);
    await chmod(node, 0o755);
    const result = await run('bash', ['-x', 'scripts/e2e/seed.sh'], {
      DATABASE_URL: `postgresql://user:${secret}@127.0.0.1:5433/fk_e2e`,
      E2E_PASSWORD: secret, PATH: `${dir}:${process.env.PATH}`,
    });
    assert.equal(result.code, 0, result.output);
    assert.ok(!result.output.includes(secret), 'credential leaked in output');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
