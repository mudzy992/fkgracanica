#!/usr/bin/env bash
set -euo pipefail

# F5-2 — Start isolated E2E stack (PostgreSQL + Redis + NestJS backend + Next.js standalone)
# and run deterministic 6-role seed.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

export E2E_BACKEND_PORT="${E2E_BACKEND_PORT:-3000}"
export E2E_NEXT_PORT="${E2E_NEXT_PORT:-4175}"
export E2E_PREMIUM_PORT="${E2E_PREMIUM_PORT:-4176}"

echo "[e2e/up] Building and starting isolated stack (PostgreSQL + Redis + backend + Next.js + same-origin proxy)..."
DOCKER_BUILDKIT=1 docker compose -f docker-compose.e2e.yml up -d --build --wait

# Compose just built the production Next Dockerfile with synthetic public args.
# Record size/user without printing image config or runtime credentials.
next_image_id="$(docker compose -f docker-compose.e2e.yml images -q frontend-next)"
[[ -n "$next_image_id" ]] || { echo '[e2e/up] Next image not found' >&2; exit 1; }
next_size="$(docker image inspect --format '{{.Size}}' "$next_image_id")"
next_user="$(docker image inspect --format '{{.Config.User}}' "$next_image_id")"
[[ "$next_user" == 'node' ]] || { echo '[e2e/up] Next image is not configured for the non-root node user' >&2; exit 1; }
echo "[e2e/up] Production Next image built: size_bytes=${next_size}, user=${next_user}"

echo "[e2e/up] Verifying Next /api/health through the same-origin proxy..."
curl -fsS "http://127.0.0.1:${E2E_NEXT_PORT}/api/health" >/dev/null

echo "[e2e/up] Verifying independent premium flag configurations..."
off_status="$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:${E2E_NEXT_PORT}/premium")"
on_status="$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:${E2E_PREMIUM_PORT}/premium")"
[[ "$off_status" == '404' && "$on_status" == '200' ]] || { echo "[e2e/up] Premium flags unexpected: off=${off_status} on=${on_status}" >&2; exit 1; }

echo "[e2e/up] Verifying backend healthcheck..."
curl -fsS "http://127.0.0.1:${E2E_BACKEND_PORT}/api/v1/health" >/dev/null

echo "[e2e/up] Verifying Next.js through the same-origin proxy..."
curl -fsS "http://127.0.0.1:${E2E_NEXT_PORT}/o-klubu" >/dev/null

echo "[e2e/up] Verifying backend prefix and strip through the same proxy..."
curl -fsS "http://127.0.0.1:${E2E_NEXT_PORT}/backend/api/v1/health" >/dev/null

echo "[e2e/up] Verifying Socket.IO Engine.IO handshake through the same proxy..."
handshake="$(curl -fsS "http://127.0.0.1:${E2E_NEXT_PORT}/backend/socket.io/?EIO=4&transport=polling")"
if [[ "$handshake" != 0\{* || "$handshake" != *'"websocket"'* ]]; then
  echo "[e2e/up] Socket.IO proxy handshake failed or lacks websocket upgrade." >&2
  exit 1
fi
unset handshake

echo "[e2e/up] Seeding deterministic E2E fixtures..."
bash scripts/e2e/seed.sh

echo "[e2e/up] Stack UP and seeded:"
echo "  Backend:  http://127.0.0.1:${E2E_BACKEND_PORT}/api/v1/health"
echo "  Next.js:  http://127.0.0.1:${E2E_NEXT_PORT}"
echo "  Next.js premium-on: http://127.0.0.1:${E2E_PREMIUM_PORT}"
