#!/usr/bin/env bash
set -euo pipefail

# F5-2 — Execute full Playwright E2E suite against the running E2E stack.
# Outputs HTML report, JSON results (for Matrix 03 updater), and traces on failure.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

export E2E_BASE_URL="${E2E_BASE_URL:-http://127.0.0.1:${E2E_NEXT_PORT:-4175}}"
export E2E_BACKEND_URL="${E2E_BACKEND_URL:-http://127.0.0.1:${E2E_BACKEND_PORT:-3000}}"
export E2E_PASSWORD="${E2E_PASSWORD:-E2ePassword123!}"
export E2E_MONRI_MERCHANT_KEY="${E2E_MONRI_MERCHANT_KEY:-e2e-monri-merchant-key-0123456789}"
export E2E_TICKET_QR="${E2E_TICKET_QR:-ticket_e2e00000000000000000000000000001}"

echo "[e2e/run] Checking that Next.js (${E2E_BASE_URL}) and Backend (${E2E_BACKEND_URL}) are reachable..."
curl -fsS "${E2E_BACKEND_URL}/api/v1/health" >/dev/null
curl -fsS "${E2E_BASE_URL}/o-klubu" >/dev/null

echo "[e2e/run] Running Playwright E2E suite..."
(cd frontend-next && npx playwright test -c playwright.config.ts "$@")

echo ""
echo "[e2e/run] Artifacts generated:"
echo "  HTML report:  frontend-next/playwright-report/index.html"
echo "  JSON report:  frontend-next/playwright-report/results.json"
echo "  Traces:       frontend-next/test-results/"
echo ""
echo "[e2e/run] Preview Matrix 03 status update from this run:"
echo "  node scripts/e2e/update-matrix-from-playwright.mjs --report=frontend-next/playwright-report/results.json --dry-run"
