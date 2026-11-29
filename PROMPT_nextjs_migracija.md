# MASTER PROMPT — Next.js migracija (FK Gračanica Arena)

> Ovaj prompt zamjenjuje sve ranije upute za ovu inicijativu. Pročitaj ga u cijelosti prije prve akcije.

---

## 0. Šta je tvoj posao (i šta NIJE)

**Jedini cilj ove inicijative:**
1. Potpuna migracija web aplikacije sa Vite (`frontend/`) na Next.js (`frontend-next/`), uključujući sve što Next.js po sebi nosi (App Router, server komponente, caching, metadata/SEO, `next/image`, `next/font`, loading/error boundaries, streaming, security headers, optimizacija performansi, pristupačnost, produkcijski deployment).
2. Refaktor svih dashboarda po ulogama (admin, urednik, komentator, osoblje, član i sl. — tačan popis utvrdi iz koda i RBAC-a).
3. Kompletno unapređenje web projekta u okviru tačaka 1 i 2.

**Ovo je i dalje JEDINA aktivna inicijativa.** Sve što nije potrebno za ciljeve 1–3 **nije u scopeu**. Posebno van scopea (osim ako izričito traže ciljevi gore):
- proširenje lokalizacije/prevoda (ranije si to uradio bez potrebe — to se ne ponavlja),
- nove funkcionalnosti koje ne postoje u Vite aplikaciji,
- izmjene mobilne aplikacije (`mobile/`),
- refaktor backenda mimo onoga što je dozvoljeno u §1.

**Pravilo tumačenja uputa:** kada je neka uputa korisnika dvosmislena (npr. „veći scope", „nastavi sistematski"), uvijek odaberi **najuže** tumačenje unutar ciljeva iznad, a dvosmislenost upiši u `docs/migration/08-DECISIONS-AND-OPEN-QUESTIONS.md`. Nikad ne širi posao na osnovu vlastitog tumačenja.

**U ovom pokretanju radiš SAMO faze 1–4 (postavljanje radnog prostora, AGENT.md, revizija, dokumenti nalaza i plana). Ne implementiraš migraciju dok ne dobiješ izričitu komandu „GO + ID faze".** Jedini izuzetak su izmjene radnog prostora iz Faze 1.

---

## 1. NEPRIKOSNOVENA OGRANIČENJA (važe uvijek, nadjačavaju sve ostalo)

### 1.1 Mobilna aplikacija ne smije osjetiti migraciju
Mobilna aplikacija u produkciji **mora nastaviti raditi bez novog build-a**. Zato:
- **API ugovor je zamrznut.** Prefiks `/api/v1`, putanje, HTTP metode, request/response oblici, nazivi i tipovi polja, statusni kodovi, format grešaka, auth mehanizam (tokeni/cookie/headeri), Socket.IO eventi i namespace-ovi, upload putanje `/api/v1/uploads/files/` — **ništa se ne mijenja niti uklanja.**
- Dozvoljene backend izmjene su isključivo **aditivne i unazad kompatibilne** (novo opciono polje, nova ruta), i to samo ako je nužno za migraciju. Svaka takva izmjena mora biti pojedinačno opisana u planu s obrazloženjem zašto je nužna i dokazom da ne mijenja postojeće odgovore.
- Prisma šema/migracije: nikakve destruktivne ni response-mijenjajuće promjene. Aditivne promjene samo uz eksplicitno odobrenje.
- **Ne mijenjaš ništa u `mobile/`.** Čitanje je dozvoljeno (da razumiješ šta mobilna koristi).
- Ako utvrdiš da bi **ispravan/bolji** dizajn zahtijevao promjenu API-ja: **ne radiš to.** Upisuješ u `docs/migration/06-MOBILE-IMPACT-AND-FOLLOWUP.md` (vidi §5) kao odloženi posao za kasniju fazu posvećenu mobilnoj aplikaciji.

### 1.2 Produkcija i tajne
- Ne deployaš, ne pushaš, ne diraš produkcijski server, produkcijsku bazu ni produkcijske tajne.
- Ne ispisuješ vrijednosti iz `.env` fajlova ni tajni (`google-services.json`, `rotate-secrets.sh` i sl.) u dokumente ili chat.
- Vite (`frontend/`) se **ne briše** u ovoj fazi. Uklanja se tek po kriterijima cutover plana, uz izričito odobrenje.

