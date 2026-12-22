# 06 — Uticaj na mobilnu aplikaciju i odloženi API posao

**Datum:** 2026-11-29  
**Status:** `VERIFIKOVANO (dokaz: git diff --stat = 0 izmjena u mobile/ i backend/; inventar iz 05-API-CONTRACT-INVENTORY.md)`  
**Sažetak:** Poseban dokument posvećen zaštiti produkcijske mobilne aplikacije (`mobile/` — Expo 57 / React Native 0.86) tokom Next.js web migracije. Sekcija 1 definiše **tačno šta je zamrznuto** i ne smije se dirati dok je aktuelni mobile build u produkciji. Sekcija 2 sadrži **7 stavki odloženog posla (`MOB-01`–`MOB-07`)** — svako korisno API unapređenje koje bi moglo uticati na mobilnu ostavljeno je ovdje za posebnu kasniju fazu uz jasan plan verzionisanja (`/api/v2`) i deprecation-a. **Ništa iz Sekcije 2 se ne izvršava sada.**

---

## Sekcija 1 — Zamrznuto za sada (crvena linija za web migraciju)

Produkcijska mobilna aplikacija (`mobile/`) oslanja se na sljedeće ugovore koji **moraju ostati 100% netaknuti** bez potrebe za novim mobile buildom:

1. **33 `MOBILE-CRITICAL` REST domene pod `/api/v1/*`** (detaljan popis u [`05-API-CONTRACT-INVENTORY.md`](./05-API-CONTRACT-INVENTORY.md)):
   - Autentifikacija: `/api/v1/auth/login`, `/refresh`, `/logout`, `/me`, `/preferences`, `/password`, `/avatar` (JSON response sa `accessToken` + `refreshToken`, Bearer header).
   - Sport i sadržaj: `/news`, `/categories`, `/matches`, `/standings`, `/clubs`, `/players`, `/squads`, `/staff`, `/competitions`, `/seasons`, `/gallery`, `/pages`, `/navigation`, `/sponsors`, `/trophies`, `/club-timeline`, `/stadium`, `/polls`, `/videos`, `/audio`, `/search`, `/settings/public`, `/contact`.
   - Transakcije i navijač: `/membership`, `/ticketing`, `/payments/monri`, `/loyalty`, `/shop`, `/notifications`, `/push`, `/app-releases`, `/health`.
2. **Statički uploadi:** `GET /api/v1/uploads/files/<filename>` — reverse proxy u produkciji mora nastaviti rutirati `/api/v1/*` i `/api/v1/uploads/files/*` direktno ka NestJS backendu, nezavisno od Next.js kontejnera.
3. **Socket.IO `/realtime` gateway:** namespace `/realtime`, `auth.token` handshake i svih 7 mobilnih događaja (`join:match`/`leave:match`, `match:score`, `match:event`, `match:status`, `match:lineup`, `match:stats`, `notification:new`).
4. **Prisma šema i format grešaka:** zabranjeno brisanje/preimenovanje kolona, promjena tipova i promjena NestJS formata grešaka `{ statusCode, message, error }`.
5. **Direktorij `mobile/`:** strogo read-only tokom cijele web migracije (`0` izmjena).

---

## Sekcija 2 — Odloženi posao (za kasniju posvećenu mobile + API v2 fazu)

*Pravilo:* **Nijedna stavka ispod se ne implementira tokom Next.js web migracije.** Web migracija koristi bezbjedne zaobilaznice u Next.js BFF sloju. Kada dođe red na posvećenu mobile fazu, realizovati ovim redoslijedom:

