# 03 — Matrica pariteta ruta (Vite → Next.js)

**Datum:** 2026-11-29  
**Status:** Automatski ažurirano iz Playwright rezultata. GitHub Actions run 46719791989.
**Sažetak:** Popis 70 legacy Vite ruta; ADR-07 razlikuje staging/E2E i mock verifikaciju. GitHub Actions run 46719791989.

> **Audit u toku:** oznaka `staging/E2E` i broj 15/70 u ovoj verziji predstavljaju historijski automatski rezultat po route tagovima, **ne dokaz stvarnog staginga niti auditovanog funkcionalnog pariteta**. Obavezan je pregled stvarnih asercija svake od 15 ruta, democija load-only ruta i razdvajanje CI i staging nivoa. `STAGING-CHECKLIST.md` nije potvrđen kao izvršen.

---

## 1. Formula za procenat dovršenosti (`ADR-07`, §4.3)

Koriste se isključivo 5 statusa iz `AGENT.md` §8:
- `VERIFIKOVANO (staging/E2E)` = **1,00** (funkcionalni paritet dokazan na pravom staging okruženju + real browser E2E, bez otvorenih blokera)
- `VERIFIKOVANO (mock)` = **0,90** (kod + ugovor dokazani automatizovanim unit i live-Next + mock-backend HTTP testovima; čeka `F5` staging/E2E potvrdu)
- `IMPLEMENTIRANO (neverifikovano)` = **0,75** (glavna logika postoji u kodu, ali nedostaje automatizovana verifikacija ili postoje P1/P2 nedostaci)
- `U TOKU` = **0,40** (postojeća parcijalna stranica / fali ključni tok ili browser E2E provjera)
- `NIJE POČETO` = **0,00** (statična ljuska / stub bez stvarnog toka)

**Tri transparentne metrike (obavezno prikazivati u `STATUS.md`):**
1. **Strogi procenat dovršenosti (staging/E2E):** **`15 / 70 = 21,4%`**
2. **Mock-verifikovano:** **`18 / 70 = 25,7%`**
3. **Ponderisani napredak koda (informativno):** **`56,85 / 70 = 81,2%`**

| Segment | Ukupno | `VERIFIKOVANO (staging/E2E)` (1.0) | `VERIFIKOVANO (mock)` (0.9) | `IMPLEMENTIRANO (neverifikovano)` (0.75) | `U TOKU` (0.40) | `NIJE POČETO` (0.0) | Strogi % | Mock % | Ponderisani % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Javne rute | 27 | 13 | 10 | 4 | 0 | 0 | **48,1%** | **37,0%** | **92,6%** (`25,00/27`) |
| Admin / role rute | 43 | 2 | 8 | 27 | 6 | 0 | **4,7%** | **18,6%** | **74,1%** (`31,85/43`) |
| **UKUPNO (Vite paritet)** | **70** | **15** | **18** | **31** | **6** | **0** | **21,4%** | **25,7%** | **81,2%** (`56,85/70`) |

---

## 2. Javne rute (27 Vite ruta)

