import fs from 'node:fs';

export function renderReport(report) {
  const lines = ['# Playwright failures (text)', ''];
  let failures = 0;
  function suite(s, parents = []) {
    for (const spec of s.specs ?? []) for (const test of spec.tests ?? []) {
      if (!['unexpected', 'flaky'].includes(test.status)) continue;
      for (const result of test.results ?? []) {
        if (!['failed', 'timedOut', 'interrupted'].includes(result.status)) continue;
        failures++;
        const annotations = [...(test.annotations ?? []), ...(result.annotations ?? [])];
        const annotation = type => annotations.filter(a => a.type === type).map(a => a.description ?? '').join('\n') || '(not captured)';
        const error = result.errors?.[0]?.message ?? result.error?.message ?? '(no error provided)';
        lines.push(`## ${[...parents, s.title, spec.title].filter(Boolean).join(' › ')}`, '',
          `Project: ${test.projectName ?? '(unknown)'}`, `Attempt: ${(result.retry ?? 0) + 1}`, `Duration: ${result.duration ?? 0} ms`,
          `URL path: ${annotation('diagnostic-url')}`, '', 'First error (includes expected/received when reported):', '```', error.replace(/\x1b\[[0-9;]*m/g, ''), '```',
          '', 'HTTP non-2xx:', '```', annotation('http-non-2xx'), '```', '', 'Browser console (last 20):', '```', annotation('browser-console-last-20'), '```', '');
      }
    }
    for (const child of s.suites ?? []) suite(child, [...parents, s.title]);
  }
  for (const s of report.suites ?? []) suite(s);
  if (!failures) lines.push('No failed attempts found.');
  return lines.join('\n') + '\n';
}
if (process.argv[1]?.endsWith('text-report.mjs')) {
  const file = process.argv[2] ?? 'frontend-next/playwright-report/results.json';
  const text = fs.existsSync(file) ? renderReport(JSON.parse(fs.readFileSync(file, 'utf8'))) : '# Playwright failures\n\nJSON report unavailable; no result inferred.\n';
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
}
