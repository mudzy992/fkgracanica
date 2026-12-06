#!/usr/bin/env node
// Matrix promotions require an explicitly audited, named spec in the row's
// "Šta test dokazuje" cell AND its passing result in a full Playwright report.
// Route tags alone are never sufficient evidence; staging is never assigned.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const routeRegex = /\[route:(\/(?:[^\[\]]|\[[^\]]+\])+)\]/g;
const keyFor = (file, title) => `${file}::${title.split(' [route:')[0]}`;

export function extractRouteOutcomes(report, readSource = (file) => {
  if (!/^[a-z0-9-]+\.spec\.ts$/.test(file)) return null;
  try { return fs.readFileSync(path.join(root, 'frontend-next/e2e', file)); } catch { return null; }
}) {
  const specs = new Map();
  const routeStats = new Map();
  function record(route, status) {
    const item = routeStats.get(route) ?? { passed: 0, failed: 0, skipped: 0 };
    if (status === 'expected') item.passed++;
    else if (status === 'skipped') item.skipped++;
    else item.failed++;
    routeStats.set(route, item);
  }
  function visit(suite, inheritedFile = '') {
    const file = suite.file || inheritedFile;
    for (const spec of suite.specs ?? []) {
      const routes = [...spec.title.matchAll(routeRegex)].map((m) => m[1]);
      const tests = spec.tests ?? [];
      const clean = tests.length > 0 && tests.every((t) => t.status === 'expected' && (!t.results || (t.results.length === 1 && t.results[0].status === 'passed')));
      const specFile = spec.file || file;
      const key = keyFor(specFile, spec.title);
      const source = readSource(specFile);
      const sha256 = source == null ? '' : createHash('sha256').update(source).digest('hex');
      // Duplicate identities fail closed: a title/file alone cannot distinguish them.
      if (specs.has(key)) specs.set(key, { clean: false, routes: [], sha256: '' });
      else specs.set(key, { clean, routes, sha256 });
      for (const t of tests) {
        const affected = new Set(routes);
        if (t.status !== 'expected') for (const result of t.results ?? []) {
          for (const error of [result.error, ...(result.errors ?? [])]) {
            for (const m of (error?.message ?? '').matchAll(/WCAG critical\/serious violations on (\/[^\s:]*):/g)) affected.add(m[1]);
          }
        }
        for (const route of affected) record(route, t.status);
      }
    }
    for (const child of suite.suites ?? []) visit(child, file);
  }
  for (const suite of report.suites ?? []) visit(suite);
  return { specs, routeStats };
}

// Guard against writing a selected-spec report. Compare file, title and project
// identities against the full Playwright --list inventory in the same checkout.
export function assertFullReport(report, requiredFiles, inventory) {
  const present = new Set();
  function count(s) {
    // A complete inventory is the authority for which projects each suite must
    // run in. Some specs intentionally run only in premium-on projects. Without
    // that inventory retain the stricter legacy desktop check, never treat an
    // arbitrary selected project as a full suite.
    return (s.specs ?? []).some((sp) => (sp.tests ?? []).some((t) => inventory ? Boolean(t.projectName ?? t.projectId) : (t.projectName ?? t.projectId) === 'desktop')) || (s.suites ?? []).some(count);
  }
  for (const suite of report.suites ?? []) if (suite.file && count(suite)) present.add(suite.file);
  const missing = requiredFiles.filter((f) => !present.has(f));
  if (missing.length) throw new Error(`Incomplete report; missing spec suites: ${missing.join(', ')}`);
  if (inventory) {
    function identities(source) {
      const result = [];
      function visit(suite, inherited = '') {
        const file = suite.file || inherited;
        for (const spec of suite.specs ?? []) for (const t of spec.tests ?? []) {
          result.push(JSON.stringify([spec.file || file, spec.title, t.projectName ?? t.projectId]));
        }
        for (const child of suite.suites ?? []) visit(child, file);
      }
      for (const suite of source.suites ?? []) visit(suite);
      return result.sort();
    }
    const expected = identities(inventory);
    const actual = identities(report);
    if (!expected.length || JSON.stringify(expected) !== JSON.stringify(actual)) throw new Error('Incomplete report; test/project inventory does not match the full Playwright list');
  }
}

function classify(cell) {
  if (/`VERIFIKOVANO \(staging\)`/.test(cell)) return 'staging';
  if (/`VERIFIKOVANO \(CI E2E(?:, [^)]*)?\)`/.test(cell)) return 'e2e';
  if (cell.includes('`VERIFIKOVANO (mock)`')) return 'mock';
  if (cell.includes('`IMPLEMENTIRANO (neverifikovano)`')) return 'impl';
  if (cell.includes('`U TOKU`')) return 'inProgress';
  if (cell.includes('`NIJE POČETO`')) return 'notStarted';
  return null;
}
const pct = (n, d) => `${(d ? 100 * n / d : 0).toFixed(1).replace('.', ',')}%`;
const dec = (n) => n.toFixed(2).replace('.', ',');
const blank = () => ({ total: 0, staging: 0, e2e: 0, mock: 0, impl: 0, inProgress: 0, notStarted: 0 });
const weight = (c) => c.staging + c.e2e + c.mock * 0.9 + c.impl * 0.75 + c.inProgress * 0.4;