### `MOB-01` — Kratkotrajni WebSocket ticket endpoint za siguran realtime auth *(potvrđeno odloženo odlukom `Q3` 2026-11-29)*
- **Šta i zašto:** Dodati `POST /api/v1/auth/ws-ticket` (30s jednokratni ticket) i postepeno zamijeniti dugotrajni JWT u `socket.io` handshake-u kako bi i web BFF i mobile imali čistiji sigurnosni model bez izlaganja access tokena. **NE uvodi se tokom web migracije** (web admin koristi BFF polling `30s` po odluci `Q3`).
- **Endpointi / polja:** Novi endpoint `POST /api/v1/auth/ws-ticket` + opciono polje `auth.ticket` na `/realtime` gatewayu.
- **Uticaj na mobilnu:** `mobile/src/lib/realtime.ts` (handshake `auth: { token }` → `auth: { ticket }`).
- **Migracija / verzionisanje:** Potpuno aditivno na `/realtime` (backend paralelno prihvata `auth.ticket` i stari `auth.token` najmanje 2 mobile release ciklusa; deprecation tek nakon prisilnog updatea preko `/app-releases`).
- **Redoslijed:** 1 | **Rizik:** Srednji | **Napor:** `S`.

### `MOB-02` — Jedinstveni `/api/v2/me/portal` agregirani odgovor za Član dashboard
- **Šta i zašto:** Trenutno ekran profila/člana radi 3–4 odvojena poziva (`/auth/me`, `/membership/my`, `/tickets/my`, `/notifications/unread-count`). Jedan agregirani payload ubrzava i web `/moj-racun` i mobilni ekran profila.
- **Endpointi / polja:** Novi `GET /api/v2/me/portal` (postojeći `/api/v1/*` ostaju nepromijenjeni).
- **Uticaj na mobilnu:** `mobile/app/(tabs)/profile*`, `mobile/src/lib/api*`, `mobile/src/types/api.ts`.
- **Migracija / verzionisanje:** Uporedni `/api/v2` endpoint; `/api/v1` bez gašenja dok stari buildovi ne isteknu.
- **Redoslijed:** 2 | **Rizik:** Nizak | **Napor:** `M`.

### `MOB-03` — Standardizovani mašinski kodovi grešaka (`errorCode`)
- **Šta i zašto:** Trenutno klijenti parsiraju slobodne tekstualne `message` stringove za specifična stanja (npr. istekla ulaznica, već skenirana karta, dupli glas u anketi). Stabilan `errorCode` (npr. `TICKET_ALREADY_SCANNED`) olakšava pouzdano UI rukovanje na oba klijenta.
- **Endpointi / polja:** Opciono aditivno polje `errorCode?: string` u globalnom NestJS exception filteru (postojeći `statusCode`, `message`, `error` ostaju identični!).
- **Uticaj na mobilnu:** `mobile/src/lib/ticketing-status.ts`, ekrani skenera/članstva/anketa.
- **Migracija / verzionisanje:** Aditivno polje u v1 ili u okviru `/api/v2`; stari mobile klijent ignoriše nepoznato polje.
- **Redoslijed:** 3 | **Rizik:** Nizak | **Napor:** `S`.

### `MOB-04` — Cursor paginacija i minimalni list-projection za vijesti i utakmice
- **Šta i zašto:** Offset paginacija i slanje punog HTML sadržaja vijesti u listama troši mobilni promet i usporava duboke stranice.
- **Endpointi / polja:** `/api/v2/news`, `/api/v2/matches` sa `cursor` parametrom i izostavljenim `contentBs/contentEn` u listi.
- **Uticaj na mobilnu:** `mobile/app/(tabs)/news*`, `mobile/app/(tabs)/matches*`, `mobile/src/types/api.ts`.
- **Migracija / verzionisanje:** Strogo pod `/api/v2/*`; `/api/v1/news` i `/api/v1/matches` ostaju nepromijenjeni za stare verzije aplikacije.
- **Redoslijed:** 4 | **Rizik:** Srednji | **Napor:** `M`.

