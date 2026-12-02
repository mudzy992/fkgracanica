import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { matrixContrastRoutes } from '../e2e/helpers/matrix-contrast-routes.ts';

test('contrast route inventory includes public, admin, dynamic, query and member routes without duplicates', () => {
  const routes = matrixContrastRoutes(fileURLToPath(new URL('../../docs/migration/03-ROUTE-PARITY-MATRIX.md', import.meta.url)));
  for (const route of ['/', '/vijesti/[slug]', '/klub/[slug]', '/igrac/[id]', '/p/privatnost', '/liga', '/admin/vijesti/[id]/uredi', '/admin/scan', '/admin/korisnici?tab=roles', '/moj-racun']) assert.ok(routes.includes(route), route);
  assert.equal(routes.length, new Set(routes).size);
  assert.ok(routes.length >= 55, `route count ${routes.length}`);
});
