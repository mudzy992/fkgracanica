import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMIN_NAV_GROUPS, NEXT_ADMIN_ROUTES } from '../components/admin/admin-nav.ts';

const appDir = resolve(fileURLToPath(new URL('..', import.meta.url)), 'app');
const hasPage = (route) => {
  const relative = route === '/admin' ? 'admin/page.tsx' : `${route.slice(1)}/page.tsx`;
  if (existsSync(resolve(appDir, relative))) return true;
  const segments = relative.split('/');
  return segments.some((_, index) => existsSync(resolve(appDir, ...segments.slice(0, index), '[id]', 'page.tsx')));
};

test('every visible Next admin navigation item resolves to an implemented page', () => {
  const visibleItems = ADMIN_NAV_GROUPS.flatMap((group) => group.items)
    .filter((item) => NEXT_ADMIN_ROUTES.has(item.to));
  assert.ok(visibleItems.length > 0);

  for (const item of visibleItems) {
    assert.ok(hasPage(item.to), `${item.label} points to a missing Next page: ${item.to}`);
  }
});

test('unmigrated destinations are not exposed as dead navigation links', () => {
  for (const item of ADMIN_NAV_GROUPS.flatMap((group) => group.items)) {
    if (!item.external) assert.equal(NEXT_ADMIN_ROUTES.has(item.to), hasPage(item.to), `navigation availability mismatch: ${item.to}`);
  }
});
