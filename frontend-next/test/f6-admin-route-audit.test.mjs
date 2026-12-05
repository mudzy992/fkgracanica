import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';
import { legacyRouteRedirects } from '../lib/legacy-route-redirects.mjs';
const matrix = readFileSync(new URL('../../docs/migration/03-ROUTE-PARITY-MATRIX.md', import.meta.url), 'utf8');
const inventory = JSON.parse(readFileSync(new URL('./fixtures/vite-final-inventory.json', import.meta.url), 'utf8'));
const router = inventory.routePaths.map((route) => `path="${route}"`).join('\n');
const rows = matrix.slice(matrix.indexOf('## 2. Javne rute'), matrix.indexOf('## 4.')).split('\n').filter((s) => s.startsWith('| `'));

test('unresolved admin route claims remain present and do not claim implementation', () => {
  assert.equal(rows.length, 70);
  for (const route of ['ankete', 'audio', 'ekipe', 'igraci/[id]', 'kategorije', 'navigacija', 'osoblje', 'stadion', 'tabela', 'utakmice/[id]', 'video']) {
    const row = rows.find((s) => s.split('|')[2].trim() === `\`/admin/${route}\``);
    assert.ok(row, `missing audit row ${route}`);
    assert.match(row.split('|')[4], /`(?:NIJE POČETO|U TOKU)`/);
    assert.equal(existsSync(new URL(`../app/admin/${route}/page.tsx`, import.meta.url)), false);
    const vitePath = route.replace('[id]', ':id');
    assert.doesNotMatch(router, new RegExp(`path="${vitePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.equal(legacyRouteRedirects.some(({ source }) => source === `/admin/${vitePath}` || source === '/admin/:path*'), false);
  }
});

test('mapped member and season lists have real Vite entries and Next hubs', () => {
  assert.match(router, /path="membership"/);
  assert.match(router, /path="competitions"/);
  assert.ok(existsSync(new URL('../app/admin/clanstvo-admin/page.tsx', import.meta.url)));
  assert.ok(existsSync(new URL('../app/admin/takmicenja/page.tsx', import.meta.url)));
  assert.ok(rows.some((s) => s.includes('`/admin/membership` | `/admin/clanstvo-admin`')));
  assert.ok(rows.some((s) => s.includes('`/admin/competitions` | `/admin/takmicenja`')));
});
