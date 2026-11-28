import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMIN_NAV_GROUPS, NEXT_ADMIN_ROUTES } from '../components/admin/admin-nav.ts';

const appDir = resolve(fileURLToPath(new URL('..', import.meta.url)), 'app');

test('every visible Next admin navigation item resolves to an implemented page', () => {
  const visibleItems = ADMIN_NAV_GROUPS.flatMap((group) => group.items)
    .filter((item) => NEXT_ADMIN_ROUTES.has(item.to));
  assert.ok(visibleItems.length > 0);

  for (const item of visibleItems) {
    const pagePath = item.to === '/admin'
      ? resolve(appDir, 'admin/page.tsx')
      : resolve(appDir, `${item.to.slice(1)}/page.tsx`);
    assert.ok(existsSync(pagePath), `${item.label} points to missing Next page: ${pagePath}`);
  }
});

test('unmigrated destinations are not exposed as dead navigation links', () => {
  for (const item of ADMIN_NAV_GROUPS.flatMap((group) => group.items)) {
    if (!item.external) assert.equal(NEXT_ADMIN_ROUTES.has(item.to), existsSync(
      item.to === '/admin' ? resolve(appDir, 'admin/page.tsx') : resolve(appDir, `${item.to.slice(1)}/page.tsx`),
    ), `navigation availability mismatch: ${item.to}`);
  }
});
