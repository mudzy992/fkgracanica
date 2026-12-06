# 03 — Matrica pariteta ruta (Vite → Next.js)

**Datum:** 2026-11-29  
**Status:** CI dokaz ažuriran iz punog Playwright JSON-a, GitHub Actions run 47584641576; staging je zaseban ručni nivo.
**Sažetak:** 70 legacy Vite ruta; CI i staging su zasebni nivoi dokaza.

> **Audit:** 13 load-only promocija democirano; dva mock-Monri toka imaju samo ograničeni CI dokaz. Detalji u `F6-ROUTE-EVIDENCE-AUDIT.md`. Nakon korisnički naložene democije 11 nerazriješenih admin redova, sažetak je ponovo izračunat updaterom iz punog JSON-a 47395405640. Nezavisni pregled je pokazao da neke od 70 stavki nisu zasebne Vite rute; procente ne tumačiti kao potvrđeni inventar svih stvarnih Vite URL-ova.

---

## 1. Metrike i nivo dokaza

Oznake `VERIFIKOVANO (CI E2E)` i `VERIFIKOVANO (staging)` su **odvojeni nivoi**. CI oznaka može biti ograničena samo na navedeni tok; mock Monri nije pravi gateway ni staging. Staging zahtijeva dokazano izvršen `STAGING-CHECKLIST.md`; nema dokumentovane staging provjere. Mock, implementirano i u toku ostaju zasebni nivoi.

1. **Strogi CI E2E:** **`0 / 70 = 0,0%`** (uključuje ograničene mock-Monri tokove).
2. **Strogi staging:** **`0 / 70 = 0,0%`** (samo dokumentovani staging).
3. **Mock-verifikovano:** **`18 / 70 = 25,7%`**.
4. **Ponderisani napredak koda (informativno):** **`47,20 / 70 = 67,4%`**.

Ponderisanje je informativno: CI/staging 1,00, mock 0,90, implementirano 0,75, u toku 0,40, nije početo 0. Updater smije dodijeliti samo CI nivo uz tačan auditirani test i njegove asercije u koloni „Šta test dokazuje“, uspješan puni JSON i bez relevantnih padova; route tag sam nije dokaz. Staging se utvrđuje odvojeno. Hash auditanog spec fajla veže dokaz za pregledane asercije; promjena fajla zahtijeva ponovni pregled (promjene u uvezenim helperima se zasebno pregledaju).

| Segment | Ukupno | CI E2E | Staging | Mock | Implementirano | U toku | Nije početo | CI % | Staging % | Ponderisani % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Javne rute | 27 | 0 | 0 | 10 | 17 | 0 | 0 | **0,0%** | **0,0%** | **80,6%** (`21,75/27`) |
| Admin / role rute | 43 | 0 | 0 | 8 | 19 | 10 | 6 | **0,0%** | **0,0%** | **59,2%** (`25,45/43`) |
| **UKUPNO (Vite paritet)** | 70 | 0 | 0 | 18 | 36 | 10 | 6 | **0,0%** | **0,0%** | **67,4%** (`47,20/70`) |

---

## 2. Javne rute (27 Vite ruta)

