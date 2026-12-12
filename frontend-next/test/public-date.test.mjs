import test from 'node:test';
import assert from 'node:assert/strict';
import { formatSarajevoDate, formatSarajevoDateTime } from '../lib/public-date.ts';
test('public date formatting uses Sarajevo day and Vite numeric date/time layout', () => {
  assert.equal(formatSarajevoDate('2026-12-31T23:30:00Z'), '01.01.2027');
  assert.equal(formatSarajevoDateTime('2026-12-31T23:30:00Z'), '01.01.2027 00:30');
  assert.equal(formatSarajevoDateTime('bad-date'), '—');
});

test('league upcoming match clock starts after hydration, not during render', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../app/liga/LeagueMatches.tsx', import.meta.url), 'utf8');
  assert.match(source, /useState\(0\)/);
  assert.match(source, /useEffect\(\(\) => \{ setNow\(Date\.now\(\)\); \}, \[\]\)/);
  assert.doesNotMatch(source, />=\s*Date\.now\(\)/);
});
