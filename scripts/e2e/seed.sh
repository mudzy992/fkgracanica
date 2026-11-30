#!/usr/bin/env bash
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

echo "[e2e/seed] Ensuring Prisma client is generated..."
npm run db:generate >/dev/null

echo "[e2e/seed] Applying Prisma migrations to E2E PostgreSQL (port ${E2E_DB_PORT})..."
(cd backend && npx prisma migrate deploy)

echo "[e2e/seed] Running backend baseline RBAC + demo seed (SEED_DEMO=1)..."
npm run db:seed

echo "[e2e/seed] Seeding deterministic 6-role E2E users, Monri test settings, LIVE match & Redar ticket..."
node scripts/e2e/seed-e2e.mjs

echo "[e2e/seed] E2E database ready."
