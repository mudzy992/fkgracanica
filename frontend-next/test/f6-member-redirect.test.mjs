import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../components/admin/AdminLayout.tsx', import.meta.url), 'utf8');

test('denied authenticated members are redirected to the member portal without rendering admin children', () => {
  const redirectEffect = source.match(/useEffect\(\(\) => \{[\s\S]*?\}, \[access, pathname, router\]\);/)?.[0];
  assert.ok(redirectEffect);
  assert.match(redirectEffect, /access\.status === 'member-denied'/);
  assert.match(redirectEffect, /router\.replace\(access\.redirectTo\)/);
  assert.match(source, /if \(access\.status === 'member-denied'\) \{\s*return/);
});
