#!/usr/bin/env node
/**
 * F5-2 — Update docs/migration/03-ROUTE-PARITY-MATRIX.md from Playwright JSON report.
 *
 * Strictly enforces ADR-07:
 *  - Promotes a route row to `VERIFIKOVANO (staging/E2E)` ONLY if every Playwright
 *    spec tagged with `[route:<nextPath>]` PASSED (zero failures, zero skips).
 *  - Recalculates the §1 ADR-07 summary table (Strogi %, Mock %, Ponderisani %).
 *  - Runs in `--dry-run` mode by default; pass `--write` to update the file on disk.
 *
 * Usage:
 *   node scripts/e2e/update-matrix-from-playwright.mjs \
 *     --report=frontend-next/playwright-report/results.json --dry-run
 *
 *   node scripts/e2e/update-matrix-from-playwright.mjs \
 *     --report=frontend-next/playwright-report/results.json --write
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const DEFAULT_REPORT_PATH = path.join(
  REPO_ROOT,
  'frontend-next',
  'playwright-report',
  'results.json',
);
const DEFAULT_MATRIX_PATH = path.join(
  REPO_ROOT,
  'docs',
  'migration',
  '03-ROUTE-PARITY-MATRIX.md',
);

const ROUTE_TAG_REGEX = /\[route:([^\]]+)\]/g;

/**
 * Extract map of route -> { passed: number, failed: number, skipped: number }
 * from Playwright's JSON reporter output.
 */
export function extractRouteOutcomes(playwrightJson) {
  const routeStats = new Map();

  function record(route, outcome) {
    const entry = routeStats.get(route) ?? { passed: 0, failed: 0, skipped: 0 };
    if (outcome === 'expected') entry.passed += 1;
    else if (outcome === 'skipped') entry.skipped += 1;
    else entry.failed += 1;
    routeStats.set(route, entry);
  }

  function visitSuite(suite) {
    for (const spec of suite.specs ?? []) {
      const title = `${suite.title ?? ''} ${spec.title ?? ''}`;
      const routes = [...title.matchAll(ROUTE_TAG_REGEX)].map((m) => m[1].trim());

      for (const t of spec.tests ?? []) {
        const outcome = t.status ?? (spec.ok ? 'expected' : 'unexpected');
        const affectedRoutes = new Set(routes);
        // The public axe audit loops through routes and reports the actual failing
        // path in its assertion message rather than a title tag. A tagged smoke
        // pass must not promote that path despite an explicit failed axe audit.
        if (outcome !== 'expected') {
          for (const result of t.results ?? []) {
            const message = result.error?.message ?? '';
            for (const match of message.matchAll(/WCAG critical\/serious violations on (\/[^\s:]*):/g)) {
              affectedRoutes.add(match[1]);
            }
          }
        }
        for (const route of affectedRoutes) {
          record(route, outcome);
        }
      }
    }
    for (const child of suite.suites ?? []) {
      visitSuite(child);
    }
  }

  for (const suite of playwrightJson.suites ?? []) {
    visitSuite(suite);
  }

  const verifiedRoutes = new Set();
  for (const [route, stat] of routeStats) {
    if (stat.passed > 0 && stat.failed === 0 && stat.skipped === 0) {
      verifiedRoutes.add(route);
    }
  }

  return { routeStats, verifiedRoutes };
}

function fmtPct(num, total) {
  return `${((num / total) * 100).toFixed(1).replace('.', ',')}%`;
}

function fmtDec(num) {
  return num.toFixed(2).replace('.', ',');
}

