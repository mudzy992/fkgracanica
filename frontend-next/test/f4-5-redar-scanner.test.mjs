import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkCameraEnvironment,
  classifyScanOutcome,
  recordScanHistory,
  shouldAcceptCameraQr,
  summarizeScanCounters,
} from '../lib/ticket-scanner-model.ts';

const nextRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const repoRoot = resolve(nextRoot, '..');

test('F4-5: classifyScanOutcome distinguishes VALID, ALREADY_USED, INVALID, and NETWORK_ERROR deterministically', () => {
  const validTicket = classifyScanOutcome({
    ok: true,
    status: 200,
    mode: 'validate',
    payload: { kind: 'ticket', status: 'USED', category: 'Zapad', name: 'Haris K.' },
  });
  assert.equal(validTicket.verdict, 'VALID');
  assert.match(validTicket.headline, /DOZVOLJEN ULAZ/i);

  const validMember = classifyScanOutcome({
    ok: true,
    status: 200,
    mode: 'validate',
    payload: { kind: 'membership', status: 'ACTIVE', name: 'Ana H' },
  });
  assert.equal(validMember.verdict, 'VALID');

  const alreadyUsed = classifyScanOutcome({
    ok: false,
    status: 400,
    mode: 'validate',
    errorMessage: 'Ulaznica je već iskorištena',
  });
  assert.equal(alreadyUsed.verdict, 'ALREADY_USED');

  const invalidQr = classifyScanOutcome({
    ok: false,
    status: 404,
    mode: 'validate',
    errorMessage: 'Ulaznica nije pronađena',
  });
  assert.equal(invalidQr.verdict, 'INVALID');

  const networkFail = classifyScanOutcome({
    ok: false,
    status: 0,
    mode: 'validate',
    errorMessage: 'Failed to fetch',
  });
  assert.equal(networkFail.verdict, 'NETWORK_ERROR');
});

test('F4-5: recordScanHistory caps at last 10 scans and summarizeScanCounters tracks valid vs rejected', () => {
  let history = [];
  for (let i = 1; i <= 14; i += 1) {
    history = recordScanHistory(
      history,
      {
        id: `scan-${i}`,
        qrCode: `QR-${i}`,
        verdict: i % 3 === 0 ? 'ALREADY_USED' : 'VALID',
        headline: i % 3 === 0 ? 'Već iskorištena' : 'Dozvoljen ulaz',
        detail: '',
        scannedAt: new Date(1700000000000 + i * 1000).toISOString(),
      },
      10,
    );
  }
  assert.equal(history.length, 10);
  assert.equal(history[0].qrCode, 'QR-14', 'Most recent scan must appear first');
  assert.equal(history[9].qrCode, 'QR-5');

  const counters = summarizeScanCounters(history);
  assert.equal(counters.total, 10);
  assert.equal(counters.valid, 7);
  assert.equal(counters.rejected, 3);
});

test('F4-5: shouldAcceptCameraQr enforces cooldown on identical QR while accepting distinct QRs immediately', () => {
  assert.equal(shouldAcceptCameraQr(null, 0, 'QR-A', 1000, 2500), true);
  assert.equal(shouldAcceptCameraQr('QR-A', 1000, 'QR-A', 2000, 2500), false);
  assert.equal(shouldAcceptCameraQr('QR-A', 1000, 'QR-A', 3600, 2500), true);
  assert.equal(shouldAcceptCameraQr('QR-A', 1000, 'QR-B', 1100, 2500), true);
});

test('F4-5: checkCameraEnvironment requires HTTPS secure context and reports clear fallback guidance', () => {
  assert.equal(checkCameraEnvironment({ isSecureContext: true, hasMediaDevices: true }).available, true);
  const insecure = checkCameraEnvironment({ isSecureContext: false, hasMediaDevices: true });
  assert.equal(insecure.available, false);
  assert.match(insecure.reason, /HTTPS/i);
  const noDevice = checkCameraEnvironment({ isSecureContext: true, hasMediaDevices: false });
  assert.equal(noDevice.available, false);
});

test('F4-5: AdminLayout switches to sidebar-free full-screen kiosk for Redar and cutover doc records HTTPS requirement', () => {
  const layoutSrc = readFileSync(resolve(nextRoot, 'components/admin/AdminLayout.tsx'), 'utf8');
  assert.match(layoutSrc, /Redar/);
  assert.match(layoutSrc, /\/admin\/scan/);

  const scannerSrc = readFileSync(
    resolve(nextRoot, 'components/admin/ticketing/QrScannerDesk.tsx'),
    'utf8',
  );
  assert.match(scannerSrc, /jsqr/);
  assert.match(scannerSrc, /getUserMedia/);
  assert.match(scannerSrc, /\/ticketing\/validate/);

  const cutoverDoc = readFileSync(resolve(repoRoot, 'docs/migration/07-CUTOVER-AND-ROLLBACK.md'), 'utf8');
  assert.match(cutoverDoc, /getUserMedia/);
  assert.match(cutoverDoc, /HTTPS/);
});
