# Status migracije (Vite → Next.js)

- **Datum zadnjeg ažuriranja:** 2026-12-05
- **Grana:** `arena/00df26dc-fkgracanica`, baza `d3f9013ba6be2ce98f18d5b0c184f63cf048ade9`.
- **A2/A3:** `U TOKU`. Vite aplikacijski kod uklonjen je na ovoj grani, ali neizmijenjeni `frontend/package.json` ostaje zbog root lockfilea (MOB-09). Next-only Compose i CI izmjene su pripremljene, bez potvrde staginga ili cutovera; Docker runtime lokalno nije dostupan. Tiptap suspect ostaje otvoren.
- **Najnoviji gate:** [CI 47584641570](https://github.com/mudzy992/fkgracanica/actions/runs/47584641570) uspješan, uključujući build bez backenda, render/error/recovery test, oba Docker builda i backend E2E; npm audit je informativan. Puni Next E2E [47584641576](https://github.com/mudzy992/fkgracanica/actions/runs/47584641576): 46 expected, 3 unexpected, 2 flaky, 0 skipped. Updater iz punog JSON-a: CI 0/70, staging 0/70, mock 18/70, bez promocija. Javni core i missing-detail testovi prošli u izolovanom CI, ali stvarni Coolify i staging nisu potvrđeni; admin poliranje nije započeto. Detalji i ograničenja logiranja su u `E2E-TRIAGE.md`.
- **Trenutna faza:** F6 administrativno ZATVOREN prema odluci vlasnika i kriterijima iteracije; F7-2–4 su pripremljeni, staging i deploy nisu izvršeni. Otvoreni bugovi i rizici ostaju u backlogu; zatvaranje F6 nije GO za produkciju.
- **Paralelni F7-1:** izolovani CI [46981607407](https://github.com/mudzy992/fkgracanica/actions/runs/46981607407) izgradio je tačni produkcijski Dockerfile bez pusha: **296.609.907 bajtova** (~282,9 MiB), `USER node`; `/api/health` i stack health provjere su prošle, skener 1/1. Lokalni sandbox nema Docker. F7-2–4 su sada pripremljeni, ali nisu provjereni u Docker/staging okruženju.
- **Posljednji dokazi:** profil seedovanog kluba real-backend [46982518780](https://github.com/mudzy992/fkgracanica/actions/runs/46982518780) 1/1 nakon ispravke pogrešnog API-ja; lokalizovani 404 lokalni RED/GREEN i CI [46983582940](https://github.com/mudzy992/fkgracanica/actions/runs/46983582940) 4/4 za novi 404 spec; language spec u istom runu 0/2 zbog dvosmislenog Sponsors lokatora; nakon ciljane ispravke [46984930870](https://github.com/mudzy992/fkgracanica/actions/runs/46984930870) 2/2 language padaju na konflikt premium default-off/enabled konfiguracija (vidi E2E-LANG-01). Sistemski token uspjeha lokalno izmjeren 3,18 → 9,03 dark i 4,53 → 6,53 light; ostali nalazi kontrasta su otvoreni. All-route axe [46979955425](https://github.com/mudzy992/fkgracanica/actions/runs/46979955425) nije prošao. Iscrpno u `E2E-TRIAGE.md`.
- **Raniji ciljani axe (historijski):** [47156658522](https://github.com/mudzy992/fkgracanica/actions/runs/47156658522) je **0 passed / 1 failed**, 118/144 ruta-tema skenirano, preostalih 26 HTTP 404 na 13 nejasnih admin putanja. U odnosu na [47153937756](https://github.com/mudzy992/fkgracanica/actions/runs/47153937756) (100/148), korisnik je odobrio korekciju 11 dokazano pogrešnih putanja; svih 70 statusa ostalo je identično, 13 nerazjašnjenih ruta ostalo u testu. Rezultati obuhvataju nested-main ispravku, ali prethode posljednjim foreground tokenima i premium-on/off konfiguraciji. Detalji: `F6-ROUTE-PATH-AUDIT.md` i `E2E-TRIAGE.md`.
- **Sljedeći zadaci:** `09-BACKLOG-E2E.md`: preostali app/404/auth/axe i Writer suspect; overflow/auth-axe provjera na stagingu, svi ISR datumi i integrisani socket mock. `F-SEC-010` je prihvaćen pod uslovima RISK-02; primjena proxy mitigacije i staging provjera ostaju obavezne. Monri 46718449732 odbio lažni digest — nema dokaza backend prihvatanja.

## Metrike dovršenosti (formula: `03-ROUTE-PARITY-MATRIX.md`, `ADR-07`)

**Historijski auditirani presjek prije najnovijeg runa:** tadašnji puni JSON je [46757027350](https://github.com/mudzy992/fkgracanica/actions/runs/46757027350), 28 passed / 11 failed / 0 flaky. Brojevi ispod su historijski i **ponderisani procenat je zastario** nakon dodatne korisnički naložene democije nerazriješenih admin redova; a novi sažetak izračunat je updaterom iz 47175826630 (vidi niže). Dva CI reda pokrivaju samo navedeni tok s mockiranim vanjskim Monri gatewayom. Ovo nije potvrda staginga.

- **Strogi CI E2E:** **`2 / 70 = 2,9%`**, oba ograničeni tokovi.
- **Strogi staging:** **`0 / 70 = 0,0%`** dokumentovano; staging checklist nije izvršen.
- **Mock-verifikovano:** **`18 / 70 = 25,7%`**.
- **Ponderisani napredak koda:** **`53,60 / 70 = 76,6%`**, zasebna informativna metrika.
- **Mobile & backend safety:** provjerava se `git diff --stat 270cc85 -- backend/ mobile/ frontend/`; samo E2E workflow je odobrena promjena u `.github/`.

Updater dodjeljuje samo CI nivo na osnovu punog JSON-a i auditiranog spec fajla/asercija iz matrice; prije pisanja poredi čitav Playwright inventar testova i projekata. Nije alat za staging promociju. Najnoviji puni run i trenutni sažetak su niže.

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

- **E2E paritet u toku:** istorijski [46598616977](https://github.com/mudzy992/fkgracanica/actions/runs/46598616977) **10/29/0**, zatim [46719791989](https://github.com/mudzy992/fkgracanica/actions/runs/46719791989) **25/13/1**, a prethodni puni [46757027350](https://github.com/mudzy992/fkgracanica/actions/runs/46757027350) **28/11/0** (passed/failed/flaky; bez skipova). Ranijih 15 promocija je naknadnim auditom ispravljeno na samo **2 ograničena CI toka**; vidi metrike iznad. Novi puni run je 47175826630 (vidi niže).
- **F6-1 zaštita seeda:** `seed.sh` sada poziva zajednički fail-closed validator prije svih npm/Prisma komandi, a `seed-e2e.mjs` ga poziva prije učitavanja Prisma klijenta. Odobreni su samo hostovi `localhost`, `127.0.0.1`, `e2e-postgres` i DB ime s `e2e`/`test`; query override parametri su zabranjeni. Testovi `seed-safety.test.mjs` potvrđuju odbijanje i 0 otvorenih konekcija za ispitane nesigurne URL-ove, kao i izostanak lozinki u izlazu. Ovo ne može zaštititi od administratora koji namenski proslijedi udaljenu produkcijsku bazu kroz lokalni tunel ili DNS alias; koristite izolovani runner i testnu bazu.
- `/mnt/user-data/outputs/` nije writable u ovom sandboxu (`Permission denied`); raniji verifikovani `.bundle` i `.patch` artefakti čuvani su u git-ignorisanoj putanji `migration-exports/` i nisu dio GitHub grane.
- Sve provjere koje zahtijevaju pravi staging backend, PostgreSQL, Monri sandbox, HTTPS fizičku kameru i headless Chromium objedinjene su u [`docs/migration/STAGING-CHECKLIST.md`](./STAGING-CHECKLIST.md).

### Historijski puni dokaz nakon audita

- [47175826630](https://github.com/mudzy992/fkgracanica/actions/runs/47175826630) na `a98fd54e`: **37 passed / 10 failed / 4 flaky / 0 skipped**; prethodni puni [46757027350](https://github.com/mudzy992/fkgracanica/actions/runs/46757027350) **28 / 11 / 0 / 0**. Ukupni broj projekt-testova narastao s 39 na 51. Puni JSON hash i triage u `E2E-TRIAGE.md`.
- Matricu je ažurirao isključivo updater iz ovog punog JSON-a: **strict CI 2/70 = 2,9%**, **staging 0/70 = 0%**, mock 18/70, ponderisano 47,70/70 = 68,1%. Nula novih promocija. Raniji ponderisani sažetak iznad je historijski.
- Ciljani [47174795197](https://github.com/mudzy992/fkgracanica/actions/runs/47174795197): realtime, premium isolation i language **9/9 passed**, bez flaky. Ne zamjenjuje puni dokaz.
- F6 ostaje **OTVOREN**: 10 padova, 4 flaky, 11 admin 404 u obje teme i zasebni Next `compiled/ws`. F7-2–4 nisu započeti jer su uslovljeni zatvaranjem F6; F8 nije započet.

### Historijska iteracija nakon 47175826630 — tadašnje stanje

- Puni [47395405640](https://github.com/mudzy992/fkgracanica/actions/runs/47395405640), `05ea9a6f`: **43 passed / 8 failed / 0 flaky / 0 skipped**, prije toga **37 / 10 / 4 / 0**. Svi aktuelni padovi imaju ID u `09-BACKLOG-E2E.md` i dokaz/hipotezu, bez pripisivanja nedokazanog uzroka aplikaciji.
- Updater isključivo iz punog JSON-a: strict CI **2/70 = 2,9%**, staging **0/70 = 0%**, mock **18/70 = 25,7%**, ponderisano **47,70/70 = 68,1%**; 0 novih promocija. Historijski sažeci iznad nisu posljednji run.
- Language locator race: [47394025319](https://github.com/mudzy992/fkgracanica/actions/runs/47394025319) **20/20** u pet ponavljanja bez retryja. Overflow desktop/mobile i komentator RBAC: `E2E-15-A/B/C`, pet uzastopnih prolaza nakon popravke nedostaje.
- **Tada** F6 još nije bio administrativno zatvoren; završna odluka i novi puni run su niže.

### Konačna administrativna odluka F6 i F7-2–4

- **F6 ZATVOREN administrativno**, prema izričitom kriteriju vlasnika: Tiptap 5/5 sa direktnim tipkanjem i provjerom stvarnog spremljenog H2/mobile parsera, uz nerazriješeni `APP-BUG-SUSPECT`; dokumentovani dokazi i prihvaćeni `RISK-01`/`RISK-02` (nisu potvrda da je ws zakrpljen); svi preostali padovi ID/hipoteza u backlogu; matrica ažurirana samo updaterom iz punog JSON-a. Ovo **ne zatvara bugove, staging kontrole ni produkcijski GO**.
- Posljednji i jedini puni run ove iteracije [47428336880](https://github.com/mudzy992/fkgracanica/actions/runs/47428336880), `e06b093b`: **45 expected / 4 unexpected / 2 flaky / 0 skipped** (51 test-projekt). Writer prošao; 4 pada i 2 flaky razloženi su u `09-BACKLOG-E2E.md`. JSON SHA-256 `be78c1c4cfba6cbada04380fa46fe09bcdee09edf01de6400a53df45f01775f8` iz 38 numerisanih anotacija; kompletan inventar provjeren updaterom.
- Strogi nivoi: CI **0/70 = 0,0%**, staging **0/70 = 0,0%**, mock **18/70 = 25,7%**, ponderisani samo informativno **47,20/70 = 67,4%**; updater demovirao 2 i promovisao 0. Razlog: nepovoljan/flake status povezanih označenih ruta ili nedovoljan audit dokaz; nema ručnih promocija.
 - **F7 ingress:** Coolify koristi zasebne frontend i backend domene; konfiguracija, XFF i staging nisu potvrđeni. STOP prije cutovera.


### Korekcija dvije produkcijske domene — lokalni presjek

- Protivnički klub s formom: RED HTTP 500 (`Event handlers cannot be passed to Client Component props`) → GREEN HTTP 200 uz mock backend i produkcijski Next build; dodan je i Playwright test sa stvarnim seedovanim protivnikom. Guard za JSX događaje bez `use client` obuhvata `app/` i `components/`; jedini nađeni slučaj je popravljen.
- Realtime test: RED različiti produkcijski origin → GREEN konfigurirana HTTPS domena i E2E relative režim, uz negativne testove. Lokalni Next testovi 253/253, lint i typecheck prolaze (dva postojeća a11y lint upozorenja).
- Docker nije dostupan lokalno; deployment, javni health, CORS, Socket.IO i realni mobilni smoke nisu potvrđeni. Backend SEO koristi `API_PUBLIC_URL` i kao site origin; dva odvojena hosta mogu zahtijevati zasebnu backend ispravku — obavezna staging provjera prije GO (vidi checklistu).