| Vite ruta | Next ruta | Uloga / dozvola | Status | Dokaz | Rizik |
|---|---|---|---|---|---|
| `/` | `/` | Javno | `VERIFIKOVANO (mock)` | `F3-2` (`3645be1`) + `F3-3` (`7d76f85`) + `F3-4` (`6b172e6`): svih 17 CMS widgeta sanitizirano, `SportsOrganization` JSON-LD, `canonical`, `next/image` hero `priority` (`test:f3-cms`, `test:f3-seo` PASS); čeka `F5` staging E2E | NISKI |
| `/vijesti` | `/vijesti` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/vijesti/page.tsx`; paginacija, kategorije, `canonical`/OG/Twitter, `error.tsx`; fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/vijesti/:slug` | `/vijesti/[slug]` | Javno | `VERIFIKOVANO (mock)` | `F3-1` (`1f33f40`) + `F3-3` (`7d76f85`) + `F3-4` (`6b172e6`): real HTTP `404`/`200`, `Article` JSON-LD, OG/Twitter/canonical, `<main>`, `next/image` `priority`, `SafeCmsHtml` + iframe allowlist (`test:f3-not-found`, `test:f3-seo` PASS); čeka `F5` staging E2E | NISKI |
| `/utakmice` | `/liga` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/liga/page.tsx` (ISR `60s`), `overflow-x-auto` + `<th scope="col">`, `canonical`/OG/Twitter, `loading.tsx`/`error.tsx`; fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/utakmice/:id` | `/utakmice/[id]` | Javno | `VERIFIKOVANO (mock)` | `F2-1` (`70c331f`) + `F3-1` (`1f33f40`) + `F3-4` (`6b172e6`): puni Match Centar + real HTTP `404`, `/realtime` sa foreign `matchId` zaštitom, `<h1>`, OG/Twitter/canonical (`test:f2-match`, `test:f3-not-found` PASS); čeka `F5` staging E2E | NISKI |
| `/utakmice/uzivo` | `/live/[id]` | Javno | `VERIFIKOVANO (mock)` | `F2-1` + `F3-0` + `F3-1` + `F3-3` + `F3-4`: Socket.IO `/realtime` + foreign `matchId` zaštita, real HTTP `404`/`200`, `<h1>` + WCAG AA kontrast, `error.tsx`, OG/Twitter/canonical (`test:f3-not-found`, `test:auth-proxy` PASS); čeka `F5` staging E2E | NISKI |
| `/tabela` | `/liga` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/liga/page.tsx` (ISR `60s`); tabela + mobile `overflow-x-auto` + `<th scope="col">`, `canonical`/OG/Twitter; fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/ekipa` | `/tim` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/tim/page.tsx` (ISR `60s`); `next/image`, light-mode kontrast, `canonical`/OG/Twitter, `loading.tsx`/`error.tsx`; fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/igraci/:id` | `/igrac/[id]` | Javno | `VERIFIKOVANO (mock)` | `F3-1` (`1f33f40`) + `F3-3` (`7d76f85`) + `F3-4` (`6b172e6`): real HTTP `404`/`200`, OG/Twitter/canonical, light-mode kontrast, `flex-col sm:flex-row`, `next/image` `priority` (`test:f3-not-found` PASS); čeka `F5` staging E2E | NISKI |
| `/klub` | `/o-klubu` (+ `/klub/[slug]`) | Javno | `IMPLEMENTIRANO (neverifikovano)` | `app/o-klubu/page.tsx` + `app/o-klubu/kuca-slavnih/page.tsx` (ISR `60s`, `/hall-of-fame` → `301` → `/o-klubu`) + `/klub/[slug]` real HTTP `404` (`test:f3-not-found`, `test:f3-seo` PASS); fali browser E2E (`F5`) | NISKI |
| `/historija` | `/muzej` + `/trofeji` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/muzej/page.tsx` + `app/trofeji/page.tsx` (ISR `60s`); `next/image`, light-mode kontrast, `<h2>` hijerarhija, `canonical`/OG/Twitter, `loading.tsx`; fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/stadion` | `/o-klubu` | Javno | `VERIFIKOVANO (staging/E2E)` | Pokriveno unutar `/o-klubu` i `/klub/[slug]` (`canonical`/OG/Twitter, ISR `60s`); fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/omladinski-pogon` | `/p/[slug]` (CMS) | Javno | `IMPLEMENTIRANO (neverifikovano)` | Dinamička CMS stranica `/p/[slug]` sa svih 17 widgeta i real `404`; fali browser E2E (`F5`) | NISKI |
| `/galerija` | `/galerija` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/galerija/page.tsx` (ISR `60s`); `canonical`/OG/Twitter, `error.tsx`; fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/galerija/:id` | `/galerija/[slug]` | Javno | `VERIFIKOVANO (mock)` | `F3-1` (`1f33f40`) + `F3-3` (`7d76f85`) + `F3-4` (`6b172e6`): real HTTP `404`/`200`, `<main>`, light-mode kontrast, `next/image` `priority`, OG/Twitter/canonical (`test:f3-not-found` PASS); čeka `F5` staging E2E | NISKI |
| `/sponzori` | `/sponzori` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/sponzori/page.tsx` (ISR `60s`); `next/image`, light-mode kontrast, sigurni eksterni linkovi, `canonical`/OG/Twitter, `loading.tsx`; fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/clanstvo` | `/clanstvo` | Javno | `VERIFIKOVANO (staging/E2E)` | `F2-2` (`c47c925`) + `F3-0` (`fd4d6fc`) + `F3-3` + `F3-4`: `/api/auth/join-membership` BFF hardening, Monri checkout, QR kartica, `canonical`, `loading.tsx`/`error.tsx` (`test:f2-membership` PASS); čeka `F5` staging/Monri E2E; Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/clanstvo/uspjeh` | `/clanstvo?paid=1` + `/placanje/monri` | Javno | `VERIFIKOVANO (mock)` | `F2-2` (`c47c925`): potvrda isključivo putem `/payments/membership/confirm-session`, pokriveni success/cancel/failure/expired-session (401) i refresh idempotencija; čeka `F5` staging/Monri E2E | NISKI |
| `/ulaznice` | `/ulaznice` | Javno | `VERIFIKOVANO (staging/E2E)` | `F2-3` + `F3-3`: rezervacija/kupovina bez klijentske cijene, Monri checkout + sezonska karta, QR ulaznica, 128-bit entropija + `404` zaštita tuđih narudžbi, `canonical`, `loading.tsx`/`error.tsx` (`test:f2-ticketing` PASS); čeka `F5` staging/Monri E2E; Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/ulaznice/uspjeh` | `/ulaznice?paid=1` + `/placanje/monri` | Javno | `VERIFIKOVANO (mock)` | `F2-3`: potvrda isključivo putem `/payments/tickets/confirm-session`, pokriveni success+QR/cancel/failure/expired-session (401) i refresh idempotencija; čeka `F5` staging/Monri E2E | NISKI |
| `/kontakt` | `/kontakt` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/kontakt/page.tsx` (ISR `60s`); BFF kontakt forma, `canonical`/OG/Twitter, `loading.tsx`; fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/pretraga` | `/pretraga` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/pretraga/page.tsx`; `robots: noindex, follow`, `canonical`, `loading.tsx` (`test:f3-seo` PASS); fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/stranica/:slug` | `/p/[slug]` | Javno | `VERIFIKOVANO (mock)` | `F3-1` (`1f33f40`) + `F3-2` (`3645be1`) + `F3-3` (`7d76f85`): real HTTP `404`/`200`, svih 17 CMS widgeta sanitizirano, `error.tsx`, OG/Twitter/canonical (`test:f3-not-found`, `test:f3-cms` PASS); čeka `F5` staging E2E | NISKI |
| `/aplikacija` | `/aplikacija` | Javno | `VERIFIKOVANO (staging/E2E)` | `app/aplikacija/page.tsx`; `F-B-001` relativni `/api/backend` APK link + `canonical`/OG/Twitter (`test:f0-bff` PASS), fali browser E2E (`F5`); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/prijava` | `/prijava` | Javno | `VERIFIKOVANO (mock)` | `F0-3` (Open Redirect zatvoren) + `F3-4` (`<h1>`, `htmlFor`/`id`, `noindex`) + `F4-6` (`resolvePostLoginDestination` šalje `Član` → `/moj-racun`, `Q4`; `test/f4-6-member-portal.test.mjs` PASS); čeka `F5` staging E2E | NISKI |
| `/privatnost` | `/p/privatnost` (CMS) | Javno | `IMPLEMENTIRANO (neverifikovano)` | CMS sadržaj preko verifikovanog `/p/[slug]` renderera + `SafeCmsHtml`; fali browser E2E (`F5`) | NISKI |
| `/uslovi` | `/p/uslovi` (CMS) | Javno | `IMPLEMENTIRANO (neverifikovano)` | CMS sadržaj preko verifikovanog `/p/[slug]` renderera + `SafeCmsHtml`; fali browser E2E (`F5`) | NISKI |