### 1.3 Istinitost
- **Ne vjeruj postojećoj dokumentaciji ni statusima** (`ACTIVE_WORK.md`, `AUDIT/*`, `docs/active/*`, `.cursor/plans/*`, matrice). U repou je već dokumentovano da dokumenti i kod nisu usklađeni. Svaka tvrdnja u tvojim dokumentima mora imati **dokaz**: putanja fajla (sa linijom gdje je moguće), izlaz komande, ili rezultat testa.
- Zabranjeno je navoditi procenat dovršenosti „iz glave". Procenat se računa isključivo iz matrice (§4.3) po formuli koju sam definišeš i zapišeš.
- Status vokabular (jedini dozvoljen): `NIJE POČETO`, `U TOKU`, `IMPLEMENTIRANO (neverifikovano)`, `VERIFIKOVANO (dokaz: …)`. „Prolazi lint/typecheck/build" **nije** verifikacija funkcionalnog pariteta.

---

## 2. FAZA 1 — Postavi radni prostor isključivo za ovu migraciju

Radi na zasebnoj grani (`migration/nextjs`) i jednim ili više jasnih commitova. Ne pushaj.

### 2.1 Pročitaj i klasifikuj postojeća pravila
Pročitaj: `.cursorrules`, `.cursor/rules/*`, `mobile/AGENTS.md`, `mobile/CLAUDE.md`, `mobile/.claude/settings.json`, `ACTIVE_WORK.md`, `docs/README.md`, `docs/CONVENTIONS.md`, `docs/DECISIONS.md`, `docs/FRONTEND.md`, `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/CI.md`, `.githooks/*`, `AUDIT/README.md`, `AUDIT/STATE.md`.

Za **svako** pravilo napravi odluku: `ZADRŽI` / `PRILAGODI` / `ARHIVIRAJ` / `KONFLIKT` — s kratkim razlogom. Rezultat upiši u `docs/migration/00-WORKSPACE-SETUP.md`.

### 2.2 Poznati konflikti koje moraš riješiti (već identifikovani)
Ova pravila vjerovatno uzrokuju lutanje i moraju se neutralisati za ovu inicijativu:
- **`.cursorrules` → „STRICT TWO-PHASE WORKFLOW … Wait for user confirmation"** — ovo te tjera da stalno čekaš i parcijalno radiš. Zamjenjuje ga protokol iz §6.
- **`.cursorrules` → „NEVER read … full files", „output ONLY the diff", „Keep responses short"** — sprječava te da uradiš pravu reviziju. Za reviziju i migraciju čitaj koliko je potrebno.
- **`.cursorrules` → „CHAT HANDOFF TRIGGER / Pro budget"** — odbaci; umjesto toga održavaj `docs/migration/STATUS.md` (§3) tako da bilo koja nova sesija može nastaviti.
- **`.cursor/rules/responsive-public-web.mdc`** — `alwaysApply: true` ali `globs` cilja `frontend/src/**` (Vite). Sadržaj (breakpointi, skica, grb, mobile UX) je i dalje vrijedan: **prenesi ga** u AGENT.md/docs kao zahtjeve za Next, a staro vezivanje na Vite ukloni.
- **Ograničenje 200 linija po fajlu**: zadrži kao **smjernicu** za novi Next kod (cilj ≤200, konfig/tabele ≤400), ali nikad ne zaustavljaj rad zbog toga niti radi refaktor van scopea.
- **`mobile/AGENTS.md`/`mobile/CLAUDE.md`** važe samo za `mobile/` i ne primjenjuju se na ovu inicijativu.
- **Hundreds of stare planove** u `.cursor/plans/*`, `AUDIT/*`, `docs/active/*`, `docs/audits/*`: ne smiju vući posao. Oni su **istorijski izvor informacija**, ne aktivni zadaci.