| Vite ruta | Next ruta | Uloga / dozvola | Status | Dokaz | Šta test dokazuje | Rizik |
|---|---|---|---|---|---|---|
| `/` | `/` | Javno | `VERIFIKOVANO (mock)` | `F3-2` (`3645be1`) + `F3-3` (`7d76f85`) + `F3-4` (`6b172e6`): svih 17 CMS widgeta sanitizirano, `SportsOrganization` JSON-LD, `canonical`, `next/image` hero `priority` (`test:f3-cms`, `test:f3-seo` PASS); čeka `F5` staging E2E | `public-flows.spec.ts`: / HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/vijesti` | `/vijesti` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/vijesti/page.tsx`; paginacija, kategorije, `canonical`/OG/Twitter, `error.tsx`; fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /vijesti HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/vijesti/:slug` | `/vijesti/[slug]` | Javno | `VERIFIKOVANO (mock)` | `F3-1` (`1f33f40`) + `F3-3` (`7d76f85`) + `F3-4` (`6b172e6`): real HTTP `404`/`200`, `Article` JSON-LD, OG/Twitter/canonical, `<main>`, `next/image` `priority`, `SafeCmsHtml` + iframe allowlist (`test:f3-not-found`, `test:f3-seo` PASS); čeka `F5` staging E2E | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/utakmice` | `/liga` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/liga/page.tsx` (ISR `60s`), `overflow-x-auto` + `<th scope="col">`, `canonical`/OG/Twitter, `loading.tsx`/`error.tsx`; fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /liga HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/utakmice/:id` | `/utakmice/[id]` | Javno | `VERIFIKOVANO (mock)` | `F2-1` (`70c331f`) + `F3-1` (`1f33f40`) + `F3-4` (`6b172e6`): puni Match Centar + real HTTP `404`, `/realtime` sa foreign `matchId` zaštitom, `<h1>`, OG/Twitter/canonical (`test:f2-match`, `test:f3-not-found` PASS); čeka `F5` staging E2E | `match-center-realtime.spec.ts`: oba klijenta HTTP 101, match:join, komentar poslan i prikazan bez reload-a te match:comment; `resource-not-found.spec.ts`: lokalizovani HTTP 404 za nepostojeći ID. Ne potvrđuje sav Match Center paritet. | NISKI |
| `/utakmice/uzivo` | `/live/[id]` | Javno | `VERIFIKOVANO (mock)` | `F2-1` + `F3-0` + `F3-1` + `F3-3` + `F3-4`: Socket.IO `/realtime` + foreign `matchId` zaštita, real HTTP `404`/`200`, `<h1>` + WCAG AA kontrast, `error.tsx`, OG/Twitter/canonical (`test:f3-not-found`, `test:auth-proxy` PASS); čeka `F5` staging E2E | `resource-not-found.spec.ts`: nepostojeći live match HTTP 404, lokalizovan naslov i link na ligu. Ne potvrđuje tok postojećeg live meča. | NISKI |
| `/tabela` | `/liga` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/liga/page.tsx` (ISR `60s`); tabela + mobile `overflow-x-auto` + `<th scope="col">`, `canonical`/OG/Twitter; fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /liga HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/ekipa` | `/tim` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/tim/page.tsx` (ISR `60s`); `next/image`, light-mode kontrast, `canonical`/OG/Twitter, `loading.tsx`/`error.tsx`; fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /tim HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/igraci/:id` | `/igrac/[id]` | Javno | `VERIFIKOVANO (mock)` | `F3-1` (`1f33f40`) + `F3-3` (`7d76f85`) + `F3-4` (`6b172e6`): real HTTP `404`/`200`, OG/Twitter/canonical, light-mode kontrast, `flex-col sm:flex-row`, `next/image` `priority` (`test:f3-not-found` PASS); čeka `F5` staging E2E | `resource-not-found.spec.ts`: nepostojeći igrač HTTP 404 u bs/en, naslov i link nazad. Pozitivan CRUD nije potvrđen. | NISKI |
| `/klub` | `/o-klubu` (+ `/klub/[slug]`) | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/o-klubu/page.tsx` + `app/o-klubu/kuca-slavnih/page.tsx` (ISR `60s`, `/hall-of-fame` → `301` → `/o-klubu`) + `/klub/[slug]` real HTTP `404` (`test:f3-not-found`, `test:f3-seo` PASS); fali browser E2E (`F5`) | `club-profile.spec.ts`: backend klub/slug, profil HTTP 200 i ime u h1, nepoznati slug HTTP 404; `public-flows.spec.ts`: /o-klubu status <400, vidljiv main i čista konzola; tema light/dark nakon reload-a. Ne pokriva sve radnje. | NISKI |
| `/historija` | `/muzej` + `/trofeji` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/muzej/page.tsx` + `app/trofeji/page.tsx` (ISR `60s`); `next/image`, light-mode kontrast, `<h2>` hijerarhija, `canonical`/OG/Twitter, `loading.tsx`; fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /muzej i /trofeji HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/stadion` | `/o-klubu` | Javno | `IMPLEMENTIRANO (neverifikovano)` | Pokriveno unutar `/o-klubu` i `/klub/[slug]` (`canonical`/OG/Twitter, ISR `60s`); fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /o-klubu HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/omladinski-pogon` | `/p/[slug]` (CMS) | Javno | `IMPLEMENTIRANO (neverifikovano)` | Dinamička CMS stranica `/p/[slug]` sa svih 17 widgeta i real `404`; fali browser E2E (`F5`) | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/galerija` | `/galerija` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/galerija/page.tsx` (ISR `60s`); `canonical`/OG/Twitter, `error.tsx`; fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /galerija HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/galerija/:id` | `/galerija/[slug]` | Javno | `VERIFIKOVANO (mock)` | `F3-1` (`1f33f40`) + `F3-3` (`7d76f85`) + `F3-4` (`6b172e6`): real HTTP `404`/`200`, `<main>`, light-mode kontrast, `next/image` `priority`, OG/Twitter/canonical (`test:f3-not-found` PASS); čeka `F5` staging E2E | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/sponzori` | `/sponzori` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/sponzori/page.tsx` (ISR `60s`); `next/image`, light-mode kontrast, sigurni eksterni linkovi, `canonical`/OG/Twitter, `loading.tsx`; fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /sponzori HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/clanstvo` | `/clanstvo` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `F2-2` (`c47c925`) + `F3-0` (`fd4d6fc`) + `F3-3` + `F3-4`: `/api/auth/join-membership` BFF hardening, Monri checkout, QR kartica, `canonical`, `loading.tsx`/`error.tsx` (`test:f2-membership` PASS); čeka `F5` staging/Monri E2E; audit punog JSON-a 46757027350; CI dokaz 2026-12-05, run 47582747728 | Članstvo: digest/BAM, povrat potvrde i QR; vanjski Monri mock. {{ci:membership-ticketing.spec.ts::Membership online checkout via Monri bridge activates membership and unlocks QR card}} {{sha256:9e8b4a2789307b5dd0f81f6413992f9f53a0d813777bc35e0e833161973d9c7e}} {{scope:mock Monri}} | NISKI |
| `/clanstvo/uspjeh` | `/clanstvo?paid=1` + `/placanje/monri` | Javno | `VERIFIKOVANO (mock)` | `F2-2` (`c47c925`): potvrda isključivo putem `/payments/membership/confirm-session`, pokriveni success/cancel/failure/expired-session (401) i refresh idempotencija; čeka `F5` staging/Monri E2E | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/ulaznice` | `/ulaznice` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `F2-3` + `F3-3`: rezervacija/kupovina bez klijentske cijene, Monri checkout + sezonska karta, QR ulaznica, 128-bit entropija + `404` zaštita tuđih narudžbi, `canonical`, `loading.tsx`/`error.tsx` (`test:f2-ticketing` PASS); čeka `F5` staging/Monri E2E; audit punog JSON-a 46757027350; CI dokaz 2026-12-05, run 47582747728 | Odabir kategorije, digest/BAM, povrat potvrde i QR; vanjski Monri mock. {{ci:membership-ticketing.spec.ts::Ticketing online purchase via Monri confirms order from backend and unlocks QR ticket}} {{sha256:9e8b4a2789307b5dd0f81f6413992f9f53a0d813777bc35e0e833161973d9c7e}} {{scope:mock Monri}} | NISKI |
| `/ulaznice/uspjeh` | `/ulaznice?paid=1` + `/placanje/monri` | Javno | `VERIFIKOVANO (mock)` | `F2-3`: potvrda isključivo putem `/payments/tickets/confirm-session`, pokriveni success+QR/cancel/failure/expired-session (401) i refresh idempotencija; čeka `F5` staging/Monri E2E | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/kontakt` | `/kontakt` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/kontakt/page.tsx` (ISR `60s`); BFF kontakt forma, `canonical`/OG/Twitter, `loading.tsx`; fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /kontakt HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/pretraga` | `/pretraga` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/pretraga/page.tsx`; `robots: noindex, follow`, `canonical`, `loading.tsx` (`test:f3-seo` PASS); fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /pretraga HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/stranica/:slug` | `/p/[slug]` | Javno | `VERIFIKOVANO (mock)` | `F3-1` (`1f33f40`) + `F3-2` (`3645be1`) + `F3-3` (`7d76f85`): real HTTP `404`/`200`, svih 17 CMS widgeta sanitizirano, `error.tsx`, OG/Twitter/canonical (`test:f3-not-found`, `test:f3-cms` PASS); čeka `F5` staging E2E | `cms-fixtures.spec.ts`: dva seedana objavljena sluga vraćaju backend status PUBLISHED i HTTP 200 s tačnim naslovom. Ne provjerava svih 17 widgeta u browseru. | NISKI |
| `/aplikacija` | `/aplikacija` | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/aplikacija/page.tsx`; `F-B-001` relativni `/api/backend` APK link + `canonical`/OG/Twitter (`test:f0-bff` PASS), fali browser E2E (`F5`); audit punog JSON-a 46757027350 | `public-flows.spec.ts`: /aplikacija HTTP status <400, vidljiv main, bez neočekivanih console grešaka; samo učitavanje, ne dokaz funkcionalnog pariteta. | NISKI |
| `/prijava` | `/prijava` | Javno | `VERIFIKOVANO (mock)` | `F0-3` (Open Redirect zatvoren) + `F3-4` (`<h1>`, `htmlFor`/`id`, `noindex`) + `F4-6` (`resolvePostLoginDestination` šalje `Član` → `/moj-racun`, `Q4`; `test/f4-6-member-portal.test.mjs` PASS); čeka `F5` staging E2E | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/privatnost` | `/p/privatnost` (CMS) | Javno | `IMPLEMENTIRANO (neverifikovano)` | CMS sadržaj preko verifikovanog `/p/[slug]` renderera + `SafeCmsHtml`; fali browser E2E (`F5`) | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/uslovi` | `/p/uslovi` (CMS) | Javno | `IMPLEMENTIRANO (neverifikovano)` | CMS sadržaj preko verifikovanog `/p/[slug]` renderera + `SafeCmsHtml`; fali browser E2E (`F5`) | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |

---

## 3. Admin i role rute (43 Vite rute)

| Vite ruta | Next ruta | Uloga / dozvola | Status | Dokaz | Šta test dokazuje | Rizik |
|---|---|---|---|---|---|---|
| `/admin` | `/admin` | Auth (svi osim `Član`) | `VERIFIKOVANO (mock)` | `F4-0`–`F4-4`: fail-closed `AdminLayout` + `AdminDashboard`, `ModeratorDashboard`, `WriterDashboard`, `CommentatorDashboard`, `Redar` → `/admin/scan`, `Član` → `/moj-racun` (`test:f4-rbac-matrix`, `test:f4-rbac` PASS); čeka `F5` staging E2E | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/analitika` | `/admin/analitika` | `analytics.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/analitika/page.tsx`; RBAC gate aktivan (`F4-0`), čeka `F5` E2E | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/vijesti` | `/admin/vijesti` | `news.manage` / `news.submit` / `news.approve` | `IMPLEMENTIRANO (neverifikovano)` | `F4-3` (`16d909e`): `WriterDashboard` + čisti RBAC prikaz akcija bez sirovih ključeva (`test/f4-3-writer-tiptap.test.mjs` PASS); audit punog JSON-a 46757027350 | Samo učitavanje/ruta ili RBAC; nije dokaz funkcionalnog pariteta. Potrebne asercije u `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/vijesti/nova` | `/admin/vijesti/novo` | `news.manage` | `VERIFIKOVANO (mock)` | `F4-3` (`16d909e`): `@tiptap/*@3.35.0` WYSIWYG + Media Picker + `sanitizeNewsHtml()` + `toSafeVideoEmbedUrl()` + mobile round-trip dokaz | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/vijesti/:id` | `/admin/vijesti/[id]/uredi` | `news.manage` | `VERIFIKOVANO (mock)` | `F4-3` (`16d909e`): Tiptap WYSIWYG + mobile-safe round-trip (`mobile/src/lib/html-text.ts`) + BFF 401 refresh (`F0`) | `writer-tiptap.spec.ts`: nakon kreiranja, ako redirect ide na edit, reload provjerava naslov, H2 i strong; alternativni list branch samo naslov. Zadnji puni run je pao; nema promocije. | NISKI |
| `/admin/kategorije` | `/admin/kategorije` | `categories.read` | `NIJE POČETO` | Nema standalone Vite niti Next stranice; djelimična polja kategorija nisu dokaz samostalnog CRUD-a. F-PAR-006-E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/matches` | `/admin/takmicenja` | `matches.read` | `U TOKU` | Vite `matches` preusmjerava u competitions; Next redirect vodi u `/admin/takmicenja`; funkcionalni paritet tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/utakmice/:id` | `/admin/utakmice/[id]` | `matches.update` | `U TOKU` | Ne postoji navedena zasebna ruta; Vite/Next imaju match report i edition hub, ali puna ekvivalentnost nije dokazana. F-PAR-006-K. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/utakmice/:id/uzivo` | `/admin/live/[id]` | `live.manage` | `VERIFIKOVANO (mock)` | `F4-4` (`048570e`): `LiveMatchDesk` + `CommentatorDashboard`, ≥48px touch targeti, `/realtime` reconnect status, `createLiveSingleFlightGuard()` idempotencija (`test/f4-4-commentator-live.test.mjs` PASS) | `match-center-realtime.spec.ts`: komentator desk i javni meč HTTP 101, match:join i dostava komentara bez reload-a; ne provjerava sve live operacije. | NISKI |
| `/admin/clubs` | `/admin/klub` | `clubs.read` | `IMPLEMENTIRANO (neverifikovano)` | Vite clubs list i Next `app/admin/klub/page.tsx`; RBAC i CRUD tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/takmicenja` | `/admin/takmicenja` | `competitions.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/takmicenja/page.tsx`; CRUD postoji, neverifikovan | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/competitions` | `/admin/takmicenja` | `seasons.read` | `IMPLEMENTIRANO (neverifikovano)` | Vite CompetitionsAdminPage i Next CompetitionsAdmin prikazuju sezone u hubu; funkcionalni paritet nepromovisan. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/tabela` | `/admin/tabela` | `standings.read` | `NIJE POČETO` | Nema standalone Vite niti Next admin rute za tabelu; ekvivalent funkcije nije dokazan. F-PAR-006-F. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/players` | `/admin/klub` | `players.read` | `IMPLEMENTIRANO (neverifikovano)` | Vite `players` preusmjerava u clubs; Next redirect vodi u klub hub; detalj igrača još nije dokazan. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/igraci/:id` | `/admin/igraci/[id]` | `players.update` | `U TOKU` | Ne postoji zasebni Vite/Next player ID route; oba club huba imaju igrače i forme, ali direktni detalj nije dokazan. F-PAR-006-H. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/ekipe` | `/admin/ekipe` | `squads.read` | `U TOKU` | Ne postoji navedena samostalna ruta; Vite i Next club hub imaju formation/squad tab, ali ekvivalent nije dokazan. F-PAR-006-G. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/osoblje` | `/admin/osoblje` | `staff.read` | `NIJE POČETO` | Nema standalone Vite niti Next admin rute za osoblje; funkcija nije dokazana. F-PAR-006-D. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/galerija` | `/admin/galerija` | `gallery.read` | `U TOKU` | `app/admin/galerija/page.tsx`; fali multi-file drag&drop upload sa progresom (`F-PAR-005`) | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/gallery/:id/edit` | `/admin/galerija/[id]/uredi` | `gallery.update` | `U TOKU` | Vite gallery editor i Next `app/admin/galerija/[id]/uredi/page.tsx`; funkcionalni paritet tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/mediji` | `/admin/mediji` | `uploads.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/mediji/page.tsx`; biblioteka postoji, `no-store` problem na slikama (`F-SEC-002`) | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/cms` | `/admin/cms` | `pages.read` | `U TOKU` | Vite CMS hub i Next `app/admin/cms/page.tsx`; podrazumijevani tab Stranice, funkcionalni paritet tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | VISOK |
| `/admin/cms/pages/:id` | `/admin/cms/pages/[id]` | `pages.update` | `U TOKU` | Vite CMS page builder i Next `app/admin/cms/pages/[id]/page.tsx`; funkcionalni paritet tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | VISOK |
| `/admin/navigacija` | `/admin/navigacija` | `navigation.read` | `U TOKU` | Ne postoji navedena samostalna ruta; Vite CMS hub i Next CMS MenuPanel imaju meni, ali tab još nije pokriven axe-om. F-PAR-006-I. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/sponzori` | `/admin/sponzori` | `sponsors.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/sponzori/page.tsx`; CRUD postoji, neverifikovan | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/trofeji` | `/admin/trofeji` | `trophies.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/trofeji/page.tsx`; CRUD postoji, neverifikovan | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/club-timeline` | `/admin/timeline` | `timeline.read` | `IMPLEMENTIRANO (neverifikovano)` | Vite club timeline i Next `app/admin/timeline/page.tsx`; funkcionalni paritet tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/stadion` | `/admin/stadion` | `stadium.read` | `U TOKU` | Ne postoji navedena samostalna ruta; Vite i Next club hub imaju stadium tab, ali tab još nije pokriven axe-om. F-PAR-006-J. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/membership` | `/admin/clanstvo-admin` | `membership.read` | `IMPLEMENTIRANO (neverifikovano)` | Vite membership i Next `app/admin/clanstvo-admin/page.tsx`; funkcionalni paritet tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/membership` | `/admin/clanstvo-admin` | `membership.read` | `IMPLEMENTIRANO (neverifikovano)` | Vite MembershipAdminPage i Next MembershipAdmin s listom članova; isti ekran kao red članstva, funkcionalni paritet nepromovisan. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/ticketing` | `/admin/ulaznice-admin` | `tickets.read` | `IMPLEMENTIRANO (neverifikovano)` | Vite ticketing i Next `app/admin/ulaznice-admin/page.tsx`; funkcionalni paritet tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/ulaznice/skener` | `/admin/scan` | `admissions.scan` (`Redar`) | `VERIFIKOVANO (mock)` | `F4-5` (`5f850c7`): full-screen kiosk bez admin sidebara, kamera QR (`jsqr@1.4.0` + `BarcodeDetector`), ručni fallback, brojač i zadnjih 10 skenova (`test/f4-5-redar-scanner.test.mjs` PASS) | `redar-scanner.spec.ts`: realni validate zahtjevi 201 USED, duplicate 400, neispravan 404, reset i ponovni 201; nema dohvaćanja users/membership/admin orders niti emaila nosioca u DOM-u. Kamera nije testirana. | NISKI |
| `/admin/newsletter` | `/admin/komunikacije` | `newsletter.read` / `newsletter.manage` | `IMPLEMENTIRANO (neverifikovano)` | `F4-2` (`c0f68b8`): zatvoren `F-RBAC-003` (0 HTTP 403 za Moderatora), `EmailLogPanel` (`settings.read`), CSV eksport (`test:f4-2` 4/4 PASS); audit punog JSON-a 46757027350 | Samo učitavanje/ruta ili RBAC; nije dokaz funkcionalnog pariteta. Potrebne asercije u `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/contact` | `/admin/komunikacije?tab=contact` | `contact.read` | `IMPLEMENTIRANO (neverifikovano)` | Vite contact preusmjerava u comms tab; Next `CommunicationsAdmin` obrađuje `tab=contact`; funkcionalni paritet tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/ankete` | `/admin/ankete` | `polls.read` | `NIJE POČETO` | Nema standalone Vite niti Next rute za ankete; zahtjev matrice nije potvrđen kao Vite paritet. F-PAR-006-A. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/video` | `/admin/video` | `videos.read` | `NIJE POČETO` | Nema standalone Vite niti Next video admin rute; zahtjev matrice nije potvrđen kao Vite paritet. F-PAR-006-C. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/audio` | `/admin/audio` | `audio.read` | `NIJE POČETO` | Nema standalone Vite niti Next audio admin rute; zahtjev matrice nije potvrđen kao Vite paritet. F-PAR-006-B. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/korisnici` | `/admin/korisnici` | `users.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/korisnici/page.tsx`; CRUD postoji, neverifikovan | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/uloge` | `/admin/korisnici?tab=roles` | `rbac.read` / `rbac.update` | `VERIFIKOVANO (mock)` | `F4-1` (`99b429b`): 6-domenska harmonika za svih 41 backend dozvola sa pretragom u `RoleEditor` (`test/f4-1-admin-dashboard.test.mjs` PASS) | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/postavke` | `/admin/postavke` | `settings.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/postavke/page.tsx` (202L); fali E2E i verifikacija Monri/SMTP tabova | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/obavijesti` | `/admin/notifications` | Auth (staff) | `VERIFIKOVANO (mock)` | `F4-0` (`74e34ad`): `NotificationBell` sa 30s BFF pollingom (`Q3`) + stranica obavijesti (`test:f4-rbac` PASS) | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/app-releases` | `/admin/app-releases` | `app_releases.read` | `IMPLEMENTIRANO (neverifikovano)` | Vite i Next app-releases stranica; funkcionalni paritet tek treba E2E. | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | SREDNJI |
| `/admin/audit` | `/admin/audit` | `audit.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/audit/page.tsx`; pregled logova postoji, neverifikovan | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |
| `/admin/profil` | `/admin/profil` | Auth (staff) | `VERIFIKOVANO (mock)` | `F4-6`: čist staff profil; `Član` (0 admin dozvola) je blokiran iz `/admin/*` i usmjeren na `/moj-racun` (`Q4`) | Nema auditiranog CI toka za promociju; vidi `F6-ROUTE-EVIDENCE-AUDIT.md`. | NISKI |

---

## 4. Next-only rute i mrtvi linkovi (van 70 Vite ruta)

| Next ruta / link | Status | Dokaz | Akcija |
|---|---|---|---|
| `/admin/loyalty` (stavka u `admin-nav.ts`) | **`VERIFIKOVANO` (sakriveno iza `FEATURE_PREMIUM_MODULES` flaga; nije obrisano)** | Grep dokaz (`frontend/`, `frontend-next/`, `mobile/`, `backend/`) da je ruta mrtva; `proxy.ts` vraća 404 + `admin-nav.ts` `featureFlag: 'premium'` (`test/theme-and-flags.test.mjs`, `test:f1`) | Predloženo brisanje u `F8` (`P-F8-01` u `08-DECISIONS-AND-OPEN-QUESTIONS.md`). |
| `/premium/*`, `/admin/shop` | **`VERIFIKOVANO` (sakriveno iza `FEATURE_PREMIUM_MODULES` flaga)** | `lib/feature-flags.ts`, `proxy.ts` (404 kad je flag off; 200/307 kad je on), `admin-nav.ts` (`test:f1`) | Odluka `Q1` zatvorena i verifikovana u `F1-2`. |
| `/moj-racun` (portal za `Član`, `Q4`) | **`VERIFIKOVANO (mock)` (`F4-6`)** | `app/moj-racun/page.tsx` (`noindex`), `MemberPortalClient.tsx` (QR kartica, plaćene QR ulaznice, postavke obavijesti), `proxy.ts` redirect, IDOR `403`/`404` dokaz (`test:f4-6` 6/6 PASS) | Čeka `F5` staging E2E. |
| `/api/health` | `VERIFIKOVANO (dokaz: F0-3, test/f0-bff-security.integration.mjs 200 ok + no-store)` | `frontend-next/app/api/health/route.ts` | Spremno za Docker/Coolify healthcheck u `F7-1`. |

---

## 5. `F3-3` Revizija javnih URL-ova, `301` redirect mapa i SEO paritet (`frontend/src` + `backend/src/seo`)

### 5.1 Kompletna tabela svih javnih URL-ova iz Vite (`frontend/src/router/public-layout-routes.tsx` i `app-routes.tsx`)

| Stari Vite URL (i indeksabilne/funkcionalne query varijante) | Novi Next URL | HTTP status | Kanonički & robots tretman |
|---|---|---|---|
| `/` | `/` | `200` | `canonical: /`, `index, follow`, `SportsOrganization` JSON-LD |
| `/o-klubu` | `/o-klubu` | `200` | `canonical: /o-klubu`, `index, follow` |
| `/o-klubu/kuca-slavnih` | `/o-klubu/kuca-slavnih` | `200` | `canonical: /o-klubu/kuca-slavnih`, `index, follow` |
| `/hall-of-fame` *(promijenjena / legacy alias)* | `/o-klubu` | **`301`** (`next.config.mjs`) → `200` | `301 Moved Permanently` (bez 404); isključeno iz `sitemap.xml` |
| `/vijesti` | `/vijesti` | `200` | `canonical: /vijesti`, `index, follow` |
| `/vijesti/:slug` | `/vijesti/[slug]` | `200` (`404` ako ne postoji) | `canonical: /vijesti/<slug>`, `Article` JSON-LD, `noindex` na `404` |
| `/galerija` | `/galerija` | `200` | `canonical: /galerija`, `index, follow` |
| `/galerija/:slug` | `/galerija/[slug]` | `200` (`404` ako ne postoji) | `canonical: /galerija/<slug>`, `noindex` na `404` |
| `/sponzori` | `/sponzori` | `200` | `canonical: /sponzori`, `index, follow` |
| `/trofeji` | `/trofeji` | `200` | `canonical: /trofeji`, `index, follow` |
| `/tim` | `/tim` | `200` | `canonical: /tim`, `index, follow` |
| `/klub/:slug` | `/klub/[slug]` | `200` (`404` ako ne postoji) | `canonical: /klub/<slug>`, `noindex` na `404` |
| `/igrac/:id` | `/igrac/[id]` | `200` (`404` ako ne postoji) | `canonical: /igrac/<id>`, `noindex` na `404` |
| `/liga` | `/liga` | `200` | `canonical: /liga`, `index, follow` |
| `/utakmice/:id` | `/utakmice/[id]` | `200` (`404` ako ne postoji) | `canonical: /utakmice/<id>`, `noindex` na `404` |
| `/live/:id` | `/live/[id]` | `200` (`404` ako ne postoji) | `canonical: /live/<id>`, `noindex` na `404` |
| `/kontakt` | `/kontakt` | `200` | `canonical: /kontakt`, `index, follow` |
| `/muzej` | `/muzej` | `200` | `canonical: /muzej`, `index, follow` |
| `/clanstvo` (+ `?paid=1&provider=&session_id=`, `?cancelled=1`) | `/clanstvo` | `200` | `canonical: /clanstvo` (query povrata ne stvara dupli indeks) |
| `/ulaznice` (+ `?paid=1&provider=&session_id=&kind=season`, `?cancelled=1`) | `/ulaznice` | `200` | `canonical: /ulaznice` (query povrata ne stvara dupli indeks) |
| `/aplikacija` | `/aplikacija` | `200` | `canonical: /aplikacija`, `index, follow` |
| `/p/:slug` | `/p/[slug]` | `200` (`404` ako ne postoji) | `canonical: /p/<slug>`, `noindex` na `404` |
| `/pretraga` (+ `?q=...`) | `/pretraga` | `200` | `canonical: /pretraga`, `robots: noindex, follow` |
| `/prijava` (+ `?next=...`) | `/prijava` | `200` | `robots: noindex, nofollow`, zabranjeno u `robots.txt` |
| `/placanje/monri` (+ `?sid=...`) | `/placanje/monri` | `200` | `robots: noindex, nofollow`, zabranjeno u `robots.txt` |
| `/newsletter/unsubscribe` (+ `?token=...`) | `/newsletter/unsubscribe` | `200` | `robots: noindex, nofollow`, zabranjeno u `robots.txt` |
| `/platforma` | `/platforma` | `200` | `canonical: /platforma` |
| *Svih 33 promijenjene admin legacy rute* (`/admin/login`, `/admin/news`, ...) | *Kanonske BS admin rute* | **`301`** (`next.config.mjs`) | Permanentni `301` redirect; `/admin/` blokirano u `robots.txt` |

### 5.2 SEO, JSON-LD, `sitemap.xml` i `robots.txt` — poređenje i dokumentovane razlike vs Vite i `backend/src/seo`

| Element | Vite (`frontend/src/components/seo`) + `backend/src/seo` | Next.js (`frontend-next/app`) | Razlike i obrazloženje |
|---|---|---|---|
| Metadata (`title`, `description`, `canonical`, OG, Twitter) | Klijentski `useEffect` (`Seo.tsx`) + backend `/seo/share` za crawlere | SSR `<head>` (`metadataBase`, `alternates.canonical`, `openGraph` `bs_BA`, `twitter: summary_large_image`) | **Poboljšanje bez regresije:** Next servira potpun SSR `<head>` na prvom odgovoru za sve crawlere i društvene mreže bez potrebe za klijentskom hidratacijom. |
| JSON-LD | `SportsOrganization` na `/`; `Article` na `/vijesti/:slug` | Identičan `SportsOrganization` na `/` i `Article` na `/vijesti/[slug]` (`lib/seo-json-ld.ts` sa `serializeJsonLd` XSS escapeom) | **100% paritet** + dodatna zaštita od `</script>` izlaza u JSON-LD payloadu. |
| `sitemap.xml` | `backend/src/seo/seo-sitemap.util.ts` (`/api/v1/sitemap.xml`): statičke + news + galleries + players + `#id` fragmenti + `/hall-of-fame` | `frontend-next/app/sitemap.ts` (`/sitemap.xml`): statičke + published news + published galleries + aktivni igrači + objavljene CMS `/p/[slug]` stranice | **Namjerne SEO ispravke:** (1) `/hall-of-fame` uklonjen iz sitemapa jer je `301` redirect; (2) `#id` fragmenti za timeline/HoF/muzej nisu uključeni jer ih Google ignoriše kao zasebne URL-ove; (3) dodane `/aplikacija` i objavljene CMS `/p/[slug]` stranice; backend `/api/v1/sitemap.xml` ostaje netaknut. |
| `robots.txt` | `backend/src/seo/seo.service.ts` (`Allow: /` + `Sitemap: .../api/v1/sitemap.xml`; ili `Disallow: /` ako `seo.robotsIndex === 'false'`) | `frontend-next/app/robots.ts` (`/robots.txt`): poštuje `seo.robotsIndex === 'false'`, inače `Allow: /`, eksplicitni `Disallow` za `/admin/`, `/api/`, `/prijava`, `/placanje/`, `/newsletter/unsubscribe`, i `Sitemap: <siteUrl>/sitemap.xml` | **Poboljšanje:** sprečava crawl admin/API/auth/payment putanja i pokazuje na root `/sitemap.xml` na istom domenu; poštuje isto `seo.robotsIndex` podešavanje iz backenda. |
| Jezički model (`bs`/`en`) | Cookie/localStorage bez `/[lang]` prefiksa | Identično Vite-u (bez `/[lang]`; prijedlog `/[lang]` ostaje u `09-BACKLOG-OUT-OF-SCOPE.md`) | **100% paritet** prema korisničkom zahtjevu. |

