import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderReport } from './text-report.mjs';
test('report shows failed attempts, annotations and the first error', () => {
  const report = { suites: [{ title: 'suite', specs: [{ title: 'test', tests: [{ status: 'unexpected', projectName: 'desktop', results: [{ status: 'failed', duration: 5, errors: [{ message: 'Expected 200, received 429' }], annotations: [{ type: 'http-non-2xx', description: 'POST /api/auth/login 429' }, { type: 'diagnostic-url', description: '/prijava' }, { type: 'browser-console-last-20', description: 'error: offline' }] }] }] }] }] };
  const text = renderReport(report);
  for (const fragment of ['suite › test', 'desktop', '5 ms', 'Expected 200, received 429', 'POST /api/auth/login 429', '/prijava', 'error: offline']) assert.ok(text.includes(fragment), fragment);
});