### `MOB-05` — Unifikacija image varijanti / CDN presigned URL-ova za uploadove
- **Šta i zašto:** Umjesto serviranja sirovih velikih slika sa `/api/v1/uploads/files/*`, dodati unaprijed generisane WebP/thumbnail varijante (`thumbUrl`, `mediumUrl`) za brži feed u mobilnoj aplikaciji.
- **Endpointi / polja:** Aditivna polja `variants?: { thumb, medium }` na upload/gallery/news objektima; originalno `url` polje ostaje netaknuto.
- **Uticaj na mobilnu:** `mobile/src/lib/upload-media.ts`, kartice vijesti i galerije.
- **Migracija / verzionisanje:** Aditivno + čuvanje `/api/v1/uploads/files/*` zauvijek kao kanonskog fallbacka.
- **Redoslijed:** 5 | **Rizik:** Nizak | **Napor:** `M`.

### `MOB-06` — Razdvajanje `PublicShell` bootstrap poziva u jedan `/api/v2/bootstrap`
- **Šta i zašto:** Smanjuje broj početnih HTTP zahtjeva na 1 pri hladnom startu (postavke, navigacija, aktivni sponzori, status live meča). Web to rješava server-side ISR-om tokom migracije; mobilna bi profitirala u v2.
- **Endpointi / polja:** Novi `GET /api/v2/bootstrap` sa `ETag` podrškom.
- **Uticaj na mobilnu:** `mobile/src/lib/use-public-settings.ts` i root bootstrap hookovi.
- **Migracija / verzionisanje:** Novi `/api/v2/bootstrap`; stari `/settings/public`, `/navigation`, `/sponsors` ostaju netaknuti.
- **Redoslijed:** 6 | **Rizik:** Nizak | **Napor:** `S`.

### `MOB-07` — Usklađivanje `/loyalty` i `/shop` modela između weba i mobilne
- **Šta i zašto:** Ako vlasnik odluči da shop/loyalty idu u zasebnu fazu nakon web migracije (`Q1`), tada uskladiti eventualna nova polja za narudžbe, dostavu i loyalty bodove između mobile i web klijenta.
- **Endpointi / polja:** `/api/v1/shop/*`, `/api/v1/loyalty/*` → eventualni `/api/v2/shop/*`.
- **Uticaj na mobilnu:** `mobile/src/lib/start-mobile-checkout.ts`, shop i loyalty ekrani.
- **Migracija / verzionisanje:** Paralelno `/api/v2`, deprecation `/api/v1` tek kad se minimalna podržana verzija mobilne podigne u `/app-releases`.
- **Redoslijed:** 7 | **Rizik:** Srednji | **Napor:** `L`.

### `MOB-08` — Eliminacija email-enumeration signala (`409` + timing) na `POST /membership/public/join` *(odloženo iz `F3-0` sigurnosne revizije)*
- **Šta i zašto:** Stvarni `backend/src/membership/membership.service.ts` (`joinOnline`) provjerava `prisma.user.findUnique({ where: { email } })` i odmah baca `409 Conflict` (`"Račun s ovim emailom već postoji..."`) **prije** `bcrypt.hash(password, 10)`, što stvara i status-code i timing side-channel za enumeraciju postojećih email adresa.
- **Šta je već urađeno u Next.js BFF sloju (`F3-0`):**
  1. `POST /api/backend/membership/public/join` je blokiran (`403`) kako sirovi `accessToken`/`refreshToken` nikad ne bi dospjeli u browser JSON.
  2. Novi `POST /api/auth/join-membership` prima podatke isključivo u JSON tijelu (nikad URL, nikad RSC payload, nikad logovi), postavlja `httpOnly` kolačiće, briše tokene iz odgovora, vraća `Cache-Control: no-store` i na `409` zamjenjuje tekst neutralnom UI porukom (`"Registracija nije uspjela. Ako već imate račun, prijavite se ispod."`).
