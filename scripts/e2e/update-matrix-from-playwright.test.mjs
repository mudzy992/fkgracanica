import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  extractRouteOutcomes,
  updateMatrixMarkdown,
} from './update-matrix-from-playwright.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const MATRIX_PATH = path.join(REPO_ROOT, 'docs', 'migration', '03-ROUTE-PARITY-MATRIX.md');

test('F5-2 matrix updater promotes only 100%-passing tagged routes and rejects failed/skipped routes', () => {
  const syntheticReport = {
    suites: [
      {
        title: 'public-flows.spec.ts',
        specs: [
          {
            title: 'core public routes [route:/] [route:/vijesti]',
            ok: true,
            tests: [{ status: 'expected' }],
          },
          {
            title: 'broken route [route:/kontakt]',
            ok: false,
            tests: [{ status: 'unexpected' }],
          },
          {
            title: 'skipped route [route:/galerija]',
            ok: true,
            tests: [{ status: 'skipped' }],
          },
        ],
      },
      {
        title: 'redar-scanner.spec.ts',
        specs: [
          {
            title: 'validates ticket [route:/admin/scan]',
            ok: true,
            tests: [{ status: 'expected' }],
          },
        ],
      },
    ],
  };

  const { verifiedRoutes } = extractRouteOutcomes(syntheticReport);
  assert.equal(verifiedRoutes.has('/'), true);
  assert.equal(verifiedRoutes.has('/vijesti'), true);
  assert.equal(verifiedRoutes.has('/admin/scan'), true);
  assert.equal(verifiedRoutes.has('/kontakt'), false, 'Failed route must NOT be promoted');
  assert.equal(verifiedRoutes.has('/galerija'), false, 'Skipped route must NOT be promoted');

  const realMatrix = fs.readFileSync(MATRIX_PATH, 'utf8');
  const updated = updateMatrixMarkdown(realMatrix, verifiedRoutes, '2026-11-30');

  assert.equal(updated.total.total, 70);
  assert.equal(updated.total.e2e, 3);
  assert.equal(updated.promoted.length, 3);
  assert.match(updated.markdown, /\| `\/` \| `\/` \| Javno \| `VERIFIKOVANO \(staging\/E2E\)`/);
  assert.match(updated.markdown, /\| `\/vijesti` \| `\/vijesti` \| Javno \| `VERIFIKOVANO \(staging\/E2E\)`/);
  assert.match(updated.markdown, /\| \*\*UKUPNO \(Vite paritet\)\*\* \| \*\*70\*\* \| \*\*3\*\* \|/);

  // Real Matrix 03 on disk must remain untouched at 0/70 staging/E2E until real Playwright run
  const onDisk = fs.readFileSync(MATRIX_PATH, 'utf8');
  assert.match(onDisk, /\| \*\*UKUPNO \(Vite paritet\)\*\* \| \*\*70\*\* \| \*\*0\*\* \| \*\*22\*\*/);
});
