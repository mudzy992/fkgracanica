#!/usr/bin/env node
// GitHub Actions logs/artifacts live on blob hosts unavailable in some sandboxes.
// These annotations contain ONLY output from the isolated, synthetic-data E2E job.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';

function notice(title, message) {
  const escaped = message.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
  console.log(`::notice title=${title}::${escaped}`);
}

// Emit the exact report first: GitHub retains at most ten annotations per step.
const report = 'frontend-next/playwright-report/results.json';
if (fs.existsSync(report)) {
  const encoded = gzipSync(fs.readFileSync(report)).toString('base64');
  const size = 16000;
  const count = Math.ceil(encoded.length / size);
  if (count <= 8) {
    for (let i = 0; i < count; i++) {
      notice(`E2E-REPORT-${i + 1}-OF-${count}`, encoded.slice(i * size, (i + 1) * size));
    }
  } else {
    notice('E2E-REPORT-TOO-LARGE', `Full JSON report needs ${count} chunks; download the artifact instead.`);
  }
} else {
  notice('E2E-REPORT-MISSING', 'No Playwright JSON report was produced.');
}

// Leave room for the report. Full logs remain in the uploaded artifact.
for (const [file, label] of [
  ['e2e-artifacts/setup.log', 'E2E-setup'],
  ['e2e-artifacts/playwright.log', 'E2E-playwright'],
]) {
  if (!fs.existsSync(file)) continue;
  const tail = fs.readFileSync(file, 'utf8').split('\n').slice(-50).join('\n').slice(-3000);
  notice(label, tail);
}
