import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  computeContractSha256,
  diffContracts,
  extractBackendContract,
  verifyMobileImpactLedger,
} from './extract-backend-routes.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const SCRIPT_PATH = path.join(__dirname, 'extract-backend-routes.mjs');
const SNAPSHOT_PATH = path.join(
  REPO_ROOT,
  'docs',
  'migration',
  'contracts',
  'backend-routes.snapshot.json',
);
const LEDGER_PATH = path.join(
  REPO_ROOT,
  'docs',
  'migration',
  '06-MOBILE-IMPACT-AND-FOLLOWUP.md',
);

test('F5-1: extracts all backend routes, DTOs, static uploads, and Socket.IO /realtime events', () => {
  const contract = extractBackendContract();
  assert.equal(contract.globalPrefix, 'api/v1');
  assert.equal(contract.summary.totalRoutes, 272);
  assert.equal(contract.summary.publicRoutes, 72);
  assert.equal(contract.summary.protectedRoutes, 200);
  assert.ok(contract.summary.mobileCriticalRoutes >= 200);
  assert.ok(contract.summary.totalDtos >= 26);

  const realtimeGw = contract.socketGateways.find((g) => g.namespace === '/realtime');
  assert.ok(realtimeGw, 'RealtimeGateway namespace /realtime must be extracted');
  assert.equal(realtimeGw.mobileCritical, true);

  const inboundNames = realtimeGw.inboundEvents.map((e) => e.event);
  assert.ok(inboundNames.includes('match:join'));
  assert.ok(inboundNames.includes('match:leave'));

  const outboundNames = realtimeGw.outboundEvents.map((e) => e.event);
  for (const requiredEvent of [
    'match:event',
    'match:comment',
    'match:score',
    'match:status',
    'match:clock',
    'notification:new',
  ]) {
    assert.ok(outboundNames.includes(requiredEvent), `Missing outbound Socket.IO event ${requiredEvent}`);
  }

  const loginRoute = contract.routes.find((r) => r.method === 'POST' && r.path === '/api/v1/auth/login');
  assert.ok(loginRoute);
  assert.equal(loginRoute.auth.access, 'public');
  assert.equal(loginRoute.request.bodyDto, 'LoginDto');
  assert.equal(loginRoute.mobileCritical, true);
});

test('F5-1: diffContracts detects route removal, auth drift, DTO field changes, and Socket.IO drift', () => {
  const baseline = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  assert.equal(diffContracts(baseline, baseline).length, 0);

  // 1. Remove a MOBILE-CRITICAL route
  const missingRoute = structuredClone(baseline);
  missingRoute.routes = missingRoute.routes.filter((r) => r.path !== '/api/v1/auth/me');
  const routeIssues = diffContracts(baseline, missingRoute);
  assert.equal(routeIssues.length, 1);
  assert.equal(routeIssues[0].severity, 'MOBILE-CRITICAL');
  assert.equal(routeIssues[0].category, 'route-removed');

  // 2. Modify DTO field
  const modifiedDto = structuredClone(baseline);
  modifiedDto.dtos[0].fields[0].optional = !modifiedDto.dtos[0].fields[0].optional;
  const dtoIssues = diffContracts(baseline, modifiedDto);
  assert.equal(dtoIssues.length, 1);
  assert.equal(dtoIssues[0].category, 'dto-changed');

  // 3. Remove a Socket.IO event
  const modifiedSocket = structuredClone(baseline);
  modifiedSocket.socketGateways[0].outboundEvents.pop();
  const socketIssues = diffContracts(baseline, modifiedSocket);
  assert.equal(socketIssues.length, 1);
  assert.equal(socketIssues[0].severity, 'MOBILE-CRITICAL');
});

test('F5-1: mobile impact ledger enforces matching CONTRACT-SNAPSHOT-SHA256 in 06-MOBILE-IMPACT-AND-FOLLOWUP.md', () => {
  const baseline = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  const sha = computeContractSha256(baseline);
  const ledgerMd = fs.readFileSync(LEDGER_PATH, 'utf8');

  assert.equal(verifyMobileImpactLedger(ledgerMd, sha).ok, true);
  assert.equal(verifyMobileImpactLedger(ledgerMd, '0'.repeat(64)).ok, false);
  assert.equal(verifyMobileImpactLedger('# Empty doc without ledger\n', sha).ok, false);
});

test('F5-1: CLI check fails RED on modified temp copy of backend/src and passes GREEN after revert', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'f5-1-contract-test-'));
  try {
    fs.cpSync(path.join(REPO_ROOT, 'backend', 'src'), tmpDir, { recursive: true });
    const authController = path.join(tmpDir, 'auth', 'auth.controller.ts');
    const original = fs.readFileSync(authController, 'utf8');

    // Mutate route path in temp copy (never touches real backend/)
    const mutated = original.replace("@Get('me')", "@Get('me-breaking-change')");
    assert.notEqual(mutated, original);
    fs.writeFileSync(authController, mutated, 'utf8');

    let failedAsExpected = false;
    try {
      execFileSync(process.execPath, [SCRIPT_PATH, '--check', `--backend-dir=${tmpDir}`], {
        stdio: 'pipe',
      });
    } catch (err) {
      failedAsExpected = err.status === 1;
      const stderr = String(err.stderr ?? '');
      assert.match(stderr, /MOBILE-CRITICAL/);
      assert.match(stderr, /\/api\/v1\/auth\/me/);
    }
    assert.equal(failedAsExpected, true, 'Contract check MUST exit non-zero on route drift');

    // Revert mutation in temp copy -> must pass GREEN
    fs.writeFileSync(authController, original, 'utf8');
    const output = execFileSync(
      process.execPath,
      [SCRIPT_PATH, '--check', `--backend-dir=${tmpDir}`],
      { encoding: 'utf8' },
    );
    assert.match(output, /^PASS: Backend API & Socket\.IO contract matches frozen snapshot/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
