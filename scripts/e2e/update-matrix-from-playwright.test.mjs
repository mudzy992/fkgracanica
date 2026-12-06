import test from 'node:test';
import assert from 'node:assert/strict';
import { extractRouteOutcomes, updateMatrixMarkdown, assertFullReport } from './update-matrix-from-playwright.mjs';

const good = 'Membership online checkout via Monri bridge activates membership and unlocks QR card';
const hash = '9e8b4a2789307b5dd0f81f6413992f9f53a0d813777bc35e0e833161973d9c7e';
const matrix = `## 2. Javne rute
| \`/vijesti\` | \`/vijesti\` | Javno | \`IMPLEMENTIRANO (neverifikovano)\` | evidence | samo učitavanje | low | NEMJERENO |
| \`/clanstvo\` | \`/clanstvo\` | Javno | \`IMPLEMENTIRANO (neverifikovano)\` | evidence | QR i digest; {{ci:membership-ticketing.spec.ts::${good}}} {{sha256:${hash}}} | low | NEMJERENO |
## 3. Admin i role rute
| \`/admin\` | \`/admin\` | Auth | \`VERIFIKOVANO (staging)\` | manual | staging checklist | low |
## 4. Other
`;
function report(status = 'expected') { return { suites: [{ title: 'membership-ticketing.spec.ts', file: 'membership-ticketing.spec.ts', specs: [
  { title: 'load [route:/vijesti]', file: 'public-flows.spec.ts', tests: [{ status: 'expected', projectName: 'desktop' }] },
  { title: `${good} [route:/clanstvo]`, file: 'membership-ticketing.spec.ts', tests: [{ status, projectName: 'desktop' }] },
] }] }; }

test('audited public spec alone cannot promote to CI; staging remains unchanged', () => {
  const updated = updateMatrixMarkdown(matrix, extractRouteOutcomes(report()), '2026-12-01', '123');
  assert.equal(updated.promoted.length, 0);
  assert.match(updated.markdown, /`\/vijesti` \| Javno \| `IMPLEMENTIRANO \(neverifikovano\)`/);
  assert.match(updated.markdown, /`\/clanstvo` \| Javno \| `IMPLEMENTIRANO \(neverifikovano\)`/);
  assert.match(updated.markdown, /`\/admin` \| Auth \| `VERIFIKOVANO \(staging\)`/);
  assert.equal(updated.total.e2e, 0); assert.equal(updated.total.staging, 1);
  assert.equal(updateMatrixMarkdown(matrix, extractRouteOutcomes(report(), () => 'changed source')).promoted.length, 0);
});

test('flaky, skipped, wrong file and missing proof cannot promote', () => {
  for (const status of ['flaky', 'skipped', 'unexpected']) {
    const current = matrix.replace('`IMPLEMENTIRANO (neverifikovano)` | evidence | QR', '`VERIFIKOVANO (CI E2E)` | evidence | QR');
    const updated = updateMatrixMarkdown(current, extractRouteOutcomes(report(status)));
    assert.equal(updated.total.e2e, 0, status);
  }
  const wrong = report(); wrong.suites[0].specs[1].file = 'other.spec.ts';
  assert.equal(updateMatrixMarkdown(matrix, extractRouteOutcomes(wrong)).promoted.length, 0);
  assert.equal(updateMatrixMarkdown(matrix.replace('{{ci:', '{{not-ci:'), extractRouteOutcomes(report())).promoted.length, 0);
});


test('flaky separately tagged responsive evidence vetoes an otherwise clean route', () => {
  const r = report();
  r.suites[0].specs.push({
    title: 'responsive aggregate [route:/clanstvo]', file: 'responsive-a11y.spec.ts',
    tests: [{ status: 'flaky', results: [{ status: 'failed' }, { status: 'passed' }] }],
  });
  const outcomes = extractRouteOutcomes(r);
  assert.equal(outcomes.routeStats.get('/clanstvo').failed, 1);
  assert.equal(updateMatrixMarkdown(matrix, outcomes).promoted.length, 0);
});

test('separate route failure vetoes promotion even if audited test passed', () => {
  const r = report(); r.suites[0].specs.push({ title: 'audit', tests: [{ status: 'unexpected', results: [{ error: { message: 'WCAG critical/serious violations on /clanstvo:\ncolor-contrast' } }] }] });
  assert.equal(updateMatrixMarkdown(matrix, extractRouteOutcomes(r)).promoted.length, 0);
});

test('write guard rejects a targeted or partial report even if every suite is present', () => {
  assert.throws(() => assertFullReport(report(), ['membership-ticketing.spec.ts', 'public-flows.spec.ts']), /incomplete/i);
  const all = report(); const partial = report(); partial.suites[0].specs.pop();
  assert.doesNotThrow(() => assertFullReport(all, ['membership-ticketing.spec.ts'], all));
  assert.throws(() => assertFullReport(partial, ['membership-ticketing.spec.ts'], all), /inventory/i);
});

test('full inventory accepts a premium-only suite but rejects missing project identities', () => {
  const full = { suites: [
    ...report().suites,
    { title: 'language.spec.ts', file: 'language.spec.ts', specs: [
      { title: 'language', file: 'language.spec.ts', tests: [
        { status: 'expected', projectName: 'desktop-premium-on' },
        { status: 'expected', projectName: 'mobile-premium-on' },
      ] },
    ] },
  ] };
  assert.doesNotThrow(() => assertFullReport(full, ['membership-ticketing.spec.ts', 'language.spec.ts'], full));
  const partial = structuredClone(full); partial.suites[1].specs[0].tests.pop();
  assert.throws(() => assertFullReport(partial, ['membership-ticketing.spec.ts', 'language.spec.ts'], full), /inventory/i);
  assert.throws(() => assertFullReport(partial, ['membership-ticketing.spec.ts', 'language.spec.ts']), /incomplete/i);
});

test('public CI promotion requires an accepted visual parity result; missing or unmeasured blocks it', () => {
  const outcomes = extractRouteOutcomes(report());
  for (const visual of ['NEMJERENO', 'NEPRIHVAĆEN', 'PRIHVAĆEN', '']) {
    const current = matrix.replace(' | NEMJERENO |', ` | ${visual} |`);
    assert.equal(updateMatrixMarkdown(current, outcomes).promoted.length, 0);
  }
  const legacy = matrix.replace(' | NEMJERENO |', ' |');
  assert.equal(updateMatrixMarkdown(legacy, outcomes).promoted.length, 0);
});