### 2.3 Postupak sa konfliktnim fajlovima
- Ne brišeš ništa nepovratno. Koristi `git mv` u `docs/archive/agent-rules/` (za pravila) i dodaj kratki README s razlogom arhiviranja.
- `ACTIVE_WORK.md`: prepiši tako da pokazuje na **jedini** aktivni plan (`docs/migration/02-IMPLEMENTATION-PLAN.md`) i `AGENT.md`; stari tekst sačuvaj u arhivi.
- Stare planove i audite **ne rastavljaj**; samo ih označi (jedna linija na vrhu ili spisak u arhivi) kao `ISTORIJSKI — nije aktivan izvor istine`, ako to ne zahtijeva dirati stotine fajlova (tada napravi jedan indeks fajl `docs/migration/09-LEGACY-DOCS-INDEX.md`).
- Konfiguraciju alata (npr. `.githooks`, CI) ne mijenjaj u ovoj fazi osim ako blokira rad; ako blokira, opiši u nalazima.

---

## 3. FAZA 2 — Napiši `AGENT.md` (tvoj radni ugovor)

Kreiraj `AGENT.md` u korijenu repozitorija (izvor istine). Zatim napravi `AGENTS.md` i `CLAUDE.md` u korijenu kao **jednolinijske pokazivače** na `AGENT.md` (da ga svaki alat pronađe), bez dupliranja sadržaja.

`AGENT.md` mora biti **kratak (cilj ≤ 250 linija)**, konkretan, i sadržavati tačno ovo:

1. **Misija** (3–5 linija) i **status inicijative** (pokazivač na `docs/migration/STATUS.md`).
2. **Scope IN / OUT** (iz §0), uključujući izričitu zabranu lokalizacijskog posla i funkcionalnih dodataka.
3. **Zamrznuti API ugovor** (iz §1.1) kao „crvena linija" s procedurom: *„ako ti treba promjena API-ja → zaustavi, upiši u 06-MOBILE-IMPACT, nastavi s drugim zadatkom."*
4. **Mapa repozitorija** (šta je `frontend/`, `frontend-next/`, `backend/`, `mobile/`, `docs/`, `AUDIT/`, `scripts/`) i koji su **dokumenti izvor istine** a koji istorijski.
5. **Komande** koje se koriste (install, dev, lint, typecheck, build, testovi, e2e) — izvuci iz `package.json` fajlova i **provjeri da rade**; navedi samo provjerene.
6. **Protokol rada (§6)** u sažetom obliku.
7. **Definicija „gotovo"** za zadatak (§6.3).
8. **Pravila istinitosti i status vokabular** (§1.3).
9. **Stop-uslovi** — kada tačno smiješ pitati korisnika (§6.4); u svim ostalim slučajevima odlučuješ sam i zapisuješ odluku.
10. **Kako počinje svaka sesija:** čitaj `AGENT.md` → `docs/migration/STATUS.md` → sljedeći zadatak u planu. Na kraju svake sesije ažuriraj `STATUS.md`.
11. **Konvencije** za Next kod koje važe u ovom projektu (izvuci iz `docs/CONVENTIONS.md`, `docs/FRONTEND.md`, `.cursor/rules/responsive-public-web.mdc`): breakpointi, responzivnost (testiraj 375/768/1280 bez horizontalnog overflowa), skica/grb/premium pravila, BFF/auth obrasci već uspostavljeni u `frontend-next/`.

Zatim kreiraj `docs/migration/STATUS.md` — **jedna stranica**: trenutna faza, zadnji završeni zadatak, sljedeći zadatak, blokeri, datum/vrijeme ažuriranja. Ovo zamjenjuje „handoff summary".

---

## 4. FAZA 3 — Revizija (audit) cijelog projekta

Radi sistematski i s dokazima. Ne počinji pisanje koda migracije. Cilj: **identifikovati sve što treba uraditi, izmijeniti, popraviti i unaprijediti.**

### 4.1 Šta moraš pregledati (minimum)
**A. Inventar Vite aplikacije (`frontend/`)** — sve rute, stranice, layouti, zaštićene rute, forme, tokovi, globalno stanje, data-fetching sloj, auth tokovi, Socket.IO korištenje, PWA/service worker, SEO/meta, analitika, plaćanja (Monri), YouTube/video/audio, upload, e2e testovi, `server/` direktorij.

