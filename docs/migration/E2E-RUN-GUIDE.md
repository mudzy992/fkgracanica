# F5-2 — Uputstvo za pokretanje Playwright E2E paketa (`E2E-RUN-GUIDE`)

**Datum:** 2026-11-29  
**Status paketa:** `SPREMNO ZA IZVRŠAVANJE (statički verifikovano: eslint PASS, tsc --noEmit PASS, playwright test --list 39 testova u 8 fajlova PASS)`  
**Status ruta u Matrici 03:** Sve rute ostaju **`VERIFIKOVANO (mock)`** (`Strogi % = 0,0%`, `0/70`) dok se ovaj paket stvarno ne izvrši u okruženju sa Chromiumom i rezultati ne vrate.

---

## GitHub Actions — izolovani E2E (F6-0)

`.github/workflows/next-e2e.yml` pokreće puni Next.js Playwright paket na GitHub-hosted Ubuntu runneru nakon push-a na aktivnu migracijsku granu. Koristi poseban Compose projekt po runu, PostgreSQL u `tmpfs`, Redis, backend i Next standalone sa sintetičkim testnim podacima, bez produkcijskih GitHub tajni; na kraju radi `down --volumes`. Svaki run čuva `next-e2e-<run-id>-<attempt>` artefakt s JSON/HTML izvještajem, traceovima i logovima **3 dana**, uključujući pri padu. Artefakti i anotacije mogu biti vidljivi onima koji imaju pristup Actions runu; nikada ne koristiti produkcijske podatke u ovom workflowu.

Primjer pregleda i preuzimanja:
```bash
gh run view 46598616977
gh run download 46598616977 --name next-e2e-46598616977-1 --dir ./e2e-artifacts-download
```

### Pregled sigurnosti workflowa i ciljani runovi (F6-2)

- Minimalna dozvola `contents: read`; nema `pull_request_target` ni produkcijskih GitHub secrets. Akcije su pinovane na verziju `@v4`, checkout ne zadržava token. `concurrency` ograničava runove po grani, uz `cancel-in-progress: true`. Okidači su samo `push` na `arena/f193063e-fkgracanica` i `workflow_dispatch`.
- `workflow_dispatch` prihvata `spec` (prazno = cijeli paket; u suprotnom jedan ili više postojećih naziva `*.spec.ts`, odvojenih zarezom). Nema shell interpolacije unosa; resolver odbija nepoznate fajlove, opcije, putanje, globs i duplikate:
  ```bash
  gh workflow run next-e2e.yml --ref arena/f193063e-fkgracanica -f spec=language.spec.ts,public-flows.spec.ts
  ```
