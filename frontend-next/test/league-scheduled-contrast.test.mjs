import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('scheduled match status uses the high-contrast accent token', async () => {
  const code = await readFile(new URL('../app/liga/LeagueMatches.tsx', import.meta.url), 'utf8');
  assert.match(code, /text-primary-light">Zakazano/);
});