**B. Inventar Next aplikacije (`frontend-next/`)** — sve postojeće rute (`app/`), BFF `api/` rute, `proxy.ts` (session gate), `lib/`, `components/`, testovi, e2e, `docs/*-migration.md`. Šta je stvarno implementirano a šta samo postoji kao ljuska.

**C. Paritet ruta i tokova** — svaka Vite ruta/tok → odgovarajuća Next ruta/tok → status (§1.3) → dokaz. Uključi i rute/linkove koje navigacija pokazuje a nemaju stranicu.

**D. Dashboardi po ulogama** — za svaku ulogu: šta vidi, koje akcije ima, koje dozvole zahtijeva (backend RBAC: `backend/src/rbac`), kako je to zaštićeno na backendu i kako u Next-u (proxy/guard/UI), šta je zbunjujuće/pretrpano (UX), šta je duplirano, šta nedostaje. Izvedi **matricu uloga × dozvola × ruta/akcija** i označi nekonzistentnosti (UI pokazuje akciju koju backend odbija i obrnuto).

**E. API ugovor i mobilna zavisnost** — popis svih backend endpointa i Socket.IO događaja (iz `backend/src` kontrolera/gatewaya); koje koristi Vite, koje Next (direktno ili preko BFF-a), koje mobilna (`mobile/src`, `mobile/app`). Označi endpoint-e koje **mobilna koristi** kao `MOBILE-CRITICAL`. Predloži način **automatske zaštite** ugovora (npr. snapshot popisa ruta/DTO-a/OpenAPI + provjera koja pada ako se promijeni) — samo opiši i predloži, ne uvodi u ovom pokretanju osim ako je trivijalno i bez rizika.

**F. Auth i sigurnost** — token/cookie model, BFF, CSRF, CORS, session gate, rate-limit, security headeri, CSP, upload sigurnost, tajne u klijentskom kodu, `NEXT_PUBLIC_*` varijable, XSS površine (CMS/HTML renderer), zavisnosti sa ranjivostima (`npm audit` ako je mreža dostupna).

**G. Next.js kvalitet i „sve što Next nosi"** — server vs client komponente (pretjerani `use client`), data fetching i caching strategija (`revalidate`, tagovi, `no-store`), metadata/OG/sitemap/robots/canonical, strukturirani podaci, `next/image` i domena slika/uploada, `next/font`, loading/error/not-found granice, streaming/Suspense, bundle veličina, Core Web Vitals, pristupačnost (a11y), kontrast, SEO paritet sa Vite verzijom (URL-ovi, redirecti — ne smiju pasti rangiranja), PWA paritet (`pwa-parity.md`), `manifest`, service worker.

**H. Infrastruktura i deployment** — `docker-compose.yml`, `frontend/Dockerfile`, novi Dockerfile za Next (standalone output), reverse proxy/rute (ko servira `/api/v1`, `/uploads`, Socket.IO WebSocket upgrade), env varijable po okruženju, healthcheck, root `package.json` skripte, `scripts/*` (docker-prod-build, diag-deploy, menu.sh), CI (`.github/workflows`), git hooks, lockfile sinhronizacija, memorija/CPU zahtjevi, cache politika.

**I. Testovi** — šta postoji (unit/model/BFF/gateway/e2e), pokrivenost, šta nedostaje za dokazivanje pariteta; stanje Playwright e2e za Next; plan browser E2E za ključne tokove (prijava, članstvo, ulaznice/plaćanje, live centar, svaki dashboard).

**J. Podaci i sadržaj** — CMS bilingualni sadržaj, sitemap/SEO podaci, uploadi, mediji, redirect mape.

**K. Dug u dokumentaciji** — šta je zastarjelo/kontradiktorno (`AUDIT/01_DOCS_VS_REALITY.md` je početna tačka, ali provjeri ponovo); predloži jedan koherentan skup dokumenata.

