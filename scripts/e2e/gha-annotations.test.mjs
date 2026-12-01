import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./gha-annotations.mjs', import.meta.url));

test('report annotations round-trip exact JSON with GitHub chunk limits', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'e2e-annotations-'));
  try {
    const folder = path.join(dir, 'frontend-next', 'playwright-report');
    mkdirSync(folder, { recursive: true });
    const original = JSON.stringify({ suites: [], synthetic: randomBytes(35000).toString('hex') });
    writeFileSync(path.join(folder, 'results.json'), original);
    const chunks = [];
    let expectedCount;
    for (let group = 0; group < 4; group++) {
      const result = spawnSync(process.execPath, [script, `--report-group=${group}`], { cwd: dir, encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      const lines = result.stdout.trim().split('\n').filter(Boolean);
      assert.ok(lines.length <= 10);
      for (const line of lines) {
        const match = line.match(/^::notice title=E2E-REPORT-(\d+)-OF-(\d+)::([A-Za-z0-9+/=]+)$/);
        assert.ok(match, line);
        assert.ok(match[3].length <= 3500);
        chunks[Number(match[1]) - 1] = match[3];
        expectedCount ??= Number(match[2]);
        assert.equal(Number(match[2]), expectedCount);
      }
    }
    assert.ok(chunks.length > 10, 'fixture must exercise multiple steps');
    assert.equal(chunks.length, expectedCount);
    for (let i = 0; i < expectedCount; i++) assert.ok(chunks[i], `missing chunk ${i + 1}`);
    assert.equal(gunzipSync(Buffer.from(chunks.join(''), 'base64')).toString(), original);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
