# Status migracije (Vite → Next.js)

- **Datum zadnjeg ažuriranja:** 2026-11-29
- **Grana:** `arena/f193063e-fkgracanica` (bazni commit `270cc8537ad3fa7dc696abdc7a352503797b134a` na `main`; pushovano na `origin/arena/f193063e-fkgracanica`)
- **Trenutna faza:** `F6` — `F6-0` **`U TOKU`**, blokiran nedostupnim E2E izvještajem i traceovima; korisnik je odobrio `GO F6`.
- **Zadnji završeni zadatak:** `F5-2` — Playwright E2E paket pripremljen i statički provjeren; stvarni E2E rezultati nisu dostupni u ovom workspaceu.
- **Sljedeći zadatak:** Pribaviti `results.json`, HTML izvještaj i traceove; popuniti [`E2E-TRIAGE.md`](./E2E-TRIAGE.md), izvršiti potrebne popravke i ponovne testove, a Matricu 03 ažurirati isključivo updaterom iz stvarnog izvještaja. Tek nakon `F6-0` slijede novi korisnički zadaci `F6-1` i `F6-2`; `F6-3` nakon stabilizacije `F6-0`.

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
| `F5-0` | `1ed598e` | `f5-0-hardening.{bundle,patch}` | `VERIFIKOVANO (mock)` |
| `F5-1` | `a55f89c` | `f5-1-api-contracts.{bundle,patch}` | `VERIFIKOVANO` |
| `F5-2` | *(slijedi u ovom commit-u)* | `f5-2-e2e-suite.{bundle,patch}` | `SPREMNO (statički verifikovano; rute ostaju VERIFIKOVANO (mock))` |

## Blokeri i napomene

- **`F6-0` u toku:** izolovani GitHub Actions runner je aktivan uz odobreni uski izuzetak za `.github/workflows/next-e2e.yml`. Greška u seedu popravljena je i stvarno ponovljena. [Treći puni run 46598616977](https://github.com/mudzy992/fkgracanica/actions/runs/46598616977): **10 passed, 29 failed, 0 flaky**; članov axe test prolazi desktop + mobile nakon RED → GREEN popravke. Monri test je ponovljen ali još pada; svi padovi su u `E2E-TRIAGE.md`. Updater nad izvornim JSON-om unaprijedio je **0 redova**; strogi % ostaje **0/70**. F6-1, F6-2 i F6-3 nisu završeni.
- **F6-1 sigurnosni rizik:** `scripts/e2e/seed.sh` koristi eventualni postojeći `DATABASE_URL` i pokreće migracije i backend seed prije zaštite u `seed-e2e.mjs`. Ne koristiti lokalni seed sa nepoznatim/produkcijskim URL-om; Actions job koristi fiksni izolovani testni URL. Potrebna je zaštita cijelog seed toka i testovi.
- `/mnt/user-data/outputs/` nije writable u ovom sandboxu (`Permission denied`); raniji verifikovani `.bundle` i `.patch` artefakti čuvani su u git-ignorisanoj putanji `migration-exports/` i nisu dio GitHub grane.
- Sve provjere koje zahtijevaju pravi staging backend, PostgreSQL, Monri sandbox, HTTPS fizičku kameru i headless Chromium objedinjene su u [`docs/migration/STAGING-CHECKLIST.md`](./STAGING-CHECKLIST.md).
