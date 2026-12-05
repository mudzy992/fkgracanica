#!/usr/bin/env bash
set -uo pipefail
# Run from a clean checkout. The backend image uses npm ci, then npm prune in
# its NODE_ENV=production runner, rather than npm ci --omit=dev.
out="$1"; tools="$2"; mkdir -p "$out"; out="$(cd "$out" && pwd)"
inventory() { node "$tools/inventory-installed.mjs" > "$out/$1.json"; }
run_and_save() { local name="$1"; shift; "$@" > "$out/$name.log" 2>&1; local rc=$?; echo "$rc" > "$out/$name.status"; echo "$name exit=$rc"; return 0; }
npx --yes npm@11 ci --legacy-peer-deps --no-audit --no-fund > "$out/backend-ci-install.log" 2>&1
rc=$?; echo "$rc" > "$out/backend-ci-install.status"; echo "backend-ci-install exit=$rc"
if [ "$rc" -eq 0 ]; then
  inventory backend-ci
  run_and_save mobile-test npm run test -w mobile
  run_and_save mobile-coverage npm run test:coverage -w mobile
  NODE_ENV=production npm prune --omit=dev > "$out/backend-prune.log" 2>&1
  rc=$?; echo "$rc" > "$out/backend-prune.status"; echo "backend-prune exit=$rc"
  if [ "$rc" -eq 0 ]; then inventory backend-prod; fi
fi
# EAS configuration does not declare its command or npm version. These are
# explicitly labelled npm-ci approximations from the mobile app directory;
# EAS logs are required to prove the cloud builder's actual flags and version.
for mode in prod dev; do
  if [ "$mode" = prod ]; then env_value=production; else env_value=development; fi
  (cd mobile && NODE_ENV="$env_value" npm ci --no-audit --no-fund) > "$out/mobile-eas-$mode-install.log" 2>&1
  rc=$?; echo "$rc" > "$out/mobile-eas-$mode-install.status"; echo "mobile-eas-$mode-install exit=$rc"
  if [ "$rc" -eq 0 ]; then inventory "mobile-eas-$mode"; fi
done