- **Provjereno:** `workflow_dispatch` sa `spec=language.spec.ts` stvarno je pokrenuo [run 46704852519](https://github.com/mudzy992/fkgracanica/actions/runs/46704852519) na migracijskoj grani (2 passed / 2 failed), iako provjera putanje na `main` nije pronašla ovaj workflow. Ako dispatch ikada nije dostupan, ciljani run se može pokrenuti pushom commita na migracijsku granu s validiranim trailerom `E2E-SPEC: language.spec.ts,public-flows.spec.ts`. Push bez trailera pokreće cijeli paket. Trailer mora biti zaseban red commit poruke; rezultat je također izolovani GitHub Actions run.
- JSON/HTML/traceovi i logovi se uploaduju i na padu, **retencija 3 dana**. Ako sandbox ne može pristupiti GitHub blob hostu, originalni JSON je dostupan i kao gzip/base64 segmenti `E2E-REPORT-<n>-OF-<total>` u check anotacijama; složiti po broju i dekodirati prije upotrebe. **Ne tretirati listanje testova niti `flaky` kao dokaz prolaza rute.** Ciljani izvještaj ne pokriva ostale specove; ne unapređivati Matricu 03 na osnovu nepotpunog skupa tagiranih testova. Pogledati [`E2E-TRIAGE.md`](./E2E-TRIAGE.md) za rezultate.

---

## 1. Verifikacija baze podataka (PostgreSQL vs zastarjeli MySQL navodi)

Provjerom stvarnog koda backenda potvrđeno je:
- **Aktivna baza:** **PostgreSQL** (`backend/prisma/schema.prisma` → `provider = "postgresql"`, `backend/prisma.config.ts`, `backend/package.json` → `@prisma/adapter-pg` + `Prisma 7.8.0`, `docker-compose.yml` → `DB_PROVIDER: postgresql`, `README.md`).
- **MySQL / MariaDB:** Penzionisan i uklonjen iz zavisnosti (sačuvan isključivo kao neaktivni istorijski backup u `backend/prisma-mysql-backup/` i arhiviranim dokumentima `docs/archive/legacy/`).
- Zato `docker-compose.e2e.yml` podiže **`postgres:16-alpine`** + **`redis:7-alpine`** + stvarni NestJS **`backend`** (`backend/Dockerfile`, 0 izmjena) + stvarni Next.js standalone **`frontend-next`** (`frontend-next/Dockerfile.e2e`).

---

## 2. Preduslovi na mašini na kojoj pokrećete E2E

**Sigurnost seeda:** prije svih migracija i seedova `seed.sh` provjerava `DATABASE_URL`, a `seed-e2e.mjs` ponavlja istu provjeru prije kreiranja Prisma klijenta. Dozvoljeni su isključivo `localhost`, `127.0.0.1`, `e2e-postgres` i imena baze koja sadrže `e2e` ili `test`; dodatni parametri veze nisu dopušteni (osim `schema=public`). Detaljni izlazi seed komandi su potisnuti kako ne bi ispisali lozinke. Zaštita ne može otkriti namjerno podešen tunel ili DNS alias ka produkciji; koristite izolovanu testnu bazu.

- Docker Engine + Docker Compose v2 (`docker compose version`)
- Node.js 22+ / 24 (`node -v`) i instalirani `node_modules` (`npm ci --legacy-peer-deps`)
- Playwright Chromium browser (jednom instalirati):
  ```bash
  npx --prefix frontend-next playwright install chromium
  ```
  *(Na Linuxu po potrebi i sistemske biblioteke: `npx --prefix frontend-next playwright install-deps chromium`.)*

---

## 3. Tačne komande za pokretanje (od nule do izvještaja)

### Korak 1 — Podizanje izolovanog E2E stacka i deterministički seed svih 6 uloga
```bash
./scripts/e2e/up.sh
```
Šta ova skripta radi:
1. Gradi i pokreće `docker-compose.e2e.yml` (`postgres:16-alpine` na `127.0.0.1:5433`, `redis:7-alpine` na `127.0.0.1:6380`, NestJS `backend` na `127.0.0.1:3000`, te nginx na `127.0.0.1:4175` ispred Next.js standalone i backenda).
2. Čeka healthcheck servisa i provjerava `/api/v1/health`, `/o-klubu` i Engine.IO polling handshake `/socket.io/` kroz nginx. Socket.IO namespace `/realtime` prenosi se unutar `/socket.io/` transporta; nginx prosljeđuje HTTP upgrade backendu i ostale zahtjeve Next-u.
3. Poziva `./scripts/e2e/seed.sh` koji izvršava Prisma migracije, `SEED_DEMO=1 npm run db:seed` i `scripts/e2e/seed-e2e.mjs` (svih **6 uloga** + Monri test ključ + `LIVE` utakmica + aktivna članska kartica `FKG-E2E-0001` + plaćena QR ulaznica `ticket_e2e00000000000000000000000000001`).

**Deterministički E2E nalozi (lozinka za sve: `E2ePassword123!`):**

| Uloga | Email | Očekivani landing |
|---|---|---|
| `Administrator` | `admin@e2e.fkgracanica.test` | `/admin` (KPI dashboard) |
| `Moderator` | `moderator@e2e.fkgracanica.test` | `/admin` (content queue) |
| `Writer` | `writer@e2e.fkgracanica.test` | `/admin` (redakcijski desk) |
| `Komentator` | `komentator@e2e.fkgracanica.test` | `/admin/live` |
| `Redar` | `redar@e2e.fkgracanica.test` | `/admin/scan` (gate mode) |
| `Član` (aktivno članstvo + karta) | `clan@e2e.fkgracanica.test` | `/moj-racun` |
| `Član` (bez članstva, za Monri checkout) | `clan-novi@e2e.fkgracanica.test` | `/moj-racun` |

### Korak 2 — Pokretanje kompletnog Playwright E2E paketa
```bash
./scripts/e2e/run.sh
```
*(Za ponovljeno pokretanje nakon Redar/Monri testova koji troše kartu/članstvo, prvo osvježite seed sa `./scripts/e2e/seed.sh`, pa ponovo `./scripts/e2e/run.sh`.)*

### Korak 3 — Pregled promjena Matrice 03 iz Playwright JSON izvještaja
```bash
# Dry-run (samo prikaz bez izmjene fajlova):
node scripts/e2e/update-matrix-from-playwright.mjs \
  --report=frontend-next/playwright-report/results.json \
  --dry-run

# Upis u docs/migration/03-ROUTE-PARITY-MATRIX.md (tek kad su rezultati čisti!):
node scripts/e2e/update-matrix-from-playwright.mjs \
  --report=frontend-next/playwright-report/results.json \
  --write
```

### Korak 4 — Gašenje i čišćenje E2E kontejnera
```bash
docker compose -f docker-compose.e2e.yml down -v
```

---

## 4. Šta pokriva paket (8 spec fajlova / 39 testova)

1. `language.spec.ts` — BS/EN promjena jezika, `fk_lang` cookie/SSR i navigacija (desktop + mobile)
2. `public-flows.spec.ts` — Javne rute (`/`, `/vijesti`, `/vijesti/[slug]`, `/liga`, `/utakmice/[id]`, `/tim`, `/o-klubu`, `/o-klubu/kuca-slavnih`, `/muzej`, `/trofeji`, `/galerija`, `/sponzori`, `/kontakt`, `/pretraga`, `/aplikacija`), `301` redirecti, `Q1` `404` (`/shop`, `/loyalty`, `/premium`), `Q2` tema bez flasha
3. `roles-rbac.spec.ts` — Svih **6 uloga**: prijava, landing, dozvoljene i zabranjene rute (`403` / zabranjen pristup / redirect), `⌘K` ugašen po defaultu, cross-tab logout signal u `localStorage` bez tokena/PII
4. `membership-ticketing.spec.ts` — Članstvo (`/clanstvo`) + Ulaznice (`/ulaznice`) + Monri bridge (`/placanje/monri`) sa pravim SHA-512 `monriSuccessDigest` potpisom prema stvarnom NestJS backendu + negativni test lažnog digesta + `/moj-racun`
5. `match-center-realtime.spec.ts` — Dva paralelna browser konteksta (javni Match Center + `Komentator` na `/admin/live`): provjera real-time Socket.IO `/realtime` sinhronizacije bez reloada
6. `writer-tiptap.spec.ts` — `Writer` na `/admin/vijesti/novo`: lazy Tiptap toolbar, formatiranje (H2 + bold), snimanje nacrta i reload round-trip
7. `redar-scanner.spec.ts` — `Redar` ručni unos na `/admin/scan`: validan ulaz → dupli sken odbijen → neispravan kod odbijen + mrežni i DOM dokaz da se ne dohvaća niti prikazuje dodatni PII vlasnika ulaznice
8. `responsive-a11y.spec.ts` — Horizontalni overflow (`scrollWidth <= clientWidth`) na **`375px`**, **`768px`**, **`1280px`** (javne + `/admin/scan` + `/moj-racun`) + **`@axe-core/playwright`** WCAG 2.1 AA (0 `critical`/`serious` povreda)

---

## 5. Očekivani izlaz

Uspješan run završava sa:
```text
Running 39 tests using 1 worker
  39 passed (...)
[e2e/run] Artifacts generated:
  HTML report:  frontend-next/playwright-report/index.html
  JSON report:  frontend-next/playwright-report/results.json
  Traces:       frontend-next/test-results/
```

---

## 6. Šta poslati nazad nakon pokretanja

Pošaljite nazad:
1. **`frontend-next/playwright-report/results.json`** (obavezno — za automatsko ažuriranje Matrice 03 i `ADR-07` Strogog %)
2. **`frontend-next/playwright-report/index.html`** (ili zip cijelog `frontend-next/playwright-report/` foldera)
3. **Trace fajlove iz `frontend-next/test-results/`** za eventualne pale testove (`trace.zip`)
4. Popunjen šablon rezultata ispod.

### Šablon povratnog izvještaja (kopirati i popuniti)

```markdown
## E2E Rezultati — F5-2
- **Datum pokretanja:** YYYY-MM-DD
- **Commit hash:** <git rev-parse --short HEAD>
- **OS / Docker / Node / Chromium verzija:** ...
- **Ukupno testova:** XX passed / XX failed / XX skipped
- **Dry-run Matrix 03 updater izlaz:**
  (zalijepiti izlaz `node scripts/e2e/update-matrix-from-playwright.mjs --report=frontend-next/playwright-report/results.json --dry-run`)
- **Padovi / zapažanja (ako ih ima):**
  1. [spec fajl + naziv testa] — sažetak greške + priložen `trace.zip`
- **Axe-core WCAG 2.1 AA povrede (ako ih ima):** ...
- **Horizontalni overflow na 375/768/1280px (ako ga ima):** ...
```