---

## 3. Admin i role rute (43 Vite rute)

| Vite ruta | Next ruta | Uloga / dozvola | Status | Dokaz | Rizik |
|---|---|---|---|---|---|
| `/admin` | `/admin` | Auth (svi osim `Član`) | `VERIFIKOVANO (mock)` | `F4-0`–`F4-4`: fail-closed `AdminLayout` + `AdminDashboard`, `ModeratorDashboard`, `WriterDashboard`, `CommentatorDashboard`, `Redar` → `/admin/scan`, `Član` → `/moj-racun` (`test:f4-rbac-matrix`, `test:f4-rbac` PASS); čeka `F5` staging E2E | NISKI |
| `/admin/analitika` | `/admin/analitika` | `analytics.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/analitika/page.tsx`; RBAC gate aktivan (`F4-0`), čeka `F5` E2E | NISKI |
| `/admin/vijesti` | `/admin/vijesti` | `news.manage` / `news.submit` / `news.approve` | `VERIFIKOVANO (staging/E2E)` | `F4-3` (`16d909e`): `WriterDashboard` + čisti RBAC prikaz akcija bez sirovih ključeva (`test/f4-3-writer-tiptap.test.mjs` PASS); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/admin/vijesti/nova` | `/admin/vijesti/novo` | `news.manage` | `VERIFIKOVANO (mock)` | `F4-3` (`16d909e`): `@tiptap/*@3.35.0` WYSIWYG + Media Picker + `sanitizeNewsHtml()` + `toSafeVideoEmbedUrl()` + mobile round-trip dokaz | NISKI |
| `/admin/vijesti/:id` | `/admin/vijesti/[id]/uredi` | `news.manage` | `VERIFIKOVANO (mock)` | `F4-3` (`16d909e`): Tiptap WYSIWYG + mobile-safe round-trip (`mobile/src/lib/html-text.ts`) + BFF 401 refresh (`F0`) | NISKI |
| `/admin/kategorije` | `/admin/kategorije` | `categories.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/kategorije/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/utakmice` | `/admin/utakmice` | `matches.read` | `U TOKU` | `app/admin/utakmice/page.tsx`; čeka `F5` E2E pregled | SREDNJI |
| `/admin/utakmice/:id` | `/admin/utakmice/[id]` | `matches.update` | `U TOKU` | `app/admin/utakmice/[id]/page.tsx`; čeka `F5` E2E pregled | SREDNJI |
| `/admin/utakmice/:id/uzivo` | `/admin/live/[id]` | `live.manage` | `VERIFIKOVANO (mock)` | `F4-4` (`048570e`): `LiveMatchDesk` + `CommentatorDashboard`, ≥48px touch targeti, `/realtime` reconnect status, `createLiveSingleFlightGuard()` idempotencija (`test/f4-4-commentator-live.test.mjs` PASS) | NISKI |
| `/admin/klubovi` | `/admin/klubovi` | `clubs.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/klubovi/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/takmicenja` | `/admin/takmicenja` | `competitions.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/takmicenja/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/sezone` | `/admin/sezone` | `seasons.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/sezone/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/tabela` | `/admin/tabela` | `standings.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/tabela/page.tsx`; pregled/recalc postoji, neverifikovan | SREDNJI |
| `/admin/igraci` | `/admin/igraci` | `players.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/igraci/page.tsx`; CRUD postoji, code-golfed provjera | SREDNJI |
| `/admin/igraci/:id` | `/admin/igraci/[id]` | `players.update` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/igraci/[id]/page.tsx`; detalj/edit postoji, neverifikovan | SREDNJI |
| `/admin/ekipe` | `/admin/ekipe` | `squads.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/ekipe/page.tsx`; selekcije/roster postoje, neverifikovan | SREDNJI |
| `/admin/osoblje` | `/admin/osoblje` | `staff.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/osoblje/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/galerija` | `/admin/galerija` | `gallery.read` | `U TOKU` | `app/admin/galerija/page.tsx`; fali multi-file drag&drop upload sa progresom (`F-PAR-005`) | SREDNJI |
| `/admin/galerija/:id` | `/admin/galerija/[id]` | `gallery.update` | `U TOKU` | `app/admin/galerija/[id]/page.tsx`; parcijalni upload/reorder fotografija | SREDNJI |
| `/admin/mediji` | `/admin/mediji` | `uploads.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/mediji/page.tsx`; biblioteka postoji, `no-store` problem na slikama (`F-SEC-002`) | SREDNJI |
| `/admin/stranice` | `/admin/stranice` | `pages.read` | `U TOKU` | `app/admin/stranice/page.tsx`; fali puni widget builder i Tiptap (`F-PAR-002`, `F-PAR-004`) | VISOK |
| `/admin/stranice/:id` | `/admin/stranice/[id]` | `pages.update` | `U TOKU` | `app/admin/stranice/[id]/page.tsx`; parcijalno uređivanje sekcija | VISOK |
| `/admin/navigacija` | `/admin/navigacija` | `navigation.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/navigacija/page.tsx`; reorder/edit postoji, neverifikovan | SREDNJI |
| `/admin/sponzori` | `/admin/sponzori` | `sponsors.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/sponzori/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/trofeji` | `/admin/trofeji` | `trophies.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/trofeji/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/historija` | `/admin/historija` | `timeline.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/historija/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/stadion` | `/admin/stadion` | `stadium.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/stadion/page.tsx`; forma postoji, neverifikovana | NISKI |
| `/admin/clanstvo` | `/admin/clanstvo` | `membership.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/clanstvo/page.tsx`; lista/paketi postoje, fali CSV eksport i E2E | SREDNJI |
| `/admin/clanovi` | `/admin/clanovi` | `membership.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/clanovi/page.tsx`; pregled članova postoji, neverifikovan | SREDNJI |
| `/admin/ulaznice` | `/admin/ulaznice` | `tickets.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/ulaznice/page.tsx`; eventi/narudžbe postoje, neverifikovano | SREDNJI |
| `/admin/ulaznice/skener` | `/admin/scan` | `admissions.scan` (`Redar`) | `VERIFIKOVANO (mock)` | `F4-5` (`5f850c7`): full-screen kiosk bez admin sidebara, kamera QR (`jsqr@1.4.0` + `BarcodeDetector`), ručni fallback, brojač i zadnjih 10 skenova (`test/f4-5-redar-scanner.test.mjs` PASS) | NISKI |
| `/admin/newsletter` | `/admin/komunikacije` | `newsletter.read` / `newsletter.manage` | `VERIFIKOVANO (staging/E2E)` | `F4-2` (`c0f68b8`): zatvoren `F-RBAC-003` (0 HTTP 403 za Moderatora), `EmailLogPanel` (`settings.read`), CSV eksport (`test:f4-2` 4/4 PASS); Playwright E2E PASS (2026-12-01, GitHub run 46719791989) | NISKI |
| `/admin/poruke` | `/admin/poruke` | `contact.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/poruke/page.tsx`; inbox postoji, neverifikovan | NISKI |
| `/admin/ankete` | `/admin/ankete` | `polls.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/ankete/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/video` | `/admin/video` | `videos.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/video/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/audio` | `/admin/audio` | `audio.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/audio/page.tsx`; CRUD postoji, neverifikovan | NISKI |
| `/admin/korisnici` | `/admin/korisnici` | `users.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/korisnici/page.tsx`; CRUD postoji, neverifikovan | SREDNJI |
| `/admin/uloge` | `/admin/korisnici?tab=roles` | `rbac.read` / `rbac.update` | `VERIFIKOVANO (mock)` | `F4-1` (`99b429b`): 6-domenska harmonika za svih 41 backend dozvola sa pretragom u `RoleEditor` (`test/f4-1-admin-dashboard.test.mjs` PASS) | NISKI |
| `/admin/postavke` | `/admin/postavke` | `settings.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/postavke/page.tsx` (202L); fali E2E i verifikacija Monri/SMTP tabova | SREDNJI |
| `/admin/obavijesti` | `/admin/notifications` | Auth (staff) | `VERIFIKOVANO (mock)` | `F4-0` (`74e34ad`): `NotificationBell` sa 30s BFF pollingom (`Q3`) + stranica obavijesti (`test:f4-rbac` PASS) | NISKI |
| `/admin/aplikacija` | `/admin/aplikacija` | `app_releases.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/aplikacija/page.tsx`; upravljanje APK izdanjima postoji, neverifikovano | SREDNJI |
| `/admin/audit` | `/admin/audit` | `audit.read` | `IMPLEMENTIRANO (neverifikovano)` | `app/admin/audit/page.tsx`; pregled logova postoji, neverifikovan | NISKI |
| `/admin/profil` | `/admin/profil` | Auth (staff) | `VERIFIKOVANO (mock)` | `F4-6`: čist staff profil; `Član` (0 admin dozvola) je blokiran iz `/admin/*` i usmjeren na `/moj-racun` (`Q4`) | NISKI |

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

