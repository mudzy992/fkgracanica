import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('scheduled match status uses the high-contrast accent token', async () => {
  const code = await readFile(new URL('../app/liga/LeagueMatches.tsx', import.meta.url), 'utf8');
  assert.match(code, /text-primary-light">Zakazano/);
});

test('fallback team crests use a readable accent on dark surfaces', async () => {
  const code = await readFile(new URL('../app/liga/LeagueMatches.tsx', import.meta.url), 'utf8');
  assert.match(code, /bg-primary\/10 text-xs font-bold text-primary-light/);
});