- **Zašto ostaje odloženo:** Backend je zamrznut tokom web migracije (`0` izmjena u `backend/`); potpuno uklanjanje `409` statusa i timing razlike zahtijeva constant-time dummy `bcrypt.hash` + verifikacioni email flow na backendu (i usklađivanje mobile klijenta ako se promijeni v1 status kod).
- **Endpointi / polja:** `POST /api/v2/membership/public/join` (ujednačen `202 Accepted` / email-verification token + constant-time hash).
- **Uticaj na mobilnu:** Provjeriti da mobile ne zavisi od `409` poruke prije gašenja v1 ponašanja.
- **Redoslijed:** 8 | **Rizik:** Srednji | **Napor:** `S`.

---

## Sekcija 3 — Registar verzija API contract snapshota (`F5-1` automatska zaštita)

Automatski checker `npm run check:api-contracts` (`scripts/contracts/extract-backend-routes.mjs`) poredi trenutno stanje `backend/src` (sve NestJS rute, auth/permission guardove, DTO klase, statičke upload putanje i Socket.IO `/realtime` događaje) sa zamrznutim snapshotom [`contracts/backend-routes.snapshot.json`](./contracts/backend-routes.snapshot.json) **i provjerava da posljednji `CONTRACT-SNAPSHOT-SHA256` ispod odgovara snapshotu**.

**Obavezno pravilo pri ručnom ažuriranju snapshota:**
1. Nijedno ažuriranje snapshota nije dozvoljeno bez prethodne analize uticaja na `mobile/` i novog reda u tabeli ispod.
2. Pokrenuti `npm run update:api-contracts -- --confirm-mobile-impact`.
3. Upisati novi red sa razlogom, procjenom uticaja na `mobile/` i tačnim `CONTRACT-SNAPSHOT-SHA256` hashom u ovu sekciju.
4. Potvrditi `npm run check:api-contracts` = `PASS`.

| Datum | Verzija | Opis promjene | Uticaj na `mobile/` | `CONTRACT-SNAPSHOT-SHA256` |
|---|---|---|---|---|
| 2026-11-29 | `v1-baseline` (`F5-1`) | Početni zamrznuti baseline: 272 rute (72 `@Public`, 200 zaštićenih, 249 `MOBILE-CRITICAL`), 31 DTO klasa, 1 Socket.IO gateway (`/realtime`, 12 događaja / 8 `MOBILE-CRITICAL`), statički mount `/api/v1/uploads/files/`. | `NEMA` (`0` izmjena u `backend/` i `mobile/`). | `CONTRACT-SNAPSHOT-SHA256: 59b736d0c0c4c7ac9cc9c002602d2c5585bce7534ae292654ab8cd125807c8c9` |



### `MOB-08` — Socket.IO klijentski dependency audit u mobile fazi

- Root lock trenutno dijeli `socket.io-client`/`engine.io-client` između Next i mobile; `ws@8.21.1` je prijavljen u npm auditu za GHSA-37g9-w4hg-h9qr. U posebnoj mobile fazi pregledati stvarnu platformsku izloženost, nadograditi kompatibilni `engine.io-client`/`ws` uz lockfile, testirati reconnect, room događaje i sve podržane mobilne platforme te objaviti zaseban mobile build.
- **Sada se ništa ne mijenja** u mobile manifestu, shared overrideu ili lockfileu. Web build alias na browser distribuciju ne mijenja mobile runtime niti zatvara mobile audit.

### `MOB-09` — Uklanjanje privremenog Vite workspace manifesta

