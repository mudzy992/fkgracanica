# Status migracije (Vite → Next.js)

- **Datum zadnjeg ažuriranja:** 2026-11-29
- **Grana:** `arena/f193063e-fkgracanica` (bazni commit `270cc8537ad3fa7dc696abdc7a352503797b134a` na `main`; pushovano na `origin/arena/f193063e-fkgracanica`)
- **Trenutna faza:** `F6-A` — prema novoj korisničkoj odluci bez overridea i lockfile izmjene: dinamički browser socket import i browser-distribution alias uklanjaju klijentski ws iz SSR chunka, ali Nextov vlastiti `compiled/ws` ostaje u standalone; sigurnosni nalaz nije zatvoren bez punog dokaza. Audit 13 admin 404 ruta u `E2E-TRIAGE.md`; F6 nije zatvoren.
- **Paralelni F7-1:** izolovani CI [46981607407](https://github.com/mudzy992/fkgracanica/actions/runs/46981607407) izgradio je tačni produkcijski Dockerfile bez pusha: **296.609.907 bajtova** (~282,9 MiB), `USER node`; `/api/health` i stack health provjere su prošle, skener 1/1. Lokalni sandbox nema Docker. F6 nije zatvoren; F7-2–4 nisu započeti.
- **Posljednji dokazi:** profil seedovanog kluba real-backend [46982518780](https://github.com/mudzy992/fkgracanica/actions/runs/46982518780) 1/1 nakon ispravke pogrešnog API-ja; lokalizovani 404 lokalni RED/GREEN i CI [46983582940](https://github.com/mudzy992/fkgracanica/actions/runs/46983582940) 4/4 za novi 404 spec; language spec u istom runu 0/2 zbog dvosmislenog Sponsors lokatora; nakon ciljane ispravke [46984930870](https://github.com/mudzy992/fkgracanica/actions/runs/46984930870) 2/2 language padaju na konflikt premium default-off/enabled konfiguracija (vidi E2E-LANG-01). Sistemski token uspjeha lokalno izmjeren 3,18 → 9,03 dark i 4,53 → 6,53 light; ostali nalazi kontrasta su otvoreni. All-route axe [46979955425](https://github.com/mudzy992/fkgracanica/actions/runs/46979955425) nije prošao. Iscrpno u `E2E-TRIAGE.md`.
- **Novi ciljani axe:** [47156658522](https://github.com/mudzy992/fkgracanica/actions/runs/47156658522) je **0 passed / 1 failed**, 118/144 ruta-tema skenirano, preostalih 26 HTTP 404 na 13 nejasnih admin putanja. U odnosu na [47153937756](https://github.com/mudzy992/fkgracanica/actions/runs/47153937756) (100/148), korisnik je odobrio korekciju 11 dokazano pogrešnih putanja; svih 70 statusa ostalo je identično, 13 nerazjašnjenih ruta ostalo u testu. Rezultati obuhvataju nested-main ispravku, ali prethode posljednjim foreground tokenima i premium-on/off konfiguraciji. Detalji: `F6-ROUTE-PATH-AUDIT.md` i `E2E-TRIAGE.md`.
- **Sljedeći zadaci:** `09-BACKLOG-E2E.md`: preostali app/404/auth/axe/Writer, pet uzastopnih overflow runova, svi ISR datumi i integrisani socket mock; tek onda odobreni novi puni run. `F-SEC-010` je otvoren (3 high npm audit prijave u istom `ws` lancu); F6 security gate nije čist. Monri 46718449732 odbio lažni digest — nema dokaza backend prihvatanja.

## Metrike dovršenosti (formula: `03-ROUTE-PARITY-MATRIX.md`, `ADR-07`)

**Historijski auditirani presjek:** zadnji puni JSON je [46757027350](https://github.com/mudzy992/fkgracanica/actions/runs/46757027350), 28 passed / 11 failed / 0 flaky. Brojevi ispod su historijski i **ponderisani procenat je zastario** nakon dodatne korisnički naložene democije nerazriješenih admin redova; konačni sažetak sa novim punim JSON-om izračunava updater. Dva CI reda pokrivaju samo navedeni tok s mockiranim vanjskim Monri gatewayom. Ovo nije potvrda staginga.

- **Strogi CI E2E:** **`2 / 70 = 2,9%`**, oba ograničeni tokovi.
- **Strogi staging:** **`0 / 70 = 0,0%`** dokumentovano; staging checklist nije izvršen.
- **Mock-verifikovano:** **`18 / 70 = 25,7%`**.
- **Ponderisani napredak koda:** **`53,60 / 70 = 76,6%`**, zasebna informativna metrika.
- **Mobile & backend safety:** provjerava se `git diff --stat 270cc85 -- backend/ mobile/ frontend/`; samo E2E workflow je odobrena promjena u `.github/`.

Updater dodjeljuje samo CI nivo na osnovu punog JSON-a i auditiranog spec fajla/asercija iz matrice; prije pisanja poredi čitav Playwright inventar testova i projekata. Nije alat za staging promociju. Potreban je novi puni run nakon F6-A.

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

- **E2E paritet u toku:** istorijski [46598616977](https://github.com/mudzy992/fkgracanica/actions/runs/46598616977) **10/29/0**, zatim [46719791989](https://github.com/mudzy992/fkgracanica/actions/runs/46719791989) **25/13/1**, a posljednji puni [46757027350](https://github.com/mudzy992/fkgracanica/actions/runs/46757027350) **28/11/0** (passed/failed/flaky; bez skipova). Ranijih 15 promocija je naknadnim auditom ispravljeno na samo **2 ograničena CI toka**; vidi metrike iznad. Novi puni run još nije izvršen.
- **F6-1 zaštita seeda:** `seed.sh` sada poziva zajednički fail-closed validator prije svih npm/Prisma komandi, a `seed-e2e.mjs` ga poziva prije učitavanja Prisma klijenta. Odobreni su samo hostovi `localhost`, `127.0.0.1`, `e2e-postgres` i DB ime s `e2e`/`test`; query override parametri su zabranjeni. Testovi `seed-safety.test.mjs` potvrđuju odbijanje i 0 otvorenih konekcija za ispitane nesigurne URL-ove, kao i izostanak lozinki u izlazu. Ovo ne može zaštititi od administratora koji namenski proslijedi udaljenu produkcijsku bazu kroz lokalni tunel ili DNS alias; koristite izolovani runner i testnu bazu.
- `/mnt/user-data/outputs/` nije writable u ovom sandboxu (`Permission denied`); raniji verifikovani `.bundle` i `.patch` artefakti čuvani su u git-ignorisanoj putanji `migration-exports/` i nisu dio GitHub grane.
- Sve provjere koje zahtijevaju pravi staging backend, PostgreSQL, Monri sandbox, HTTPS fizičku kameru i headless Chromium objedinjene su u [`docs/migration/STAGING-CHECKLIST.md`](./STAGING-CHECKLIST.md).
