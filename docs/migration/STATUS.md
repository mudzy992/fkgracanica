# Status migracije (Vite → Next.js)

- **Datum zadnjeg ažuriranja:** 2026-11-29
- **Grana:** `arena/f193063e-fkgracanica` (bazni commit `270cc8537ad3fa7dc696abdc7a352503797b134a` na `main`; pushovano na `origin/arena/f193063e-fkgracanica`)
- **Trenutna faza:** `F6` — novi korisnički redoslijed: `F6-1` sigurnost seeda, `F6-2` Actions workflow, `F6-3` korijenski uzroci E2E padova.
- **Zadnji završeni zadatak:** `F6-1` sigurnosna zaštita seeda: shell i E2E seeder provjeravaju host/ime baze prije pristupa; testovi odbijanja bez otvaranja socket konekcije i bez ispisa lozinki prolaze; izolovani DB seed je uspješno izvršen u runovima 46704852519 i 46706881760.
- **Sljedeći zadatak:** F6-3 puni run, matrica iz njegovog izvještaja i grupisanje preostalih padova. Mobile redar axe je prošao u [46711652983](https://github.com/mudzy992/fkgracanica/actions/runs/46711652983); Monri suite je 4/4 prošao u [46718449732](https://github.com/mudzy992/fkgracanica/actions/runs/46718449732), uključujući odbijanje lažnog digesta na stvarnoj neplaćenoj narudžbi. Nije dokazan backend sigurnosni nalaz. `workflow_dispatch` radi; validirani `E2E-SPEC` trailer je fallback.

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

- **E2E paritet u toku:** [puni run 46598616977](https://github.com/mudzy992/fkgracanica/actions/runs/46598616977): **10 passed, 29 failed, 0 flaky**. Session BFF (`13aeeba9`) lokalno RED → GREEN; [ciljani run 46706881760](https://github.com/mudzy992/fkgracanica/actions/runs/46706881760) odabranih 6 specifikacija: **22 passed, 12 failed, 0 flaky**. U odnosu na prethodni puni run, 15 prethodno palih odabranih testova sada prolazi; 11 i dalje pada, a 1 prethodno prolazni mobile axe sada pada. Još 3 prethodno pala testa nisu bila u tom izboru (2 language ponovo pala u runu 46704852519, Tiptap nije ponovljen). Ovo nije novi ukupni rezultat punog paketa. Updater nad posljednjim punim JSON-om unaprijedio je 0 redova; strogi % ostaje 0/70. Dry-run updatera na ciljanim podacima predlaže 21 promociju, uključujući `/` uprkos padu axe testa bez route taga; **nije upisan** jer nije siguran dokaz pune pokrivenosti.
- **F6-1 zaštita seeda:** `seed.sh` sada poziva zajednički fail-closed validator prije svih npm/Prisma komandi, a `seed-e2e.mjs` ga poziva prije učitavanja Prisma klijenta. Odobreni su samo hostovi `localhost`, `127.0.0.1`, `e2e-postgres` i DB ime s `e2e`/`test`; query override parametri su zabranjeni. Testovi `seed-safety.test.mjs` potvrđuju odbijanje i 0 otvorenih konekcija za ispitane nesigurne URL-ove, kao i izostanak lozinki u izlazu. Ovo ne može zaštititi od administratora koji namenski proslijedi udaljenu produkcijsku bazu kroz lokalni tunel ili DNS alias; koristite izolovani runner i testnu bazu.
- `/mnt/user-data/outputs/` nije writable u ovom sandboxu (`Permission denied`); raniji verifikovani `.bundle` i `.patch` artefakti čuvani su u git-ignorisanoj putanji `migration-exports/` i nisu dio GitHub grane.
- Sve provjere koje zahtijevaju pravi staging backend, PostgreSQL, Monri sandbox, HTTPS fizičku kameru i headless Chromium objedinjene su u [`docs/migration/STAGING-CHECKLIST.md`](./STAGING-CHECKLIST.md).
