import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('fresh timezone contexts inherit the configured base URL and target Vite controls', async () => {
  const source = await readFile(new URL('../e2e/hydration-isr.spec.ts', import.meta.url), 'utf8');
  assert.match(source, /browser\.newContext\(\{\s*timezoneId,\s*baseURL\s*\}\)/);
  assert.match(source, /Jezik: EN/);
  assert.match(source, /Otvori meni/);
});
