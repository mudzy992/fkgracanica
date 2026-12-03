import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { matrixContrastRoutes } from '../e2e/helpers/matrix-contrast-routes.ts';

test('contrast route inventory includes public, admin, dynamic, query and member routes without duplicates', () => {
  const routes = matrixContrastRoutes(fileURLToPath(new URL('../../docs/migration/03-ROUTE-PARITY-MATRIX.md', import.meta.url)));
  for (const route of ['/', '/vijesti/[slug]', '/klub/[slug]', '/igrac/[id]', '/p/privatnost', '/liga', '/admin/vijesti/[id]/uredi', '/admin/scan', '/admin/korisnici?tab=roles', '/moj-racun', '/admin/galerija/[id]/uredi', '/admin/cms/pages/[id]', '/admin/komunikacije?tab=contact', '/admin/clanstvo-admin', '/admin/ulaznice-admin', '/admin/takmicenja']) assert.ok(routes.includes(route), route);
  // Unknown targets must remain visible rather than silently being dropped.
  for (const unresolved of ['/admin/ankete', '/admin/audio', '/admin/igraci/[id]']) assert.ok(routes.includes(unresolved), unresolved);
  assert.equal(routes.length, new Set(routes).size);
  assert.ok(routes.length >= 55, `route count ${routes.length}`);
});