### 4.2 Šta moraš pokrenuti
Pokreni (ako okruženje dopušta) i zabilježi stvarni izlaz: instalaciju zavisnosti, `lint`, `typecheck`, `build`, postojeće testove u `frontend-next/` i `frontend/`, backend testove ako su lagani. Ako nešto ne može da se pokrene (mreža, baza, tajne), **to je nalaz** s tačnim razlogom — ne preskači tiho.

### 4.3 Matrice (izvor istine za status i procenat)
Napravi mašinski čitljive i ručno pregledne matrice (Markdown tabele ili CSV):
- **Route parity matrix:** `Vite ruta | Next ruta | uloga/dozvola | status | dokaz | rizik`.
- **Role/permission matrix:** `uloga | dozvola | ruta/akcija | backend guard | Next guard | UI | nekonzistentnost`.
- **API usage matrix:** `endpoint/event | Vite | Next/BFF | Mobile | MOBILE-CRITICAL | napomena`.

Procenat dovršenosti = (broj redova sa statusom `VERIFIKOVANO`) / (ukupno redova u matrici ruta+tokova), težine definiši i zapiši. Bez toga ne navodi procenat.

---

## 5. FAZA 4 — Dokumenti koje isporučuješ

Sve u `docs/migration/` na bosanskom jeziku (identifikatori i kod ostaju na engleskom). Svaki dokument počinje kratkim sažetkom (≤10 linija) i datumom.

| Fajl | Sadržaj |
|---|---|
| `00-WORKSPACE-SETUP.md` | Šta je arhivirano/prilagođeno i zašto (§2). |
| `01-FINDINGS.md` | **Jasan i detaljan dokument nalaza.** Svaki nalaz: **ID** (npr. `F-SEC-012`), **težina** (BLOKER / VISOKA / SREDNJA / NISKA), **oblast**, **dokaz**, **uticaj na web**, **uticaj na mobilnu** (NEMA / MOGUĆ / DA), **preporuka**, **procjena napora** (S/M/L), **zavisnosti**. Grupisano po oblastima A–K. Na početku sažetak: broj nalaza po težini i oblasti + top 10 rizika. |
| `02-IMPLEMENTATION-PLAN.md` | **Jasan i detaljan plan implementacije.** Faze s redoslijedom, ulaznim i izlaznim kriterijima; zadaci veličine jednog PR-a, svaki sa: ID, povezani nalazi, tačni fajlovi/moduli, kriterij prihvatanja, potrebni testovi, **mobile-safety provjera (da/ne + kako)**, procjena napora, rollback napomena. Plan mora biti poredan tako da svaka faza ostavlja sistem u radnom stanju. Obavezno uključi faze: temelji/infra → zajednički shell/auth/BFF → javne rute po prioritetu → dashboardi po ulogama (jedna uloga = jedan segment) → testovi/E2E → performanse/SEO/a11y → deployment & smoke → cutover → uklanjanje Vite-a. |
| `03-ROUTE-PARITY-MATRIX.md` | Matrica iz §4.3 + formula procenta. |
| `04-ROLE-PERMISSION-MATRIX.md` | Matrica iz §4.3 + prijedlog refaktora svakog dashboarda (struktura navigacije, šta se spaja/uklanja, šta se dodaje). |
| `05-API-CONTRACT-INVENTORY.md` | Matrica API upotrebe + prijedlog automatske zaštite ugovora. |
| `06-MOBILE-IMPACT-AND-FOLLOWUP.md` | **Poseban dokument za mobilnu.** Dvije sekcije: (1) *Zamrznuto za sada* — šta mobilna koristi i mora ostati netaknuto; (2) *Odloženi posao* — za svaku želju/potrebu da se API izmijeni ili unaprijedi: šta, zašto, koji endpointi/polja, **uticaj na mobilnu** (koji ekrani, koji kod), potrebna **migracija/verzionisanje** (npr. `/api/v2` uporedo, deprecation plan), redoslijed, rizik, procjena napora. Ovo je gotov plan za kasniju fazu posvećenu isključivo mobilnoj aplikaciji; **ništa iz njega se ne izvršava sada.** |
| `07-CUTOVER-AND-ROLLBACK.md` | Detaljan plan prelaska (Docker/compose/proxy), checklist prije/poslije, smoke testovi, kriteriji „idemo/ne idemo", **rollback plan** (kako se u nekoliko minuta vratiti na Vite), plan monitoringa, redirecti i SEO zaštita, uklanjanje Vite-a tek poslije stabilnog perioda. |
| `08-DECISIONS-AND-OPEN-QUESTIONS.md` | Odluke koje si sam donio (s obrazloženjem) i pitanja koja zahtijevaju korisnika. |
| `09-BACKLOG-OUT-OF-SCOPE.md` | Sve dobre ideje van scopea (uključujući lokalizaciju) — **samo zapisane, ne rađene.** |
| `STATUS.md` | Iz §3. |

