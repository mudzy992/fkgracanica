#!/usr/bin/env node
// Synthetic E2E data only. Bounded first failures are available as text when artifact storage is unreachable.
import fs from 'node:fs';
const group = Number(process.argv[2] ?? 0);
if (!Number.isInteger(group) || group < 0 || group > 3) throw new Error('invalid group');
const file = 'frontend-next/playwright-report/results.json';
if (!fs.existsSync(file)) { console.log('No Playwright results'); process.exit(0); }
const report = JSON.parse(fs.readFileSync(file, 'utf8'));
const failures = [];
function scan(suite) {
  for (const spec of suite.specs ?? []) for (const test of spec.tests ?? []) {
    if (!['unexpected', 'flaky'].includes(test.status)) continue;
    const result = (test.results ?? []).find(r => ['failed', 'timedOut', 'interrupted'].includes(r.status));
    if (!result) continue;
    const error = result.errors?.[0]?.message ?? result.error?.message ?? '(no error provided)';
    failures.push(`${test.projectName ?? '?'} | ${spec.title} | ${error}`);
  }
  for (const child of suite.suites ?? []) scan(child);
}
for (const suite of report.suites ?? []) scan(suite);
for (const [i, entry] of failures.slice(group * 10, (group + 1) * 10).entries()) {
  const cleaned = entry.replace(/\x1b\[[0-9;]*m/g, '').replace(/(password|token|authorization|cookie|secret)(["'\s:=]+)[^\s,"'}]+/gi, '$1$2[redacted]').slice(0, 2800)
    .replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
  console.log(`::notice title=E2E failure ${group * 10 + i + 1}::${cleaned}`);
}
if (group === 0) console.log(`::notice title=E2E failure count::${failures.length} unexpected or flaky tests`);