function extractBacktickPaths(cell) {
  return [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
}

function classifyStatus(cell) {
  if (cell.includes('`VERIFIKOVANO (staging/E2E)`')) return 'e2e';
  if (cell.includes('`VERIFIKOVANO (mock)`')) return 'mock';
  if (cell.includes('`IMPLEMENTIRANO (neverifikovano)`')) return 'impl';
  if (cell.includes('`U TOKU`')) return 'inProgress';
  if (cell.includes('`NIJE POČETO`')) return 'notStarted';
  return null;
}

/**
 * Apply verified E2E routes to the Matrix 03 Markdown text and recalculate
 * the §1 ADR-07 summary table.
 */
export function updateMatrixMarkdown(markdown, verifiedRoutes, runDate = new Date().toISOString().slice(0, 10), runId = '') {
  const lines = markdown.split('\n');
  let section = 'header';
  const promoted = [];

  const counts = {
    public: { total: 0, e2e: 0, mock: 0, impl: 0, inProgress: 0, notStarted: 0 },
    admin: { total: 0, e2e: 0, mock: 0, impl: 0, inProgress: 0, notStarted: 0 },
  };

  const updatedLines = lines.map((line) => {
    if (line.startsWith('## 2. Javne rute')) {
      section = 'public';
      return line;
    }
    if (line.startsWith('## 3. Admin i role rute')) {
      section = 'admin';
      return line;
    }
    if (line.startsWith('## 4.') || line.startsWith('## 5.')) {
      section = 'other';
      return line;
    }

    if ((section === 'public' || section === 'admin') && line.startsWith('| `')) {
      const cells = line.split('|').slice(1, -1);
      if (cells.length >= 6) {
        const nextCell = cells[1];
        const statusCell = cells[3];
        const evidenceCell = cells[4];
        const statusKind = classifyStatus(statusCell);

        if (statusKind) {
          const nextPaths = extractBacktickPaths(nextCell);
          // A Vite route can map to several Next paths; one green path does not
          // prove parity for the others (including redirects/return paths).
          const matched = nextPaths.length > 0 && nextPaths.every((p) => verifiedRoutes.has(p))
            ? nextPaths.join(' + ')
            : null;

          let finalStatus = statusKind;
          if (matched && statusKind !== 'e2e') {
            cells[3] = ' `VERIFIKOVANO (staging/E2E)` ';
            const trimmedEv = evidenceCell.trim();
            cells[4] = ` ${trimmedEv}; Playwright E2E PASS (${runDate}${runId ? `, GitHub run ${runId}` : ''}) `;
            finalStatus = 'e2e';
            promoted.push({ section, route: matched, previousStatus: statusKind });
          }

          counts[section].total += 1;
          counts[section][finalStatus] += 1;
          return `|${cells.join('|')}|`;
        }
      }
    }

    return line;
  });

  const weight = (c) => c.e2e * 1.0 + c.mock * 0.9 + c.impl * 0.75 + c.inProgress * 0.4;
  const total = {
    total: counts.public.total + counts.admin.total,
    e2e: counts.public.e2e + counts.admin.e2e,
    mock: counts.public.mock + counts.admin.mock,
    impl: counts.public.impl + counts.admin.impl,
    inProgress: counts.public.inProgress + counts.admin.inProgress,
    notStarted: counts.public.notStarted + counts.admin.notStarted,
  };

  let output = updatedLines.join('\n');

  if (total.total > 0) {
    const pubW = weight(counts.public);
    const admW = weight(counts.admin);
    const totW = pubW + admW;
    const provenance = runId ? ` GitHub Actions run ${runId}.` : '';

    output = output.replace(/^\*\*Status:\*\*.*$/m, `**Status:** Automatski ažurirano iz Playwright rezultata.${provenance}`);
    output = output.replace(/^\*\*Sažetak:\*\*.*$/m, `**Sažetak:** Popis ${total.total} legacy Vite ruta; ADR-07 razlikuje staging/E2E i mock verifikaciju.${provenance}`);
    output = output.replace(/^1\. \*\*Strogi procenat dovršenosti.*$/m, `1. **Strogi procenat dovršenosti (staging/E2E):** **\`${total.e2e} / ${total.total} = ${fmtPct(total.e2e, total.total)}\`**`);
    output = output.replace(/^2\. \*\*Mock-verifikovano.*$/m, `2. **Mock-verifikovano:** **\`${total.mock} / ${total.total} = ${fmtPct(total.mock, total.total)}\`**`);
    output = output.replace(/^3\. \*\*Ponderisani napredak koda.*$/m, `3. **Ponderisani napredak koda (informativno):** **\`${fmtDec(totW)} / ${total.total} = ${fmtPct(totW, total.total)}\`**`);

    output = output.replace(
      /\| Javne rute \|[^\n]+/,
      `| Javne rute | ${counts.public.total} | ${counts.public.e2e} | ${counts.public.mock} | ${counts.public.impl} | ${counts.public.inProgress} | ${counts.public.notStarted} | **${fmtPct(counts.public.e2e, counts.public.total)}** | **${fmtPct(counts.public.mock, counts.public.total)}** | **${fmtPct(pubW, counts.public.total)}** (\`${fmtDec(pubW)}/${counts.public.total}\`) |`,
    );
    output = output.replace(
      /\| Admin \/ role rute \|[^\n]+/,
      `| Admin / role rute | ${counts.admin.total} | ${counts.admin.e2e} | ${counts.admin.mock} | ${counts.admin.impl} | ${counts.admin.inProgress} | ${counts.admin.notStarted} | **${fmtPct(counts.admin.e2e, counts.admin.total)}** | **${fmtPct(counts.admin.mock, counts.admin.total)}** | **${fmtPct(admW, counts.admin.total)}** (\`${fmtDec(admW)}/${counts.admin.total}\`) |`,
    );
    output = output.replace(
      /\| \*\*UKUPNO \(Vite paritet\)\*\* \|[^\n]+/,
      `| **UKUPNO (Vite paritet)** | **${total.total}** | **${total.e2e}** | **${total.mock}** | **${total.impl}** | **${total.inProgress}** | **${total.notStarted}** | **${fmtPct(total.e2e, total.total)}** | **${fmtPct(total.mock, total.total)}** | **${fmtPct(totW, total.total)}** (\`${fmtDec(totW)}/${total.total}\`) |`,
    );
  }

  return { markdown: output, promoted, counts, total };
}

function parseCliArgs(argv) {
  const opts = {
    reportPath: DEFAULT_REPORT_PATH,
    matrixPath: DEFAULT_MATRIX_PATH,
    write: false,
    runId: '',
  };
  for (const arg of argv) {
    if (arg === '--write') opts.write = true;
    else if (arg === '--dry-run') opts.write = false;
    else if (arg.startsWith('--report=')) opts.reportPath = path.resolve(arg.slice('--report='.length));
    else if (arg.startsWith('--matrix=')) opts.matrixPath = path.resolve(arg.slice('--matrix='.length));
    else if (arg.startsWith('--run-id=')) opts.runId = arg.slice('--run-id='.length);
  }
  if (opts.runId && !/^\d+$/.test(opts.runId)) throw new Error('Invalid run ID');
  return opts;
}

function runCli() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (!fs.existsSync(opts.reportPath)) {
    console.error(`ERROR: Playwright JSON report not found at ${opts.reportPath}`);
    console.error('Run ./scripts/e2e/run.sh first to generate frontend-next/playwright-report/results.json.');
    process.exit(1);
  }
  const report = JSON.parse(fs.readFileSync(opts.reportPath, 'utf8'));
  const { verifiedRoutes, routeStats } = extractRouteOutcomes(report);
  const currentMd = fs.readFileSync(opts.matrixPath, 'utf8');
  const result = updateMatrixMarkdown(currentMd, verifiedRoutes, undefined, opts.runId);

  console.log(`Tagged routes found in Playwright report: ${routeStats.size}`);
  console.log(`Routes passing 100% (eligible for VERIFIKOVANO (staging/E2E)): ${verifiedRoutes.size}`);
  console.log(`Matrix rows promoted: ${result.promoted.length}`);
  for (const p of result.promoted) {
    console.log(`  + [${p.section}] ${p.route} (${p.previousStatus} -> VERIFIKOVANO (staging/E2E))`);
  }
  console.log(
    `Updated totals (${result.total.total} Vite routes): E2E=${result.total.e2e}, Mock=${result.total.mock}, Impl=${result.total.impl}, InProgress=${result.total.inProgress}, NotStarted=${result.total.notStarted}`,
  );

  if (opts.write) {
    fs.writeFileSync(opts.matrixPath, result.markdown, 'utf8');
    console.log(`WROTE updated matrix: ${path.relative(REPO_ROOT, opts.matrixPath)}`);
  } else {
    console.log('DRY RUN — no files modified. Re-run with --write to apply.');
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  runCli();
}
