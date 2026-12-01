# Status migracije (Vite → Next.js)

- **Datum zadnjeg ažuriranja:** 2026-11-29
- **Grana:** `arena/f193063e-fkgracanica` (bazni commit `270cc8537ad3fa7dc696abdc7a352503797b134a` na `main`; pushovano na `origin/arena/f193063e-fkgracanica`)
- **Trenutna faza:** `F6` — novi korisnički redoslijed: `F6-1` sigurnost seeda, `F6-2` Actions workflow, `F6-3` korijenski uzroci E2E padova.
- **Zadnji završeni zadatak:** `F6-1` sigurnosna zaštita seeda: shell i E2E seeder provjeravaju host/ime baze prije pristupa; testovi odbijanja bez otvaranja socket konekcije i bez ispisa lozinki prolaze; izolovani DB seed je uspješno izvršen u runovima 46704852519 i 46706881760.
- **Sljedeći zadatak:** F6-3 ciljano rješavanje preostalih grupa iz `E2E-TRIAGE.md`, uključujući realtime, Writer zabranu i druge padove. Puni run [46719791989](https://github.com/mudzy992/fkgracanica/actions/runs/46719791989): 25 passed / 13 failed / 1 flaky. Iskorišten je 1 od 5 punih runova. Mobile redar axe prošao je u 46711652983; Monri suite 4/4 u 46718449732, uz odbijanje lažnog digesta na stvarnoj neplaćenoj narudžbi. Komentator RBAC prošao u 46724334403 i članski redirect u 46726420739; ti ciljani runovi imaju druge padove. Nije dokazan backend sigurnosni nalaz.

## Metrike dovršenosti (formula: `03-ROUTE-PARITY-MATRIX.md`, `ADR-07`)

**UPOZORENJE:** Sljedeće su historijske automatske brojke, ne auditovani strogi CI ni staging procenat. Novozatraženi audit sadržaja 15 ruta i razdvajanje CI/staging statusa još nisu završeni; nema dokumentovanog završenog staging checklist-a. Ne tumačiti 15/70 kao dokaz staging verifikacije.

- **Historijski tagirani E2E rezultat (`VERIFIKOVANO (staging/E2E) / 70`):** **`21,4%`** (`15 / 70`), podložno auditu.
- **Mock-verifikovano:** **`25,7%`** (`18 / 70`).
- **Ponderisani napredak koda:** **`81,2%`** (`56,85 / 70` — 15 E2E, 18 mock, 31 implementirano, 6 u toku). Izračun iz matrice ažurirane isključivo skriptom nad punim runom 46719791989; provjera se oslanja na route tagove i eksplicitnu putanju iz axe poruke.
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

- **E2E paritet u toku:** prije [46598616977](https://github.com/mudzy992/fkgracanica/actions/runs/46598616977) **10 passed / 29 failed / 0 flaky**, sada [46719791989](https://github.com/mudzy992/fkgracanica/actions/runs/46719791989) **25 passed / 13 failed / 1 flaky**, bez preskočenih testova. Matrica je ažurirana samo iz JSON-a punog runa: 15/70, nakon RED → GREEN zaštite updatera da ne promovira `/` uprkos eksplicitnom axe padu niti višestruke mape na osnovu samo jedne rute. Izvještaj se oslanja na označene rute; neki neoznačeni testovi i dalje zahtijevaju ručni triage.
- **F6-1 zaštita seeda:** `seed.sh` sada poziva zajednički fail-closed validator prije svih npm/Prisma komandi, a `seed-e2e.mjs` ga poziva prije učitavanja Prisma klijenta. Odobreni su samo hostovi `localhost`, `127.0.0.1`, `e2e-postgres` i DB ime s `e2e`/`test`; query override parametri su zabranjeni. Testovi `seed-safety.test.mjs` potvrđuju odbijanje i 0 otvorenih konekcija za ispitane nesigurne URL-ove, kao i izostanak lozinki u izlazu. Ovo ne može zaštititi od administratora koji namenski proslijedi udaljenu produkcijsku bazu kroz lokalni tunel ili DNS alias; koristite izolovani runner i testnu bazu.
- `/mnt/user-data/outputs/` nije writable u ovom sandboxu (`Permission denied`); raniji verifikovani `.bundle` i `.patch` artefakti čuvani su u git-ignorisanoj putanji `migration-exports/` i nisu dio GitHub grane.
- Sve provjere koje zahtijevaju pravi staging backend, PostgreSQL, Monri sandbox, HTTPS fizičku kameru i headless Chromium objedinjene su u [`docs/migration/STAGING-CHECKLIST.md`](./STAGING-CHECKLIST.md).