Ukloniti `frontend` workspace i mrtve Vite zavisnosti iz root lockfilea tek u posvećenoj mobile fazi, uz stvarni EAS build i poređenje instalacija. Pripremni pokušaj rezanja promijenio je instalacije: [run 47549646221](https://github.com/mudzy992/fkgracanica/actions/runs/47549646221). Mobile EAS probe bile su aproksimacije, ne stvarni EAS build.

| Instalacija | Original → kandidat, jedinstveni ime@verzija | Uklonjeno | Dodano |
|---|---:|---:|---:|
| Backend CI/dev | 1614 → 1509 | 110 | 5 |
| Backend produkcijska proba | 1010 → 970 | 40 | 0 |
| Mobile produkcijska proba | 719 → 717 | 2 | 0 |
| Mobile dev proba | 788 → 752 | 41 | 5 |

Status: `NIJE POČETO`. Manifest ostaje nepromijenjen do verifikovanog rješenja.

#### Budući protokol MOB-09 (samo plan, ne izvršava se sada)

1. Prije promjena sačuvati identifikatore commitova i rollback tag `vite-prod-2026-12` te originalni root lockfile i manifeste; ne koristiti stari tag kao pretpostavku da odgovara sadašnjem stanju. Rezultat i zaključke dokumentovati u zasebnom MOB-09 radu.
2. U budućoj izolovanoj promjeni ukloniti `frontend` iz root workspace manifesta i regenerisati root lockfile, te ukloniti samo pripadajuće `COPY frontend/package.json` instrukcije iz `backend/Dockerfile`, `frontend-next/Dockerfile` i `frontend-next/Dockerfile.e2e`. Ne uklanjati `vite` ili `vitest` naslijepo: mobile koristi `vitest@5.1.0` i njegovu Vite zavisnost.
3. Prije regeneracije inventarisati **sve instalirane i lockfile varijante** `magicast`, `@babel/*`, `@vitest/coverage-v8`, `source-map-js`, `punycode` i `require-from-string`: ime, tačna verzija, putanja, zavisnik i peer/range. Planirati tačne postojeće verzije u root manifestu (po potrebi kompatibilni overrides), uz provjeru svih verzija, konflikata i peer zahtjeva; ne izmišljati jedinstvenu verziju za pakete s više potrebnih varijanti. Ako se identitet produkcijskih instalacija ne može sačuvati, STOP i razriješiti konflikt prije nastavka.
4. U čistim, identičnim Node/npm okruženjima izgraditi original i kandidata. Za backend mjeriti **stvarno instalirane** pakete iz finalne produkcijske slike iz `backend/Dockerfile`, uključujući sve hoistane i ugniježđene `node_modules`, nakon njegove tačne deps komande `npx --yes npm@11 ci --legacy-peer-deps --no-audit --no-fund` i stvarnog runner `npm prune --omit=dev`. Sortirati i uporediti ime@verzija (zabilježiti i putanje/multiplicitete za dijagnostiku). Uslov prolaza je **nula razlika produkcijskih zavisnosti**; sama analiza lockfilea ili simulacija workspace instalacije nije dokaz.
5. Isti prije/poslije inventar stvarno instaliranih ime@verzija prikupiti za backend CI instalaciju (`npx npm@11 ci --legacy-peer-deps --no-audit --no-fund`, Node 24 u glavnom CI jobu i Node 22 u E2E jobu) i mobilne dev/production instalacije; zabilježiti i pregledati sve razlike i konflikte. Izvršiti relevantni backend CI i mobile vitest, ne samo provjeru lockfilea.
6. Prije objave obavezno pokrenuti **stvarni EAS preview build** i mobilni vitest na kandidatu, provjeriti rezultat i sačuvati dokaze. Ne predstavljati lokalnu aproksimaciju kao EAS build. Proći i Next/backend Docker build te E2E Docker build.
7. Ako bilo koji gate padne, zaustaviti objavu. Rollback se priprema iz unaprijed zabilježenog taga: vratiti lockfile **i usklađene manifeste/Docker COPY instrukcije** iz odgovarajućeg poznatog dobrog taga, provjeriti da tag odgovara ciljnom deploymentu, ponovo izvršiti čistu instalaciju/build i provjeriti mobilni i backend rezultat. Ne mijenjati postojeći tag niti pretpostaviti da je historijski produkcijski tag kompatibilan bez provjere.