export function updateMatrixMarkdown(markdown, outcomes, date = new Date().toISOString().slice(0, 10), runId = '') {
  const counts = { public: blank(), admin: blank() };
  const promoted = [];
  let section = '';
  const lines = markdown.split('\n').map((line) => {
    if (line.startsWith('## 2. Javne rute')) section = 'public';
    else if (line.startsWith('## 3. Admin i role rute')) section = 'admin';
    else if (/^## [4-9]\./.test(line)) section = '';
    if (!section || !line.startsWith('| `')) return line;
    const cells = line.split('|').slice(1, -1);
    if (cells.length !== 7 && !(section === 'public' && cells.length === 8)) return line;
    let status = classify(cells[3]);
    if (!status) return line;
    const paths = [...cells[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    const required = [...cells[5].matchAll(/\{\{ci:([^}]+)\}\}/g)].map((m) => m[1]);
    const records = required.map((key) => outcomes.specs.get(key));
    const hashes = [...cells[5].matchAll(/\{\{sha256:([a-f0-9]{64})\}\}/g)].map((m) => m[1]);
    const audited = paths.length > 0 && required.length > 0 && records.every((r) => r?.clean && hashes.includes(r.sha256)) &&
      paths.every((p) => records.some((r) => r.routes.includes(p))) &&
      paths.every((p) => { const s = outcomes.routeStats.get(p); return !s || (!s.failed && !s.skipped); });
    if (status !== 'staging') {
      // Fail closed for public routes until measured visual evidence is validated.
      const visualVerified = section !== 'public';
      if (audited && visualVerified && status !== 'e2e') {
        const scope = cells[5].includes('{{scope:mock Monri}}') ? ', ograničen tok: mock Monri' : '';
        cells[3] = ` \`VERIFIKOVANO (CI E2E${scope})\` `;
        cells[4] = ` ${cells[4].trim()}; CI dokaz ${date}${runId ? `, run ${runId}` : ''} `;
        promoted.push({ section, route: paths.join(' + '), previousStatus: status });
        status = 'e2e';
      } else if ((!audited || !visualVerified) && status === 'e2e') {
        cells[3] = ' `IMPLEMENTIRANO (neverifikovano)` ';
        status = 'impl';
      }
    }
    counts[section].total++; counts[section][status]++;
    return `|${cells.join('|')}|`;
  });
  const total = blank();
  for (const key of Object.keys(total)) total[key] = counts.public[key] + counts.admin[key];
  let output = lines.join('\n');
  if (total.total) {
    output = output.replace(/^\*\*Status:\*\*.*$/m, `**Status:** CI dokaz ažuriran iz punog Playwright JSON-a${runId ? `, GitHub Actions run ${runId}` : ''}; staging je zaseban ručni nivo.`);
    output = output.replace(/^1\. \*\*Strogi CI.*$/m, `1. **Strogi CI E2E:** **\`${total.e2e} / ${total.total} = ${pct(total.e2e, total.total)}\`** (uključuje ograničene mock-Monri tokove).`);
    output = output.replace(/^2\. \*\*Strogi staging.*$/m, `2. **Strogi staging:** **\`${total.staging} / ${total.total} = ${pct(total.staging, total.total)}\`** (samo dokumentovani staging).`);
    output = output.replace(/^3\. \*\*Mock-verifikovano.*$/m, `3. **Mock-verifikovano:** **\`${total.mock} / ${total.total} = ${pct(total.mock, total.total)}\`**.`);
    output = output.replace(/^4\. \*\*Ponderisani napredak koda.*$/m, `4. **Ponderisani napredak koda (informativno):** **\`${dec(weight(total))} / ${total.total} = ${pct(weight(total), total.total)}\`**.`);
    function row(label, c) { return `| ${label} | ${c.total} | ${c.e2e} | ${c.staging} | ${c.mock} | ${c.impl} | ${c.inProgress} | ${c.notStarted} | **${pct(c.e2e, c.total)}** | **${pct(c.staging, c.total)}** | **${pct(weight(c), c.total)}** (\`${dec(weight(c))}/${c.total}\`) |`; }
    output = output.replace(/^\| Javne rute \|[^\n]+/m, row('Javne rute', counts.public));
    output = output.replace(/^\| Admin \/ role rute \|[^\n]+/m, row('Admin / role rute', counts.admin));
    output = output.replace(/^\| \*\*UKUPNO \(Vite paritet\)\*\* \|[^\n]+/m, row('**UKUPNO (Vite paritet)**', total));
  }
  return { markdown: output, promoted, counts, total };
}

function main() {
  const args = process.argv.slice(2);
  const opt = (prefix, fallback) => args.find((a) => a.startsWith(prefix))?.slice(prefix.length) ?? fallback;
  const reportPath = path.resolve(opt('--report=', 'frontend-next/playwright-report/results.json'));
  const matrixPath = path.resolve(opt('--matrix=', 'docs/migration/03-ROUTE-PARITY-MATRIX.md'));
  const runId = opt('--run-id=', '');
  if (runId && !/^\d+$/.test(runId)) throw new Error('Invalid run ID');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  if (args.includes('--write')) {
    if (!runId) throw new Error('A full-run ID is required for --write');
    const requiredFiles = fs.readdirSync(path.join(root, 'frontend-next/e2e')).filter((f) => f.endsWith('.spec.ts'));
    const inventory = JSON.parse(execFileSync(process.execPath, [path.join(root, 'node_modules/@playwright/test/cli.js'), 'test', '--list', '--reporter=json'], {
      cwd: path.join(root, 'frontend-next'), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    }));
    assertFullReport(report, requiredFiles, inventory);
  }
  const result = updateMatrixMarkdown(fs.readFileSync(matrixPath, 'utf8'), extractRouteOutcomes(report), undefined, runId);
  console.log(`CI=${result.total.e2e}, staging=${result.total.staging}, mock=${result.total.mock}, implemented=${result.total.impl}; promoted=${result.promoted.length}`);
  if (args.includes('--write')) { fs.writeFileSync(matrixPath, result.markdown); console.log('Wrote matrix'); }
  else console.log('DRY RUN — no files modified');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
