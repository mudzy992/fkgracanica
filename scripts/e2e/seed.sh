#!/usr/bin/env bash
# Never echo expanded credentials, even when invoked with bash -x.
set +x
set -euo pipefail

# F5-2 — Seed deterministic E2E fixtures into the isolated PostgreSQL DB.
# Runs backend's own RBAC + demo seed first, then adds all 6 role users,
# Monri test config, LIVE match, active membership card, and Redar test QR ticket.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

export E2E_DB_USER="${E2E_DB_USER:-fk_e2e}"
export E2E_DB_PASSWORD="${E2E_DB_PASSWORD:-fk_e2e_pass}"
export E2E_DB_NAME="${E2E_DB_NAME:-fkgracanica_e2e}"
export E2E_DB_PORT="${E2E_DB_PORT:-5433}"

export DATABASE_URL="${DATABASE_URL:-postgresql://${E2E_DB_USER}:${E2E_DB_PASSWORD}@127.0.0.1:${E2E_DB_PORT}/${E2E_DB_NAME}?schema=public}"
export ADMIN_EMAIL="${E2E_ADMIN_EMAIL:-admin@e2e.fkgracanica.test}"
export ADMIN_PASSWORD="${E2E_PASSWORD:-E2ePassword123!}"
export ADMIN_RESET_PASSWORD=1
export SEED_DEMO=1
export ALLOW_E2E_SEED=1

# This check must happen before npm, Prisma, the backend seed, or any DB access.
node scripts/e2e/assert-safe-database.mjs

# These tools can echo connection strings or credentials on failures. Suppress
# their output entirely; report only which operation failed, never its values.
run_private() {
  local description="$1"
  shift
  if ! "$@" >/dev/null 2>&1; then
    echo "[e2e/seed] ${description} failed (details suppressed to protect credentials)." >&2
    return 1
  fi
}

echo "[e2e/seed] Ensuring Prisma client is generated..."
run_private 'Prisma client generation' npm run db:generate

echo "[e2e/seed] Applying Prisma migrations to the isolated E2E database..."
run_private 'Prisma migrations' bash -c 'cd backend && npx prisma migrate deploy'

echo "[e2e/seed] Running backend baseline RBAC + demo seed (SEED_DEMO=1)..."
run_private 'Backend seed' npm run db:seed

echo "[e2e/seed] Seeding deterministic E2E fixtures..."
run_private 'E2E fixture seed' node scripts/e2e/seed-e2e.mjs

echo "[e2e/seed] E2E database ready."
