import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('competitions admin does not nest a main landmark inside the admin shell main', () => {
  const component = readFileSync(new URL('../components/admin/competitions/CompetitionsAdmin.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(component, /<\/?main\b/);
  assert.match(component, /Takmičenja i sezone/);
});
