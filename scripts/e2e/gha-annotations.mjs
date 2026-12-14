#!/usr/bin/env node
// GitHub's artifact blob hosts are inaccessible to some sandboxes. These
// annotations contain ONLY data from the isolated synthetic-data E2E runner.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';

function notice(title, message) {
  const escaped = message.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
  console.log(`::notice title=${title}::${escaped}`);
}

const report = 'frontend-next/playwright-report/results.json';
const reportArg = process.argv.find((arg) => arg.startsWith('--report-group='));
if (reportArg) {
  const group = Number(reportArg.slice('--report-group='.length));
  if (!Number.isInteger(group) || group < 0 || group > 3) throw new Error('Invalid report group');
  if (!fs.existsSync(report)) {
    if (group === 0) notice('E2E-REPORT-MISSING', 'No Playwright JSON report was produced.');
  } else {
    const encoded = gzipSync(fs.readFileSync(report)).toString('base64');
    // GitHub truncates annotation messages at 4096 bytes and limits each step
    // to ten notices, so divide the exact report across four separate steps.
    const size = 3500;
    const count = Math.ceil(encoded.length / size);
    if (count > 40) {
      if (group === 0) notice('E2E-REPORT-TOO-LARGE', `Report requires ${count} chunks; download the artifact.`);
    } else {
      for (let i = group * 10; i < Math.min((group + 1) * 10, count); i++) {
        notice(`E2E-REPORT-${i + 1}-OF-${count}`, encoded.slice(i * size, (i + 1) * size));
      }
    }
  }
} else {
  // Only fixed public-data diagnostic labels and status values, never raw logs.
  const composeLog = 'e2e-artifacts/compose.log';
  if (fs.existsSync(composeLog)) {
    const matches = fs.readFileSync(composeLog, 'utf8').match(/\[public-data\] endpoint=\/[A-Za-z0-9:/_-]+ status=(?:[0-9]{3}|network-error|invalid-json|invalid-shape)/g) ?? [];
    notice('E2E-public-data', [...new Set(matches)].slice(0, 60).join('\n') || 'No public-data failure lines');
    // Extract only exception class/message lines from the synthetic stack, never full requests or credentials.
    const errors = fs.readFileSync(composeLog, 'utf8').split('\n').filter(line => /(?:TypeError|ReferenceError|RangeError|Error)(?: \[[A-Z_]+\])?:/.test(line)).map(line => line.replace(/https?:\/\/[^\s]+/g, '[url]').replace(/(password|token|cookie|secret)(["'\s:=]+)[^\s,"'}]+/gi, '$1$2[redacted]').slice(0, 350));
    notice('E2E-server-errors', [...new Set(errors)].slice(0, 8).join('\n') || 'No server exception messages captured');
  }
  for (const [file, label] of [
    ['e2e-artifacts/setup.log', 'E2E-setup'],
    ['e2e-artifacts/playwright.log', 'E2E-playwright'],
  ]) {
    if (!fs.existsSync(file)) continue;
    const tail = fs.readFileSync(file, 'utf8').split('\n').slice(-50).join('\n').slice(-3000);
    notice(label, tail);
  }
}
