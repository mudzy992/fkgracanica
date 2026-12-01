#!/usr/bin/env node
// GitHub Actions logs/artifacts live on blob hosts unavailable in some sandboxes.
// These annotations contain ONLY output from the isolated, synthetic-data E2E job.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';

function notice(title, message) {
  const escaped = message.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
  console.log(`::notice title=${title}::${escaped}`);
}

for (const [file, label] of [
  ['e2e-artifacts/setup.log', 'E2E-setup'],
  ['e2e-artifacts/playwright.log', 'E2E-playwright'],
  ['e2e-artifacts/compose.log', 'E2E-compose'],
]) {
  if (!fs.existsSync(file)) continue;
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const tail = lines.slice(-100).join('\n').slice(-12000);
  for (let i = 0; i < tail.length; i += 3000) {
    notice(`${label}-${Math.floor(i / 3000) + 1}`, tail.slice(i, i + 3000));
  }
}

const report = 'frontend-next/playwright-report/results.json';
if (fs.existsSync(report)) {
  const encoded = gzipSync(fs.readFileSync(report)).toString('base64');
  const size = 12000;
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
