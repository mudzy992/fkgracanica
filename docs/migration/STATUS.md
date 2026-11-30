# Status migracije (Vite → Next.js)

- **Datum zadnjeg ažuriranja:** 2026-11-29
- **Grana:** `arena/f193063e-fkgracanica` (bazni commit `270cc8537ad3fa7dc696abdc7a352503797b134a` na `main`; pushovano na `origin/arena/f193063e-fkgracanica`)
- **Trenutna faza:** **`F4` ZAVRŠENA (`F4-0`–`F4-6` — svih 6 role dashboarda `VERIFIKOVANO (mock)`)** — ZAUSTAVLJENO prije `F5`, čeka `GO F5`
- **Zadnji završeni zadatak:** `F4-6` — Segment 6: Članski portal `/moj-racun` (`Q4`), auto-redirect iz `/prijava` i `/admin`, QR kartica i plaćene ulaznice, IDOR `403`/`404` dokaz (`test:f4-6` 6/6 PASS) + konsolidovan `docs/migration/STAGING-CHECKLIST.md`
- **Sljedeći zadatak:** `F5-1` (Automatska zaštita zamrznutog backend API & Socket.IO ugovora) i `F5-2` (Playwright E2E paket na stagingu) — tek nakon eksplicitnog odobrenja **`GO F5`**

## Metrike dovršenosti (formula: `03-ROUTE-PARITY-MATRIX.md`, `ADR-07`)

- **Strogi procenat dovršenosti (`VERIFIKOVANO (staging/E2E) / 70`):** **`0,0%`** (`0 / 70`) — strogo po `ADR-07`; prelazi u `>0%` tek nakon stvarne staging/browser E2E potvrde (`docs/migration/STAGING-CHECKLIST.md` + `F5`).
- **Mock-verifikovano (`VERIFIKOVANO (mock) / 70`):** **`31,4%`** (`22 / 70` Vite ruta: `12 / 27 = 44,4%` javnih + `10 / 43 = 23,3%` admin; dodatno Next-only `/moj-racun`, `/api/health`, `Q1` feature-flagovi `VERIFIKOVANO (mock)`)
- **Ponderisani napredak koda:** **`76,7%`** (`53,70 / 70` — 0 `VERIFIKOVANO (staging/E2E)`, 22 `VERIFIKOVANO (mock)`, 42 `IMPLEMENTIRANO (neverifikovano)`, 6 `U TOKU`, 0 `NIJE POČETO`)
- **Mobile & backend safety:** `git diff --stat 270cc85..HEAD -- backend/ mobile/ frontend/` = **0 izmijenjenih fajlova**.

## Evidencija commit-ova i eksporta na grani `arena/f193063e-fkgracanica`

*(Napomena o okruženju: `/mnt/user-data/outputs/` ne postoji u ovom sandboxu i `/mnt` je `drwxr-xr-x root:root` → `Permission denied`. Svi git bundle-ovi i patch-evi po zadatku eksportovani su i verifikovani u git-ignorisanoj putanji `migration-exports/` unutar repozitorija.)*

| Zadatak | Commit | Eksport (`migration-exports/`) | Status |
|---|---|---|---|
| `F0`–`F3` (restaurirani snapshot) | `f1a9f3a` | — | `VERIFIKOVANO (mock)` |
| `F4-0` | `74e34ad` | `f4-0-rbac-shell.{bundle,patch}` | `VERIFIKOVANO (mock)` |
| `F4-1` | `99b429b` | `f4-1-admin-dashboard.{bundle,patch}` | `VERIFIKOVANO (mock)` |
| `F4-2` | `c0f68b8` | `f4-2-moderator-dashboard.{bundle,patch}` | `VERIFIKOVANO (mock)` |
| `F4-3` | `16d909e` | `f4-3-writer-dashboard.{bundle,patch}` | `VERIFIKOVANO (mock)` |
| `F4-4` | `048570e` | `f4-4-commentator-dashboard.{bundle,patch}` | `VERIFIKOVANO (mock)` |
| `F4-5` | `5f850c7` | `f4-5-redar-scanner.{bundle,patch}` | `VERIFIKOVANO (mock)` |
| `F4-6` | `ef78f76` | `f4-6-member-portal.{bundle,patch}` | `VERIFIKOVANO (mock)` |

## Blokeri i napomene

- **Nema otvorenih blokera za ulazak u `F5`.**
- `/mnt/user-data/outputs/` nije writable u ovom sandboxu (`Permission denied`); svi verifikovani `.bundle` i `.patch` artefakti nalaze se u `migration-exports/`.
- Sve provjere koje zahtijevaju pravi staging backend, PostgreSQL, Monri sandbox, HTTPS fizičku kameru i headless Chromium objedinjene su u [`docs/migration/STAGING-CHECKLIST.md`](./STAGING-CHECKLIST.md).