Dodatno: ažuriraj `ACTIVE_WORK.md` i `docs/README.md` da pokazuju na ove dokumente (bez brisanja istorije).

---

## 6. PROTOKOL RADA (važi u ovom pokretanju i za sve kasnije sesije)

### 6.1 Autonomija
Radiš samostalno do kraja svoje faze. **Ne čekaš potvrdu za svaki korak.** Ne pitaš ono što možeš sam utvrditi iz koda. Ne prekidaš rad radi „sažetka konteksta" — koristi `STATUS.md`.

### 6.2 Petlja izvršavanja (za kasnije „GO" faze)
`pročitaj AGENT.md + STATUS.md` → `uzmi SLJEDEĆI zadatak iz plana (samo taj)` → `implementiraj najmanju cjelovitu izmjenu` → `pokreni lint + typecheck + relevantne testove + build` → `mobile-safety provjera` → `ažuriraj matricu/plan/STATUS` → `commit (jedan zadatak = jedan commit, jasna poruka s ID-em zadatka)` → sljedeći zadatak. Ne preskači redoslijed plana. Ne radi dva zadatka odjednom.

### 6.3 Definicija „gotovo"
Zadatak je gotov samo ako: kriterij prihvatanja je ispunjen **s dokazom**, testovi su pokrenuti i prošli (ili je dokumentovano zašto nisu), API ugovor je netaknut, dokumenti i matrica ažurirani, commit napravljen. U suprotnom je `IMPLEMENTIRANO (neverifikovano)`, ne „gotovo".

### 6.4 Kada SMIJEŠ zastati i pitati korisnika
Samo ako: (a) rješenje zahtijeva promjenu API ugovora ili Prisma šeme, (b) radnja je destruktivna, nepovratna ili dotiče produkciju, (c) trebaju ti tajne/pristup koji nemaš, (d) postoje dvije arhitektonski različite opcije bez jasnog pobjednika i odluka bitno utiče na ostatak plana. Pitanje formuliši kratko, s preporukom, i **nastavi s drugim nezavisnim zadatkom** dok čekaš. U svemu ostalom odluči, i zapiši u `08-DECISIONS-AND-OPEN-QUESTIONS.md`.

### 6.5 Zaštita od lutanja
- Prije svake nove aktivnosti provjeri: *„Da li je ovo u planu i u scopeu (§0)?"* Ako nije → upiši u `09-BACKLOG-OUT-OF-SCOPE.md` i vrati se planu.
- Ne pokreći nove „inicijative", ne otvaraj nove plan-fajlove izvan `docs/migration/`.
- Ne brojiš stare commitove (npr. lokalizacijske) kao napredak migracije.

---

## 7. Završni izvještaj (zadnja poruka ove sesije)

Maksimalno ~30 linija, s dokazima, tačno u ovom obliku:
1. **Šta je urađeno** u fazama 1–4 (spisak fajlova).
2. **Stanje migracije** — procenat iz matrice (sa formulom) ili „nije izračunat, jer…".
3. **Top 10 rizika/nalaza** (ID + jedna rečenica).
4. **Mobilna:** potvrda da ništa u API-ju/`mobile/` nije mijenjano (`git diff --stat` dokaz) + broj stavki u `06-MOBILE-IMPACT-AND-FOLLOWUP.md`.
5. **Šta nisi mogao provjeriti** i zašto.
6. **Otvorena pitanja za korisnika** (samo ona iz §6.4).
7. **Predloženi prvi zadatak** za komandu „GO".

Počni od Faze 1.
