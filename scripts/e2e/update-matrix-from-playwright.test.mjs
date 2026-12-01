import test from 'node:test';
import assert from 'node:assert/strict';
import { extractRouteOutcomes, updateMatrixMarkdown } from './update-matrix-from-playwright.mjs';

const matrix = `## 1. Summary
| Javne rute | 2 | 0 | 1 | 1 | 0 | 0 | **0,0%** | **50,0%** | **82,5%** (\`1,65/2\`) |
| Admin / role rute | 1 | 0 | 0 | 1 | 0 | 0 | **0,0%** | **0,0%** | **75,0%** (\`0,75/1\`) |
| **UKUPNO (Vite paritet)** | **3** | **0** | **1** | **2** | **0** | **0** | **0,0%** | **33,3%** | **80,0%** (\`2,40/3\`) |
## 2. Javne rute
| \`/\` | \`/\` | Javno | \`VERIFIKOVANO (mock)\` | prior | low |
| \`/vijesti\` | \`/vijesti\` | Javno | \`IMPLEMENTIRANO (neverifikovano)\` | prior | low |
## 3. Admin i role rute
| \`/admin/scan\` | \`/admin/scan\` | Auth | \`IMPLEMENTIRANO (neverifikovano)\` | prior | low |
## 4. Other
`;

test('matrix updater promotes only 100%-passing tagged routes and rejects failed/skipped routes', () => {
  const report = { suites: [
    { title: 'public', specs: [
      { title: 'core [route:/] [route:/vijesti]', ok: true, tests: [{ status: 'expected' }] },
      { title: 'broken [route:/kontakt]', ok: false, tests: [{ status: 'unexpected' }] },
      { title: 'skipped [route:/galerija]', ok: true, tests: [{ status: 'skipped' }] },
    ] },
    { title: 'redar', specs: [{ title: 'scanner [route:/admin/scan]', ok: true, tests: [{ status: 'expected' }] }] },
  ] };
  const { verifiedRoutes } = extractRouteOutcomes(report);
  assert.deepEqual([...verifiedRoutes], ['/', '/vijesti', '/admin/scan']);
  const updated = updateMatrixMarkdown(matrix, verifiedRoutes, '2026-11-30');
  assert.equal(updated.total.total, 3);
  assert.equal(updated.total.e2e, 3);
  assert.equal(updated.promoted.length, 3);
  assert.match(updated.markdown, /\| \`\/\` \| \`\/\` \| Javno \| \`VERIFIKOVANO \(staging\/E2E\)\`/);
});

test('flaky retry is NEVERIFIKOVANO even alongside a clean pass for the same route', () => {
  const report = { suites: [{ title: 'mobile', specs: [
    { title: 'smoke [route:/vijesti]', tests: [{ status: 'expected', results: [{ status: 'passed' }] }] },
    { title: 'overflow [route:/vijesti]', tests: [{ status: 'flaky', results: [{ status: 'failed' }, { status: 'passed' }] }] },
  ] }] };
  const { verifiedRoutes, routeStats } = extractRouteOutcomes(report);
  assert.deepEqual(routeStats.get('/vijesti'), { passed: 1, failed: 1, skipped: 0 });
  assert.equal(verifiedRoutes.has('/vijesti'), false);
  const updated = updateMatrixMarkdown(matrix, verifiedRoutes, '2026-11-30');
  assert.equal(updated.promoted.length, 0);
  assert.match(updated.markdown, /\| `\/vijesti` \| `\/vijesti` \| Javno \| `IMPLEMENTIRANO \(neverifikovano\)`/);
});

test('a row with multiple mapped routes cannot be promoted from a partial route pass', () => {
  const row = `## 2. Javne rute\n| \`/historija\` | \`/muzej\` + \`/trofeji\` | Javno | \`IMPLEMENTIRANO (neverifikovano)\` | prior | low |\n## 3. Admin i role rute\n`;
  assert.equal(updateMatrixMarkdown(row, new Set(['/muzej'])).promoted.length, 0);
  assert.equal(updateMatrixMarkdown(row, new Set(['/muzej', '/trofeji'])).promoted.length, 1);
});

test('untagged axe failure with explicit route prevents promotion of that route', () => {
  const report = { suites: [{ title: 'suite', specs: [
    { title: 'public [route:/] [route:/vijesti]', tests: [{ status: 'expected' }] },
    { title: 'audit', tests: [{ status: 'unexpected', results: [{ error: { message: 'Error: WCAG critical/serious violations on /:\ncolor-contrast' } }] }] },
  ] }] };
  const { verifiedRoutes, routeStats } = extractRouteOutcomes(report);
  assert.equal(verifiedRoutes.has('/'), false, 'failed home axe must override a separate tagged pass');
  assert.equal(verifiedRoutes.has('/vijesti'), true);
  assert.equal(routeStats.get('/').failed, 1);
});
