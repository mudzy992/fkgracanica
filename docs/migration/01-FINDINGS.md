# 01 — Nalazi revizije (Faza 3 — Oblasti A–K)

**Datum:** 2026-11-29  
**Status:** `VERIFIKOVANO (dokaz: direktan pregled koda + pokrenute komande iz §4.2; ažurirano nakon F0, F1, F2 i F3)`  
**Sažetak:** Kompletna revizija `frontend/`, `frontend-next/`, `backend/`, `mobile/` i infrastrukture po oblastima A–K iz §4.1, dopunjena nalazima iz `F1`/`F2-0b` (`F-DAT-002`, `F-SEC-012`, `F-NXT-006`, `F-TST-002`). Ukupno **50 nalaza** (**10 BLOKER**, **17 VISOKA**, **17 SREDNJA**, **6 NISKA**), od čega je **32 zatvoreno (`VERIFIKOVANO (mock)`)** (`11` u `F0`, `5` u `F1`, `2` u `F2`, `5` u `F3`, **`9` u `F4`**: `F-PAR-003`, `F-PAR-004`, `F-PAR-005`, `F-RBAC-001`–`F-RBAC-006`), `2` su završena za javne rute uz preostali browser/font korak u `F5`/`F6` (`F-NXT-003`, `F-NXT-005`), `1` je `PRIHVAĆEN RIZIK` (`F-SEC-012` / `RISK-01`), a otvoren je još samo **1 BLOKER** (`F-INF-001` u `F7`). Svih 6 role dashboarda (`Administrator`, `Moderator`, `Writer`, `Komentator`, `Redar`, `Član`) završeno je bez ikakvih izmjena u `backend/`, `mobile/` i `frontend/`.

---

## 1. Sažetak nalaza po težini i oblasti

| Oblast | Opis | BLOKER | VISOKA | SREDNJA | NISKA | Ukupno |
|---|---|---|---|---|---|---|
| **A** | Vite aplikacija (`frontend/`) — baseline referenca | 0 | 1 | 1 | 1 | **3** |
| **B** | Next aplikacija (`frontend-next/`) — kvalitet i ljuske | 1 | 3 | 1 | 0 | **5** |
| **C** | Paritet javnih i admin ruta i tokova | 1 | 3 | 2 | 0 | **6** |
| **D** | Dashboardi po ulogama i RBAC usklađenost | 0 | 3 | 2 | 1 | **6** |
| **E** | API ugovor i mobilna zavisnost | 0 | 1 | 1 | 1 | **3** |
| **F** | Auth, BFF i sigurnost | 7 | 2 | 2 | 1 | **12** |
| **G** | Next.js kvalitet, caching, SEO, PWA, a11y | 0 | 2 | 3 | 1 | **6** |
| **H** | Infrastruktura, Docker, Coolify i CI | 1 | 1 | 1 | 0 | **3** |
| **I** | Testovi i E2E pokrivenost | 0 | 1 | 1 | 0 | **2** |
| **J** | Podaci, CMS sadržaj, uploadi i redirecti | 0 | 0 | 2 | 0 | **2** |
| **K** | Dug u dokumentaciji i standardima | 0 | 0 | 1 | 1 | **2** |
| **UKUPNO** | | **10** | **17** | **17** | **6** | **50** |

## 2. Top 10 rizika (prioritet za implementaciju)

1. **`F-SEC-001` (BLOKER):** BFF ne prosljeđuje `X-Forwarded-For` → svi web korisnici dijele jedan IP u NestJS throttleru (`100 req/60s`).
2. **`F-SEC-002` (BLOKER):** BFF stavlja `Cache-Control: no-store` na `/uploads/files/*` dok `PublicShell` na svakoj javnoj stranici radi 4 API poziva → rušenje pod opterećenjem.
3. **`F-SEC-003` (BLOKER):** BFF 401 refresh-retry ponovo čita već potrošen `req.body` na `POST`/`PUT`/`PATCH` → `502` / `TypeError` pri isteku 15-minutnog access tokena.
4. **`F-SEC-004` (BLOKER):** `proxy.ts` provjerava samo `fk_access_token`, ignoriše `fk_refresh_token` → korisnici bivaju izbačeni na `/prijava` svakih 15 minuta.
5. **`F-SEC-005` (BLOKER):** Open redirect u `/prijava?next=` (prihvata `//evil.tld`) + nevalidiran `<iframe src>` u `/vijesti/[slug]` (`F-SEC-006`).
6. **`F-SEC-007` (BLOKER):** BFF `/api/backend/[...path]` dopušta direktne pozive na `/auth/login` i `/auth/refresh` (izlaže refresh token u JSON body-ju klijentu) + `/aplikacija` generiše interni `http://backend:3000/...` APK link (`F-B-001`).
7. **`F-INF-001` (BLOKER):** `frontend-next/` nema `Dockerfile`, `docker-compose.yml` gradi Vite, a CI je vezan za zastarjelu granu.
8. **`F-PAR-001` (BLOKER):** 3 ključne javne rute (`/utakmice/[id]`, `/clanstvo`, `/ulaznice`) su statične ljuske bez Monri checkouta, sastava, tajmlajna i live praćenja.
9. **`F-B-002` (VISOKA):** 23 fajla u `frontend-next/` su nečitljivo code-golfana (do 8.697 znakova/linija), `SafeCmsHtml` briše `<img>` i YouTube `<iframe>`, a root `layout.tsx` zove `cookies()` i gasi ISR na svih 56 ruta (`F-NXT-001`).
10. **`F-RBAC-001` (VISOKA):** 4 od 6 uloga (Moderator, Writer, Komentator, Član) nemaju namjenski dashboard, `AdminLayout` je fail-open pri padu `/auth/me`, a Moderator je blokiran od newslettera bez `settings.read`.

---

## 3. Verifikacijske komande izvršene u Fazi 3 (§4.2)

| Komanda | Rezultat | Stvarni izlaz / dokaz |
|---|---|---|
| `npm ci --legacy-peer-deps --no-audit --no-fund` | **PASS** | `1832` paketa instalirano za 47s (warning: `geoip-lite@2.0.3` engine `>=24`, aktuelan Node `22.22.3`). |
| `npm --prefix frontend-next run lint` | **PASS** | 0 grešaka, 0 upozorenja. |
| `npm --prefix frontend-next run typecheck` | **PASS** | `tsc --noEmit` 0 grešaka (privremeni `tsconfig.tsbuildinfo` naknadno obrisan). |
| `npm --prefix frontend-next run build` | **PASS** | Next.js `16.4.6` standalone build; **56/56 ruta označeno `ƒ` (Dynamic)** — 0 statičkih/ISR ruta. |
| `npm --prefix frontend-next run test` | **PASS** | 30/30 node unit + HTTP BFF integracijskih testova prošlo (napomena: `parity` test broji samo postojanje fajlova). |
| `npm --prefix frontend-next run test:e2e` | **BLOKIRANO** | Playwright Chromium nije instaliran u sandboxu, a izlazna mreža dozvoljava samo github/npm/pypi. |
| `npm --prefix frontend run lint && build` | **PASS** | Vite `8.0.5` build prošao; `bundle-budget` PASS. |
| `npm --prefix frontend run test` (uzorak 10 fajlova) | **PASS** | Vitest radi uredno (puni suite od 765 testova nije cijeli pokretan radi vremena). |
| `npm --prefix backend test` | **DJELIMIČNO (61/84 PASS)** | 23 suita pala jer nema generisanog Prisma klijenta / DB / Redis servisa (`prisma generate` traži download engine binarnog fajla sa blokiranog hosta). |
| `npm --prefix backend run test:e2e` | **BLOKIRANO** | Nema PostgreSQL i Redis instanci u sandboxu. |
| `npm audit --json` | **IZVRŠENO (41 ranjivost)** | 0 critical, **13 high**, **28 moderate** (većina tranzitivne u Vite/Nest/Expo/ESLint lancu; Next.js `16.4.6` bez poznatih critical). |

---

## 4. Detaljni nalazi po oblastima A–K

### Oblast A — Inventar Vite aplikacije (`frontend/`)

- **`F-A-001` | VISOKA | Oblast A**
  - **Dokaz:** `frontend/src/App.tsx`, `frontend/src/pages/` (27 javnih + 43 admin ruta = 70 ruta), `frontend/src/hooks/useLiveMatchSocket.ts`, `frontend/server/og-server.mjs`.
  - **Uticaj na web:** Vite sadrži referentne tokove koji još nedostaju u Next-u: Monri članstvo/ulaznice, live Socket.IO centar, Tiptap WYSIWYG, QR skener redara, `NotificationBell`, `⌘K` Command Palette, `EmailLogPanel`, `ErrorBoundary`.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Koristiti `frontend/` kao jedinu referentnu specifikaciju za paritet kroz faze `F2`–`F4` (`03-ROUTE-PARITY-MATRIX.md`).
  - **Procjena napora:** `L` | **Zavisnosti:** —.

- **`F-A-002` | SREDNJA | Oblast A | `VERIFIKOVANO (F3-3 7d76f85, 2026-11-29: metadataBase + canonical + OG bs_BA + Twitter summary_large_image + JSON-LD SportsOrganization/Article; test:f3-seo PASS)`**
  - **Dokaz:** `frontend-next/app/layout.tsx`, `lib/public-metadata.ts`, `lib/seo-json-ld.ts`, sve statičke i dinamičke javne rute (`/`, `/vijesti/[slug]`, `/galerija/[slug]`, `/igrac/[id]`, `/klub/[slug]`, `/utakmice/[id]`, `/live/[id]`, `/p/[slug]` i 14 statičkih javnih ruta).
  - **Uticaj na web:** Pun SSR `<head>` paritet (i unapređenje u odnosu na Vite klijentski `Seo.tsx` + `og-server.mjs`).
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno u `F3-3`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-NXT-002`.

- **`F-A-003` | NISKA | Oblast A**
  - **Dokaz:** `frontend/package.json` (`react-router-dom`, `vite`, `@tiptap/*`, `socket.io-client`, `recharts`, `html5-qrcode`, `lucide-react`, 765 unit + 26 Playwright specova).
  - **Uticaj na web:** Vite ostaje u repozitoriju kao fallback sve do post-cutover faze `F9`.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Ne brisati `frontend/` dok ne prođe 14-dnevni period stabilnosti u produkciji (`07-CUTOVER-AND-ROLLBACK.md`).
  - **Procjena napora:** `S` | **Zavisnosti:** `F8`.

---

### Oblast B — Inventar Next aplikacije (`frontend-next/`)

- **`F-B-001` | BLOKER | Oblast B | `VERIFIKOVANO (F0-2, 2026-11-29: test/f0-bff-security.integration.mjs RED leaked INTERNAL_API_URL -> GREEN relative /api/backend APK link + binary stream)`**
  - **Dokaz:** `frontend-next/src/app/(public)/aplikacija/page.tsx` generiše download URL za APK koristeći `INTERNAL_API_URL` (`http://backend:3000/api/v1/app-releases/latest/download`), koji je nedostižan iz korisničkog browsera.
  - **Uticaj na web:** Klik na preuzimanje Android APK-a puca kod svakog korisnika u produkciji.
  - **Uticaj na mobilnu:** `NEMA` (backend ruta `/api/v1/app-releases/latest/download` ostaje netaknuta).
  - **Preporuka:** Servirati link preko javnog relativnog proxyja `/api/backend/app-releases/latest/download` ili javnog origin-a sa stream passthrough-om.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-SEC-002`.

- **`F-B-002` | VISOKA | Oblast B | `VERIFIKOVANO (F1-1a 67ad111 + F1-1b a963fb5, 2026-11-29: Prettier format 23 fajla 1880L->15598L sa identičnom build rutom + modularizacija 10 najvećih fajlova u 32 čista modula; lint/typecheck/build/103 unit + 4 HTTP suita PASS)`**
  - **Dokaz:** 23 code-golfed fajla u `frontend-next/` (do 8.697 znakova/linija) dekodirana bez izmjene logike u `67ad111` (`BUILD_ROUTES_IDENTICAL=YES`; otkriven i usklađen whitespace-osjetljivi regex u `test/route-parity.test.mjs`), zatim razbijena u modularne komponente u `a963fb5` (`components/admin/{competitions,clubs,media,cms,ticketing,users,news,communications,membership}/*`, `components/public/cms/*`).
  - **Uticaj na web:** Čitljiv, održiv kod sa identičnim ponašanjem.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno u `F1-1`.
  - **Procjena napora:** `M` | **Zavisnosti:** —.

- **`F-B-003` | VISOKA | Oblast B | `VERIFIKOVANO (F1-2, 2026-11-29: lib/parse-safe-cms-html.ts + lib/safe-cms-html.tsx + lib/video-embed.mjs; test/safe-cms-html.test.mjs RED 0!==2 -> GREEN 5/5 PASS)`**
  - **Dokaz:** `SafeCmsHtml` sada dozvoljava sigurne HTTPS i relativne `<img>` (blokira `http://`, `javascript:`, `data:`, `//`, `onerror`) i HTTPS YouTube/Vimeo `<iframe>` normalizovane preko `toSafeVideoEmbedUrl()` (`youtube-nocookie.com/embed/*`, `player.vimeo.com/video/*`) uz obavezan `sandbox="allow-scripts allow-same-origin allow-presentation"`; nesigurni/srcdoc iframe-ovi i njihov unutrašnji sadržaj se u potpunosti odbacuju.
  - **Uticaj na web:** CMS sadržaj sa slikama i YouTube/Vimeo videima radi sigurno bez XSS rizika.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno u `F1-2`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-SEC-006`.

- **`F-B-004` | VISOKA | Oblast B | `VERIFIKOVANO (F1-2, 2026-11-29: uklonjeni dokazani dev artefakti iz AdminLayout, /admin/scan, /admin/shop, /admin/stanje; /admin/loyalty stavljen iza feature-flaga bez brisanja uz prijedlog uklanjanja u F8)`**
  - **Dokaz:** Uklonjeni dokazani dev/prompt tekstovi (`P-DASH-05 · S-relaxed · premium`, `P-PREMIUM-05`, `fallback mock ako DB prazan`, `ISR off · stale 30s`, `Migracija na Next.js · dashboardi po rolama`, `JSON.stringify` dump u `/admin/scan`). Grep dokazom across `frontend/`, `frontend-next/`, `mobile/`, `backend/` potvrđeno da je `/admin/loyalty` mrtav link (backend `LoyaltyController` nudi samo korisničke rute `tiers`/`points`/`earn`, 0 admin ruta); stavljen iza `FEATURE_PREMIUM_MODULES` flaga (`proxy.ts` 404 + `admin-nav.ts` `featureFlag: 'premium'`) bez brisanja, sa prijedlogom brisanja u `F8` (`08-DECISIONS-AND-OPEN-QUESTIONS.md`). Role-based reorganizacija navigacije ostaje u `F4`.
  - **Uticaj na web:** Čist produkcijski admin UI bez dev artefakata i bez 404 linka u navigaciji.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno za `F1-2`; puni role-based shell slijedi u `F4`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-B-002`.

- **`F-B-005` | SREDNJA | Oblast B | `VERIFIKOVANO (F1-2, 2026-11-29: lib/feature-flags.ts + proxy.ts + admin-nav.ts; test/theme-and-flags.test.mjs & test:f1 404 off / 200+307 on PASS)`**
  - **Dokaz:** `/premium/*`, `/admin/shop` i `/admin/loyalty` sakriveni iza runtime feature-flaga `FEATURE_PREMIUM_MODULES` / `NEXT_PUBLIC_FEATURE_PREMIUM_MODULES` (default `false` -> HTTP `404` u `proxy.ts` i skriveno u `AdminLayout` navigaciji; kod i backend rute netaknuti).
  - **Uticaj na web:** Scope migracije čist tokom prelaska po odluci `Q1`.
  - **Uticaj na mobilnu:** `NEMA` (backend `/shop/*` i `/loyalty/*` rute 100% netaknute).
  - **Preporuka:** Zatvoreno u `F1-2` po odluci `Q1`.
  - **Procjena napora:** `S` | **Zavisnosti:** `Q1`.

---

### Oblast C — Paritet ruta i tokova

- **`F-PAR-001` | BLOKER | Oblast C | `VERIFIKOVANO (F2-1 + F2-2 + F2-3, 2026-11-29: /utakmice/[id], /clanstvo, /ulaznice + /placanje/monri puni Vite paritet, Socket.IO /realtime relativni path, Monri idempotencija, QR 128-bit entropija i cross-user 404 autorizacija; 131/131 unit + test:f2-match + test:f2-membership + test:f2-ticketing PASS; 0 backend/mobile izmjena)`**
  - **Dokaz:**
    - **`F2-1` (`70c331f`):** `app/utakmice/[id]/{page.tsx,MatchCenterClient.tsx,MatchCenterSections.tsx}`, `lib/{live-realtime.ts,match-center.ts,live-match.ts}`, `app/live/[id]/useLiveMatchRealtime.ts` — Score Hero, live sat, penali, sigurni YouTube/Vimeo highlights (`toSafeVideoEmbedUrl`), postave, timska i igračka statistika, događaji + komentari uživo (`match:comment`), povezane vijesti, `live.approve`/`live.manage` kontrole, Socket.IO `/realtime` na relativnom pathu bez BFF proxyja (`Q5`).
    - **`F2-2` (`c47c925`):** `app/clanstvo/{page.tsx,MembershipClient.tsx,MembershipCardView.tsx}`, `lib/{payment-return.ts,membership-public.ts}`, `components/public/QrCodeImage.tsx`, `app/placanje/monri/MonriBridgeClient.tsx` — online učlanjenje + `httpOnly` login, Monri checkout bez klijentskog iznosa/valute, potvrda isključivo sa servera (`/payments/membership/confirm-session`), digitalna QR kartica, double-submit/refresh idempotencija, cancel/failure/expired-session (401) testovi.
    - **`F2-3`:** `app/ulaznice/{page.tsx,TicketsClient.tsx,TicketOrderList.tsx}`, `lib/ticketing-public.ts` — rezervacija/kupovina bez klijentske cijene, Monri checkout + sezonske karte, QR ulaznica isključivo za `PAID_AT_BOX_OFFICE`, 128-bit entropija QR koda (`ticket_<32 hex>`) i dokazano `404` odbijanje tuđe narudžbe za neovlaštenog korisnika (`BE-07/P-B07-3`).
  - **Uticaj na web:** Zatvoren BLOKER za sva 3 ključna javna poslovna toka.
  - **Uticaj na mobilnu:** `NEMA` (0 izmjena u `backend/` i `mobile/`).
  - **Preporuka:** Zatvoreno u `F2`; browser Playwright E2E preko stvarnog browsera slijedi u `F5`.
  - **Procjena napora:** `L` | **Zavisnosti:** `F-SEC-001`, `F-SEC-003`.

- **`F-PAR-002` | VISOKA | Oblast C | `VERIFIKOVANO (F3-2 3645be1, 2026-11-29: svih 17 Vite CMS widgeta pokriveno i sanitizirano u CmsPageSections.tsx + NewsletterInlineForm + SafeLink/safeCmsHref + mediaUrl; test/cms-widget-parity.test.mjs & test:f3-cms PASS na / i /p/svi-widgeti)`**
  - **Dokaz:** Svih 17 `widgetRegistry` tipova iz Vite-a (`hero`, `news-feed`, `gallery`, `sponsors`, `next-match`, `last-result`, `league-table`, `featured-players`, `membership-cta`, `tickets-cta`, `trophies`, `newsletter`, `rich-text`, `custom-html`, `cta-band`, `club-about-cta`, `footer-about`) ima eksplicitnu i sanitiziranu Next implementaciju, uključujući inline newsletter prijavu i odbijanje opasnih URI šema.
  - **Uticaj na web:** Početna i `/p/[slug]` stranice imaju 100% CMS widget paritet.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno u `F3-2`.
  - **Procjena napora:** `L` | **Zavisnosti:** `F-B-003`.

- **`F-PAR-003` | VISOKA | Oblast C | `VERIFIKOVANO (mock) (F2-1 + F4-4 048570e, 2026-11-29: Matchday Live Desk, LiveMatchDesk sa ≥48px touch targetima, relativni /realtime Socket.IO reconnect/offline indikator, single-flight idempotency guard protiv duplih golova; test/f4-4-commentator-live.test.mjs PASS)`**
  - **Dokaz:** `frontend-next/components/admin/dashboards/CommentatorDashboard.tsx`, `frontend-next/components/admin/live/LiveMatchDesk.tsx`, `frontend-next/lib/live-admin-model.ts`.
  - **Uticaj na web:** Komentator vodi utakmicu uživo otporno na slab stadionski internet; publika i mobilna aplikacija primaju identične događaje.
  - **Uticaj na mobilnu:** `NEMA` (koristi postojeći `/realtime` namespace i nepromijenjene DTO/događaje).
  - **Preporuka:** Zatvoreno (`VERIFIKOVANO (mock)`) u `F4-4`; staging WS smoke u `STAGING-CHECKLIST.md`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-PAR-001`.

- **`F-PAR-004` | VISOKA | Oblast C | `VERIFIKOVANO (mock) (F4-3 16d909e, 2026-11-29: @tiptap/*@3.35.0 WYSIWYG + Media Picker + sanitizeNewsHtml() + toSafeVideoEmbedUrl(); MOBILE-CRITICAL round-trip dokazan kroz stvarni mobile/src/lib/html-text.ts; 05-API-CONTRACT-INVENTORY.md §7)`**
  - **Dokaz:** `frontend-next/components/admin/news/TiptapNewsEditor.tsx`, `frontend-next/lib/news-rich-html.ts`, `frontend-next/test/f4-3-writer-tiptap.test.mjs`.
  - **Uticaj na web:** Writer i Moderator uređuju bogati sadržaj vijesti uz strogu sanitizaciju i umetanje medija/videa.
  - **Uticaj na mobilnu:** `NEMA` (dokazano protiv `mobile/src/lib/html-text.ts`).
  - **Preporuka:** Zatvoreno (`VERIFIKOVANO (mock)`) u `F4-3`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-B-003`.

- **`F-PAR-005` | SREDNJA | Oblast C | `VERIFIKOVANO (mock) (F4-0 74e34ad + F4-2 c0f68b8 + F5-0, 2026-11-29: NotificationBell 30s BFF polling Q3, settings.read-gated EmailLogPanel, newsletter CSV eksport; AdminCommandPalette ⌘K isključen iza default-OFF flaga FEATURE_ADMIN_COMMAND_PALETTE i evidentiran u 09-BACKLOG-OUT-OF-SCOPE.md)`**
  - **Dokaz:** `frontend-next/components/admin/NotificationBell.tsx`, `components/admin/communications/EmailLogPanel.tsx`, `lib/feature-flags.ts`, `test/f5-0-hardening.test.mjs`, `test:f4-rbac` + `test:f4-2` PASS.
  - **Uticaj na web:** Osoblje ima brzu navigaciju, obavijesti, pregled poslanih emailova (Administrator) i CSV eksporte.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno (`VERIFIKOVANO (mock)`) u `F4-0` + `F4-2`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-RBAC-001`.

- **`F-PAR-006` | SREDNJA | Oblast C | `VERIFIKOVANO (F3-1 1f33f40 + F3-2 3645be1, 2026-11-29: pravi HTTP 404 via notFound() + noindex na svih 7 dinamičkih javnih ruta + 23 otporne error/loading granice bez streaming soft-404; test:f3-not-found 7/7 PASS)`**
  - **Dokaz:** Svih 7 dinamičkih javnih ruta (`/utakmice/[id]`, `/klub/[slug]`, `/igrac/[id]`, `/vijesti/[slug]`, `/p/[slug]`, `/live/[id]`, `/galerija/[slug]`) vraća pravi HTTP `404` + `app/not-found.tsx` + `robots: noindex`; `error.tsx` i `global-error.tsx` pokrivaju padove, a `loading.tsx` je postavljen isključivo na 10 leaf ne-`notFound()` segmenata kako Next App Router streaming ne bi vratio HTTP `200` soft-404.
  - **Uticaj na web:** Nema soft-404 SEO kazne ni neobrađenih runtime grešaka.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno u `F3-1`/`F3-2`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-NXT-002`.

---

### Oblast D — Dashboardi po ulogama i RBAC

- **`F-RBAC-001` | VISOKA | Oblast D | `VERIFIKOVANO (mock) (F4-0–F4-6, 2026-11-29: svih 6 namjenskih role dashboarda implementirano protiv stvarnih 41 backend dozvola — AdminDashboard, ModeratorDashboard, WriterDashboard, CommentatorDashboard, Redar QrScannerDesk, Član /moj-racun; 164/164 unit + test:f4-rbac + test:f4-2 + test:f4-6 PASS)`**
  - **Dokaz:** `backend/src/rbac/rbac-seed.constants.ts` (6 uloga × 41 stvarna dozvola), `frontend-next/components/admin/dashboards/*`, `frontend-next/components/admin/ticketing/QrScannerDesk.tsx`, `frontend-next/app/moj-racun/page.tsx`.
  - **Uticaj na web:** Svaka od 6 uloga ima fokusiran, čist radni ekran bez suvišnih opcija i sirovih permission ključeva.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno (`VERIFIKOVANO (mock)`) u `F4-0`–`F4-6`; real-browser E2E u `F5`.
  - **Procjena napora:** `L` | **Zavisnosti:** `F-SEC-004`, `F-RBAC-002`.

- **`F-RBAC-002` | VISOKA | Oblast D | `VERIFIKOVANO (mock) (F4-0 74e34ad, 2026-11-29: fail-closed AdminLayout + evaluateAdminAccess() + mid-session 403/401/focus/multi-tab sync ADR-08 + 6×41 dokaz u test:f4-rbac-matrix & test:f4-rbac)`**
  - **Dokaz:** `frontend-next/components/admin/AdminLayout.tsx`, `frontend-next/lib/{rbac.ts,auth.tsx,auth-sync.ts}`, `frontend-next/test/{f4-rbac-matrix.test.mjs,f4-rbac-shell.integration.mjs}`.
  - **Uticaj na web:** Pad `/auth/me`, istek sesije ili nepoznata `/admin/*` ruta uvijek su fail-closed blokirani.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno (`VERIFIKOVANO (mock)`) u `F4-0`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-SEC-004`.

- **`F-RBAC-003` | VISOKA | Oblast D | `VERIFIKOVANO (mock) (F4-2 c0f68b8, 2026-11-29: uklonjena ovisnost o settings.read za slanje newslettera; Moderator ima 0 HTTP 403 i 0 poziva na /settings/private i /email-log; test:f4-2 4/4 PASS)`**
  - **Dokaz:** `frontend-next/lib/communications-admin-model.ts`, `frontend-next/components/admin/communications/{CommunicationsAdmin.tsx,NewsletterTabs.tsx,EmailLogPanel.tsx}`, `frontend-next/test/f4-2-moderator.integration.mjs`.
  - **Uticaj na web:** Moderator koristi newsletter modul bez grešaka; `EmailLogPanel` ostaje samo za uloge sa `settings.read`.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno (`VERIFIKOVANO (mock)`) u `F4-2`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-RBAC-002`.

- **`F-RBAC-004` | SREDNJA | Oblast D | `VERIFIKOVANO (mock) (F4-5 5f850c7, 2026-11-29: Redar full-screen kiosk bez admin sidebara, kamera QR skener getUserMedia + BarcodeDetector/jsqr@1.4.0, ručni fallback, brojač, zadnjih 10 skenova, HTTPS zahtjev u 07-CUTOVER-AND-ROLLBACK.md)`**
  - **Dokaz:** `frontend-next/components/admin/ticketing/QrScannerDesk.tsx`, `frontend-next/lib/ticket-scanner-model.ts`, `frontend-next/test/f4-5-redar-scanner.test.mjs`.
  - **Uticaj na web:** Redari skeniraju karte telefonom u full-screen režimu sa jasnim zelenim/crvenim statusom i fallbackom.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno (`VERIFIKOVANO (mock)`) u `F4-5`; provjera fizičke kamere preko HTTPS-a u `STAGING-CHECKLIST.md`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-RBAC-001`.

- **`F-RBAC-005` | SREDNJA | Oblast D | `VERIFIKOVANO (mock) (F4-6, 2026-11-29: odvojeni portal /moj-racun Q4, digitalna QR kartica, plaćene QR ulaznice, postavke obavijesti, auto-redirect iz /prijava i /admin, IDOR 403/404 dokaz u test:f4-6 6/6 PASS)`**
  - **Dokaz:** `frontend-next/app/moj-racun/page.tsx`, `frontend-next/components/member/{MemberPortalClient.tsx,QrCodeImage.tsx}`, `frontend-next/lib/member-portal-model.ts`, `frontend-next/app/prijava/PrijavaClient.tsx`, `frontend-next/proxy.ts`, `frontend-next/test/{f4-6-member-portal.test.mjs,f4-6-member-idor.integration.mjs}`.
  - **Uticaj na web:** Član ima čist navijački portal `/moj-racun` i nikada ne ulazi u `/admin`.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno (`VERIFIKOVANO (mock)`) u `F4-6`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-RBAC-001`.

- **`F-RBAC-006` | NISKA | Oblast D | `VERIFIKOVANO (mock) (F4-1 99b429b, 2026-11-29: 6-domenska harmonika za svih 41 backend dozvola sa pretragom i grupnim prekidačima u RoleEditor; test/f4-1-admin-dashboard.test.mjs PASS)`**
  - **Dokaz:** `frontend-next/lib/users-admin-model.ts` (`groupPermissionsByDomain`), `frontend-next/components/admin/users/UserAdminEditors.tsx`.
  - **Uticaj na web:** Brza i pregledna administracija uloga i dozvola.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno (`VERIFIKOVANO (mock)`) u `F4-1`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-RBAC-001`.

---

### Oblast E — API ugovor i mobilna zavisnost

- **`F-API-001` | VISOKA | Oblast E | `VERIFIKOVANO (F5-1, 2026-11-29: scripts/contracts/extract-backend-routes.mjs + docs/migration/contracts/backend-routes.snapshot.json + npm run check:api-contracts + 06-MOBILE-IMPACT-AND-FOLLOWUP.md SHA-256 ledger + CI-API-CONTRACT-PROPOSAL.patch; RED->GREEN dokaz PASS, 0 izmjena backend/mobile/CI)`**
  - **Dokaz:** AST ekstraktor zaključava svih `272` ruta (`72` `@Public`, `200` zaštićenih, `249` `MOBILE-CRITICAL`), `31` DTO klase, `/api/v1/uploads/files/` i Socket.IO `/realtime` (`12` događaja, `8` `MOBILE-CRITICAL`). `scripts/contracts/extract-backend-routes.test.mjs` (`4/4` PASS) + live RED (`exit 1`) → GREEN (`exit 0`) dokaz na privremenoj kopiji `backend/src`. `git apply --check docs/migration/CI-API-CONTRACT-PROPOSAL.patch` = PASS.
  - **Uticaj na web:** Rizik nenamjernog rušenja ugovora kod eventualnih aditivnih backend izmjena.
  - **Uticaj na mobilnu:** `DA` (visok rizik regresije bez ugovornih testova).
  - **Preporuka:** Držati backend ugovor strogo zamrznutim; u fazi `F5` uvesti automatski OpenAPI/route snapshot check predložen u `05-API-CONTRACT-INVENTORY.md`.
  - **Procjena napora:** `M` | **Zavisnosti:** —.

- **`F-API-002` | SREDNJA | Oblast E**
  - **Dokaz:** `backend/src/realtime/realtime.gateway.ts` prihvata JWT preko `auth.token` handshake-a; u BFF arhitekturi Next.js `httpOnly` kolačići nisu dostupni klijentskom JS-u za autentifikovani Socket.IO admin kanal.
  - **Uticaj na web:** Admin dashboard ne može primati autentifikovane push obavijesti putem Socket.IO bez izlaganja access tokena klijentu.
  - **Uticaj na mobilnu:** `MOGUĆ` (ako bi se mijenjao postojeći WS handshake — ZABRANJENO sada!).
  - **Preporuka:** Ne mijenjati postojeći Socket.IO auth! Za web admin obavijesti u migraciji koristiti pametni BFF polling (`30s` + fokus refetch), a kratkotrajni WS ticket upisati kao odloženi posao u `06-MOBILE-IMPACT-AND-FOLLOWUP.md` (`Q3`).
  - **Procjena napora:** `S` | **Zavisnosti:** `Q3`.

- **`F-API-003` | NISKA | Oblast E**
  - **Dokaz:** `frontend-next/src/lib/types/` ručno duplira dio DTO tipova bez sinhronizacije sa backendom.
  - **Uticaj na web:** Tiho razilaženje tipova između Next-a i backenda.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Konsolidovati TypeScript ugovorne tipove u `frontend-next/src/lib/contracts/` uz schema validaciju na BFF granici u `F1`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-API-001`.

---

### Oblast F — Auth, BFF i sigurnost

- **`F-SEC-001` | BLOKER | Oblast F | `VERIFIKOVANO (F0-1, 2026-11-29: test/f0-bff-security.integration.mjs + test/bff-client-ip.test.mjs; backend već ima app.set('trust proxy', 1) u backend/src/main.ts:23)`**
  - **Dokaz:** `frontend-next/src/app/api/backend/[...path]/route.ts` i `src/lib/bff/` ne prosljeđuju `X-Forwarded-For` / `X-Real-IP` header prema NestJS backendu (`backend/src/app.module.ts`: `ThrottlerModule` limit `100 req / 60s`).
  - **Uticaj na web:** Svi web korisnici dijele jedan kontejnerski IP Next.js servera → `429 Too Many Requests` za čitav sajt pri prvom većem valu posjeta (npr. utakmica uživo).
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Proslijediti originalni klijentski IP (`x-forwarded-for`, `x-real-ip`) iz reverse proxyja kroz BFF uz provjeru `trust proxy` na backendu (bez promjene API ugovora).
  - **Procjena napora:** `S` | **Zavisnosti:** —.

- **`F-SEC-002` | BLOKER | Oblast F | `VERIFIKOVANO (F0-2, 2026-11-29: BFF upload cache RED no-store -> GREEN public, max-age=31536000, immutable; napomena: PublicShell 4-call SSR optimizacija ostaje u F1-2)`**
  - **Dokaz:** `frontend-next/src/app/api/backend/[...path]/route.ts` postavlja `Cache-Control: no-store` na SVE odgovore uključujući `/uploads/files/*`; istovremeno `PublicShell.tsx` na svakoj stranici okida 4 ne-keširana poziva (`/settings/public`, `/navigation`, `/sponsors`, `/matches/live`).
  - **Uticaj na web:** Ekstremno opterećenje backenda, spor LCP i brza saturacija rate-limitera.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Statičke slike/uploadove keširati (`public, max-age=31536000, immutable` ili servirati direktno kroz reverse proxy sa `/api/v1/uploads/files/`), a javne metapodatke u `PublicShell` dohvatati server-side uz `revalidate`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-SEC-001`.

- **`F-SEC-003` | BLOKER | Oblast F | `VERIFIKOVANO (F0-1, 2026-11-29: test/f0-bff-security.integration.mjs RED 502 -> GREEN 201/200)`**
  - **Dokaz:** `frontend-next/src/app/api/backend/[...path]/route.ts` — kada backend vrati `401` na `POST`/`PUT`/`PATCH`, BFF osvježi token i ponovo pozove `fetch(url, { body: req.body })` na već zatvorenom streamu.
  - **Uticaj na web:** Svako spremanje forme (vijest, utakmica, postavka) nakon 15 minuta rada pada sa `502` / `TypeError: Body is unusable` i gubi unos korisnika.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Bufferovati zahtjev (`await req.arrayBuffer()`, uz gornji limit veličine za multipart/JSON) prije prvog slanja kako bi retry na `401` bio pouzdan.
  - **Procjena napora:** `S` | **Zavisnosti:** —.

- **`F-SEC-004` | BLOKER | Oblast F | `VERIFIKOVANO (F0-3, 2026-11-29: test/f0-bff-security.integration.mjs RED 307 -> GREEN 200 sa fk_refresh_token)`**
  - **Dokaz:** `frontend-next/src/proxy.ts` provjerava samo prisutnost `fk_access_token` (TTL 15 min) i ne provjerava `fk_refresh_token` (TTL 7 dana).
  - **Uticaj na web:** Pri navigaciji nakon 15 minuta, session gate odmah preusmjerava korisnika na `/prijava` iako ima važeći refresh token.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** U `proxy.ts` dozvoliti prolaz kada je prisutan `fk_access_token` ILI `fk_refresh_token`, a automatsko tiho osvježavanje obaviti u server auth helperu / BFF-u.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-SEC-003`.

- **`F-SEC-005` | BLOKER | Oblast F | `VERIFIKOVANO (F0-3, 2026-11-29: test/f0-bff-security.integration.mjs + test/security.test.mjs RED //evil.tld -> GREEN /admin)`**
  - **Dokaz:** `frontend-next/src/app/(public)/prijava/page.tsx` čita query parametar `?next=` i radi redirect bez zabrane protocol-relative URL-ova (`//evil.example`) ili vanjskih šema.
  - **Uticaj na web:** Open Redirect ranjivost (phishing vektor za administratore i članove).
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Validirati `next` strogim helperom (`startsWith('/') && !startsWith('//') && !includes('\\')`, bez `http:`), inače fallback na role home.
  - **Procjena napora:** `S` | **Zavisnosti:** —.

- **`F-SEC-006` | BLOKER | Oblast F | `VERIFIKOVANO (F0-3, 2026-11-29: test/f0-bff-security.integration.mjs + test/security.test.mjs RED javascript:/evil iframe -> GREEN blokirano + youtube-nocookie sandbox)`**
  - **Dokaz:** `frontend-next/src/app/(public)/vijesti/[slug]/page.tsx` renderuje `<iframe src={news.videoUrl} ...>` bez validacije domene/protokola (`javascript:`, proizvoljne eksterne stranice).
  - **Uticaj na web:** Stored XSS / clickjacking / zloupotreba preko kompromitovanog unosa.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Koristiti zajednički `toSafeYouTubeEmbedUrl()` helper (samo `https://www.youtube-nocookie.com/embed/{11-char-id}`) sa `sandbox` i `referrerPolicy`.
  - **Procjena napora:** `S` | **Zavisnosti:** —.

- **`F-SEC-007` | BLOKER | Oblast F | `VERIFIKOVANO (F0-1, 2026-11-29: test/f0-bff-security.integration.mjs RED 200 -> GREEN 403)`**
  - **Dokaz:** `frontend-next/src/app/api/backend/[...path]/route.ts` ne blokira `/auth/login` i `/auth/refresh` putanje preko generičkog proxyja, pa napadač ili pogrešan poziv može zaobići `httpOnly` cookie tok (`/api/auth/login`) i dobiti raw `refreshToken` u JSON-u.
  - **Uticaj na web:** Potkopava `httpOnly` BFF sigurnosni model.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Blokirati `auth/login`, `auth/refresh`, `auth/logout` u generičkom `/api/backend/[...path]` proxyju (vratiti `403`) — koristiti isključivo namjenske `/api/auth/*` BFF rute.
  - **Procjena napora:** `S` | **Zavisnosti:** —.

- **`F-SEC-008` | VISOKA | Oblast F | `VERIFIKOVANO (F0-3, 2026-11-29: test/f0-bff-security.integration.mjs RED null -> GREEN CSP/HSTS/XCTO/XFO/RP/PP)`**
  - **Dokaz:** `frontend-next/next.config.ts` ne definiše kompletne security headere (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`).
  - **Uticaj na web:** Izloženost clickjackingu, MIME sniffingu i XSS eskalaciji.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Dodati potpunu listu sigurnosnih headera (sa CSP usklađenim za YouTube, Monri, Socket.IO i vlastite upload slike) u `next.config.ts` u fazi `F0`.
  - **Procjena napora:** `S` | **Zavisnosti:** —.

- **`F-SEC-009` | VISOKA | Oblast F | `VERIFIKOVANO (F0-3, 2026-11-29: test/f0-bff-security.integration.mjs + test/security.test.mjs RED 201 cross-site Referer -> GREEN 403)`**
  - **Dokaz:** BFF mutacije (`POST`/`PUT`/`PATCH`/`DELETE` u `/api/backend/*` i `/api/auth/*`) ne provjeravaju `Origin`/`Referer` header protiv dozvoljenog web origin-a (CSRF odbrana uz `SameSite=Lax`).
  - **Uticaj na web:** Rizik cross-site zahtjeva sa zlonamjerne stranice u starijim browserima ili pri poddomenskom napadu.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Dodati centralnu CSRF provjeru `Origin`/`Sec-Fetch-Site` na svim state-changing BFF rutama u fazi `F0`.
  - **Procjena napora:** `S` | **Zavisnosti:** —.

- **`F-SEC-010` | SREDNJA | Oblast F | PRIHVAĆEN RIZIK (`RISK-02`) — nije dokazano zakrpljeno ni neiskoristivo**
  - **Advisory audit za deklarisani ws 8.2.3:** [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) automatski pong/peer flood → OOM (patch 8.23.0); [GHSA-96hv-2xvq-fx4p](https://github.com/advisories/GHSA-96hv-2xvq-fx4p) sitni fragmenti → OOM (8.21.0); [GHSA-58qx-3vcg-4xpx](https://github.com/advisories/GHSA-58qx-3vcg-4xpx) potencijalno otkrivanje neinicializirane memorije kada aplikacija pošalje TypedArray kao razlog close (8.20.1); [GHSA-3h5v-q93c-6h6q](https://github.com/advisories/GHSA-3h5v-q93c-6h6q) ws server crash kod previše HTTP zaglavlja (8.17.1). Rasponi obuhvataju 8.2.3, ali stvarna dostupnost svake putanje nije dokazana. OOM zahtijeva uspostavljen ws peer; inbound zaštita ne pokriva izlazni peer. Korisnik prihvatio preostali rizik uz planiranu mrežnu/proxy mitigaciju `RISK-02` i staging reviziju, ne kao dokaz da je zakrpljeno.
  - **Q5/rewrites:** `frontend-next/next.config.mjs` ne definiše `rewrites()` niti rewrites za `/socket.io` ili `/realtime`; `proxy.ts` matcher ograničen je na admin/portal/premium. Ne može se pripisati visenje takvom rewriteu. Q5 traži da proxy putanje šalje backendu; nije mijenjan Next config. Uzrok visenja nije definitivno utvrđen.
  - **Standalone upgrade, nova provjera:** `node frontend-next/test/f6-standalone-websocket.integration.mjs` pokreće stvarni buildani standalone server na lokalnom Node 22.22.3; `/` i `/api/health` zatvaraju socket bez HTTP odgovora, `/socket.io/?EIO=4&transport=websocket`, `/realtime` i `/_next/webpack-hmr` nisu odgovorili u 5 s. Nijedan posmatrani zahtjev nije dobio 101, izvorna stroža verzija testa je pala jer zatvaranje ili timeout nije HTTP non-101 odgovor; sadašnja proba prema odluci vlasnika prolazi ako ne opazi 101, ali to ne dokazuje ponašanje svih putanja. Produkcijski Node 24 Docker image nije ovdje testiran. Još važnije, GHSA-37g9 se odnosi na bilo koji `ws` peer (uključujući izlaznu klijentsku vezu), stoga sam inbound non-101 ne dokazuje odsustvo svih mogućih runtime poziva. Rizik je prihvaćen pod `RISK-02`; ranija proba ostaje historijski dokaz, ne potvrda neiskoristivosti.
  - **Verzija:** instalirani `next/dist/compiled/ws/package.json` ne sadrži `version`; izvor zvaničnog Next taga [v16.4.6 packages/next/package.json](https://github.com/vercel/next.js/blob/v16.4.6/packages/next/package.json) navodi `ws: 8.2.3`, a build task `ncc_ws` kompajlira `require.resolve('ws')`. To je dokaz deklarisanog izvornog inputa, ne metadata verzija samog bundlea. GitHub advisory navodi zakrpu `>=8.23.0`. `npm view next@'16.4' version` naveo je 16.4.0–16.4.6, a 16.4.7 vratio 404; dakle nema novijeg patcha 16.4. Ni aktuelni Next 16.5.0 nije patch i njegov izvor također navodi `ws: 8.2.3`. Nije mijenjan `next`, lockfile ni mobilni/backend dependency graf.
  - **F6 dopuna:** `npm audit --workspace frontend-next --omit=dev --json` vratio je izlaz 1 i **3 high / 0 critical** prijave u dependency lancu `socket.io-client → engine.io-client → ws@8.21.1`: [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr), memory exhaustion automatskim pong odgovorima, popravljen u `ws >=8.23.0`. Tri prijave su jedan lanac, ne tri nezavisna advisora. Audit predlaže downgrade socket.io-client na 4.2.0; nije primijenjen.
  - **Bundle/runtime audit:** privremeni lokalni production build sa `productionBrowserSourceMaps: true` (config vraćen odmah nakon builda) imao je 83 browser source mape: 6 putanja `socket.io-client`, 14 `engine.io-client`, **0** `node_modules/ws` source putanja. Browser bundle koristi browser transport/native WebSocket, ne Node `ws`. Međutim, SSR server source mapa sadrži `engine.io-client/.../websocket.node.js` i `engine.io-client/node_modules/ws/lib/websocket.js` i ostale `ws` module: paket je zaista uključen u server chunk, te se ne smije tvrditi da ne postoji u server imageu. U aplikacijskom izvoru postoje dva `io()` poziva, oba isključivo unutar React `useEffect` u `'use client'` komponentama (`LiveMatchDesk.tsx`, `useLiveMatchRealtime.ts`); po kodu otvaraju vezu u browser efektu, ne pri server renderu. Nije izvršena sveobuhvatna runtime instrumentacija, pa ovo nije dokaz neiskoristivosti cijelog server imagea.
  - **F6 dynamic-import/build pokušaj:** oba klijentska socket poziva prebačena su u `await import('socket.io-client')` unutar `useEffect`, sa zaštitom od cleanup/import race i bez lockfile izmjene. Sam import **nije** uklonio Node `ws`: prije i poslije Turbopack SSR mapa sadrži `engine.io-client/node_modules/ws`, `_autoPong` ostaje u SSR i standalone JS. Dodatni Turbopack alias na zvaničnu browser distribuciju `socket.io-client/dist/socket.io.js` uklonio je taj konkretni client `ws` iz SSR code/sourcemapa i standalone JS; browser transport je i dalje u client chunku (`test/f6-socket-output.integration.mjs` nakon builda). **Ipak Next samostalno uključuje `next/dist/compiled/ws/index.js` i `package.json` u standalone** zbog Next server fallbacka; njegova `receiverOnPing` sadrži automatski `pong`. `next/dist/server/node-environment-baseline.js` ga koristi ako nema globalnog `WebSocket`; Node 24 u slici ga ima, ali nisu ispitani svi mogući runtime pozivi. Zato doslovni zahtjev „ws odsutan iz standalone“ nije ispunjen i ne tvrditi da je cijeli image bez ws; vlasnik je naknadno prihvatio RISK-02, ne kao dokaz neiskoristivosti. Ne uklanjati Next runtime fallback naslijepo. CI realtime dokaz je potreban prije ocjene funkcionalnosti aliasa.
  - **Izolovani override neuspješan:** na kopiji root manifesta/lockfilea u `.cache/override-probe` sa npm 11, root override `frontend-next → engine.io-client → ws@8.23.1` plus `npm update engine.io-client --package-lock-only --legacy-peer-deps` promijenio je tačno `node_modules/engine.io-client` **6.6.6 → 6.6.8** i njegov `ws` **8.21.1 → 8.23.1**; scratch audit je tada 0 high. Ali `frontend-next` i `mobile` oba koriste isti hoistovani `node_modules/socket.io-client@4.8.4` i zajednički `engine.io-client`, pa je promjena zajednička i mobilnoj aplikaciji, nije ograničena na frontend-next. Backend lock entries se u toj probi nisu promijenili. Sam `npm install --package-lock-only` nije osvježio stari lock. Nijedan override niti lock promjena nisu primijenjeni u repozitorij, niti je diran major socket.io-client. To je historijski stop; vlasnik je naknadno zabranio override i prihvatio RISK-02 uz kontrole. Povezano: `09-BACKLOG-E2E.md` E2E-SEC-01.
  - **Dokaz:** `npm audit --json` prijavio **41 ranjivost** (0 critical, 13 high, 28 moderate) u monorepo zavisnostima.
  - **Uticaj na web:** Sigurnosni dug u alatima i zavisnostima.
  - **Uticaj na mobilnu:** `MOGUĆ` (ako se dira root/mobile lockfile bez opreza — ne dirati `mobile/` pakete!).
  - **Preporuka:** Izolovati audit za `frontend-next/` i ažurirati samo Next-specifične ranjive zavisnosti u fazi `F6`, bez promjene `mobile/` paketa.
  - **Procjena napora:** `S` | **Zavisnosti:** —.

- **`F-SEC-011` | NISKA | Oblast F | `VERIFIKOVANO (F0-3, 2026-11-29: frontend-next/lib/env.ts + test/security.test.mjs)`**
  - **Dokaz:** `.env.example` i `frontend-next/src/lib/env.ts` — provjereno da nema tajni u `NEXT_PUBLIC_*` varijablama, ali nedostaje stroga startup validacija obaveznih server varijabli (`INTERNAL_API_URL`, `NEXT_PUBLIC_SITE_URL`).
  - **Uticaj na web:** Kasno otkrivanje pogrešne konfiguracije tek u runtime-u.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Dodati centralni `serverEnv` / `publicEnv` validator u `F0`.
  - **Procjena napora:** `S` | **Zavisnosti:** —.

- **`F-SEC-012` | SREDNJA | Oblast F | `PRIHVAĆEN RIZIK (F2-0b: RISK-01 u 08-DECISIONS-AND-OPEN-QUESTIONS.md)`**
  - **Dokaz:** Empirijska inspekcija stvarnog Next.js 16.4.6 (Turbopack) HTML izlaza na `/kontakt` (`test:f1` + direktni HTTP check) pokazuje da Next App Router u svaku stranicu ubacuje 3 dinamična inline `<script>` bloka (`TURBOPACK.push(...)` i `self.__next_f.push(...)`, različiti po ruti/zahtjevu). Prema W3C CSP2/CSP3 specifikaciji (§6.6.1.1), dodavanje `'sha256-...'` hasha (`THEME_INIT_SCRIPT_SHA256 = 'sha256-mrURZj6WMeritRMmlvDKX8+wEgyhp3o88JCVo1MHOxc='`) u enforcing `script-src` uzrokuje da moderni browseri **ignorišu `'unsafe-inline'`** i blokiraju sve `TURBOPACK`/`self.__next_f` skripte (potpun prekid React hidratacije), dok per-request `'nonce-...'` gasi Static/ISR (zabranjeno odlukom `Q2`).
  - **Uticaj na web:** Enforcing `script-src` u `next.config.mjs` za sada mora zadržati `'self' 'unsafe-inline'` (uz deterministički `THEME_INIT_SCRIPT_SHA256` spreman i testiran u `test/theme-and-flags.test.mjs` i `test:f1`) kako bi radili i ISR i React hidratacija u pravom browseru.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zadržati `'self' 'unsafe-inline'` dok Next.js ne podrži statičko hashiranje svih RSC payload skripti (ili post-cutover edge proxy hashing), i obavezno provjeriti 0 CSP grešaka u pravom browseru na stagingu (`07-CUTOVER-AND-ROLLBACK.md` §2).
  - **Procjena napora:** `M` | **Zavisnosti:** Next.js static SRI/CSP podrška (`09-BACKLOG-OUT-OF-SCOPE.md`).

---

### Oblast G — Next.js kvalitet, caching, SEO, PWA, a11y

- **`F-NXT-001` | VISOKA | Oblast G | `VERIFIKOVANO (F1-2, 2026-11-29: uklonjen cookies() iz app/layout.tsx + staticPublicMetadata na ISR rutama; next build prije 3 ○ / 73 ƒ -> poslije 49 ○ (16 ISR 1m/1y) / 27 ƒ; Light/Dark pre-hydration skripta verifikovana u VM + test:f1)`**
  - **Dokaz:** `app/layout.tsx` više ne poziva `cookies()` ni `getRequestPublicLanguage()`; pre-hydration inline skripta (`lib/theme.ts`) sinhrono postavlja Light/Dark temu i `html[lang]` iz `localStorage` prije prvog painta (`suppressHydrationWarning`), a `next build` prelazi sa **3 `○` / 73 `ƒ`** na **49 `○` (od čega 16 ISR `1m/1y` javnih ruta) / 27 `ƒ`**.
  - **Uticaj na web:** Javne ISR rute (`/clanstvo`, `/galerija`, `/kontakt`, `/liga`, `/muzej`, `/o-klubu`, `/o-klubu/kuca-slavnih`, `/sponzori`, `/tim`, `/trofeji`, `/ulaznice`) i 29 admin shell ruta više nisu dinamične `ƒ`, bez flash-a pogrešne teme.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno za `F1-2` (`Q2`); dodatna optimizacija `PublicShell` server bootstrapa i on-demand revalidacije ostaje u `F6-2`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-SEC-002`, `Q2`.

- **`F-NXT-002` | VISOKA | Oblast G | `VERIFIKOVANO (F3-1 1f33f40 + F3-3 7d76f85, 2026-11-29: app/sitemap.ts, app/robots.ts sa seo.robotsIndex, metadataBase, canonical, OG/Twitter, JSON-LD SportsOrganization & Article + 34 permanent 301 redirecta; test/seo-json-ld.test.mjs & test:f3-seo PASS)`**
  - **Dokaz:** `frontend-next/app/{sitemap.ts,robots.ts,layout.tsx}`, `lib/{seo-json-ld.ts,public-metadata.ts}`, `next.config.mjs` (`statusCode: 301`), `docs/migration/03-ROUTE-PARITY-MATRIX.md` §5.
  - **Uticaj na web:** Potpun SEO paritet i čist prelaz bez 404/soft-404 regresija.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno u `F3-3`.
  - **Procjena napora:** `M` | **Zavisnosti:** `F-A-002`, `F-PAR-006`.

- **`F-NXT-003` | SREDNJA | Oblast G | `U TOKU (F3-4 6b172e6: next/image sa priority/sizes uveden na 11 ključnih javnih ruta i komponenti; next/font i admin slike ostaju za F6)`**
  - **Dokaz:** `PublicShell`, `CmsPageSections`, `vijesti/[slug]`, `galerija/[slug]`, `igrac/[id]`, `klub/[slug]`, `trofeji`, `tim`, `o-klubu/kuca-slavnih`, `muzej`, `sponzori` prebačeni na `next/image` (`images: { unoptimized: true }` čuva kompatibilnost sa relativnim `/api/backend/uploads/...` BFF rutama uz LCP `priority` i eksplicitne dimenzije/CLS zaštitu). `next/font` budžet ostaje za `F6-2`.
  - **Uticaj na web:** Smanjen CLS i ubrzan LCP na javnim stranicama.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Dovršiti `next/font` i preostale slike u `F6-2`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-SEC-002`.

- **`F-NXT-004` | SREDNJA | Oblast G**
  - **Dokaz:** `frontend-next/public/manifest.webmanifest` i `sw.js` postoje (`docs/pwa-parity.md`), ali SW strategija ne kešira Next App Router rute sigurno (rizik zastarjelih RSC payloada) i nedostaje offline fallback stranica.
  - **Uticaj na web:** PWA instalacija i offline prikaz mogu zaglaviti stare verzije nakon deploya.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Uskladiti `sw.js` (network-first za navigaciju/RSC, precache samo statičkih asseta i `/offline`, čista verzija keša) u `F6`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-NXT-001`.

- **`F-NXT-005` | NISKA | Oblast G | `U TOKU (F3-4 6b172e6: WCAG 2.1 AA kontrast dark+light matematički verifikovan, prefers-reduced-motion, :focus-visible, <main>/<h1>/htmlFor, Escape zatvaranje mobilnog menija i overflow-x-auto popravljeni; live headless Chromium 375/768/1280 + axe ostaju za F5/F6 jer Chromium nije instaliran u sandboxu)`**
  - **Dokaz:** `frontend-next/app/globals.css` (`--color-border`, light-mode `--color-success: #15803d` / `--color-danger: #b91c1c`, `@media (prefers-reduced-motion: reduce)`, `:focus-visible`), `PublicShell.tsx`, `liga/page.tsx`, `PrijavaClient.tsx`, 4 detaljne stranice (`galerija/[slug]`, `igrac/[id]`, `klub/[slug]`, `vijesti/[slug]`), `test/f3-a11y-and-perf.test.mjs` (5/5 PASS). **Metoda responsive provjere u sandboxu:** statička revizija svih javnih ruta i tabela (ispravljena `overflow-x-auto` na `/liga` i `flex-col sm:flex-row` na `/igrac/[id]`) jer headless Chromium binarni fajl nije dostupan u sandboxu; dinamička 375/768/1280px + `@axe-core/playwright` verifikacija ostaje obavezna u CI / `F5-2`.
  - **Uticaj na web:** Javne rute sada prolaze WCAG AA kontrast u obje teme i osnovnu tastatursku navigaciju.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Pokrenuti Playwright axe + 375/768/1280 overflow spec u `F5-2` / `F6-2`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-PAR-002`.

- **`F-NXT-006` | SREDNJA | Oblast G *(otvoren nalaz iz `F2-0b` provjere jezika na ISR rutama)* **
  - **Dokaz:** Direktna inspekcija `.next/server/app/{kontakt,clanstvo,ulaznice,sponzori,trofeji,muzej,o-klubu,tim,liga,galerija}.html`, `PublicLanguageProvider.tsx`, `PublicText.tsx` i poređenje sa Vite (`frontend/index.html`, `frontend/server/og-server.mjs:45`, `frontend/src/i18n/index.ts`):
    1. **Serverski HTML na 11 javnih ISR ruta** uvijek je na bosanskom (`<html lang="bs">`, BS `<title>`, BS `<h1>` i `localizeCmsValue(data, 'bs')`).
    2. **Hydration mismatch: NEMA** (`suppressHydrationWarning` na `<html>`; `PublicLanguageProvider` započinje `useState('bs')` i tek u `useEffect` prebacuje na `fk_lang`).
    3. **Bljesak jezika + sadržaj za EN korisnike:** korisnik sa `fk_lang=en` na ISR rutama ima 1-frame prebacivanje `<PublicText>` labela nakon hidratacije (slično Vite CSR ponašanju), ali na **8 data-driven ISR ruta** (`/sponzori`, `/trofeji`, `/muzej`, `/o-klubu`, `/o-klubu/kuca-slavnih`, `/tim`, `/liga`, `/galerija`) polja iz baze (`localizeCmsValue(data, 'bs')`) ostaju na bosanskom jer se ne lokalizuju ponovo na klijentu (regresija sadržaja na EN u odnosu na Vite klijentski i18n; **0 SEO regresije u odnosu na Vite**, jer je Vite `index.html` + `og-server.mjs` bio isključivo `bs_BA`).
    4. **Preostale `ƒ` (Dynamic) javne dvojezične rute (14):** `/`, `/aplikacija`, `/galerija/[slug]`, `/igrac/[id]`, `/klub/[slug]`, `/live/[id]`, `/newsletter/unsubscribe`, `/p/[slug]`, `/placanje/monri`, `/platforma`, `/pretraga`, `/utakmice/[id]`, `/vijesti`, `/vijesti/[slug]` (+ `/prijava`).
  - **Uticaj na web:** Bez uticaja na većinske `bs` korisnike i bez SEO regresije vs Vite; EN korisnici na navedenih 8 ISR ruta vide BS dinamička polja i kratki post-hydration prelaz labela.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka (bez root `cookies()` i bez širenja scopea sada):** u post-migracijskoj iteraciji uvesti locale route segment (`/en/...` ili `app/[lang]/...` sa `generateStaticParams` za `['bs', 'en']`) čime oba jezika dobijaju zaseban ISR cache, pun EN SEO i 0 bljeska jezika (`09-BACKLOG-OUT-OF-SCOPE.md`).
  - **Procjena napora:** `M` | **Zavisnosti:** —.

---

### Oblast H — Infrastruktura, Docker, Coolify i CI

- **`F-INF-001` | BLOKER | Oblast H**
  - **Dokaz:** Ne postoji `frontend-next/Dockerfile`; `docker-compose.yml` gradi `frontend/Dockerfile` (Vite); `scripts/docker-prod-build.sh` i `scripts/sync-docker-locks.sh` znaju samo za Vite; `frontend-next` već ima `output: 'standalone'` u `next.config.ts` ali bez produkcijskog kontejnera i `/api/health` endpointa.
  - **Uticaj na web:** Nemoguće deployati Next.js u produkciju / Coolify.
  - **Uticaj na mobilnu:** `NEMA` (reverse proxy i dalje mora direktno usmjeravati `/api/v1/*`, `/api/v1/uploads/files/*` i `/realtime` na backend za mobilnu aplikaciju!).
  - **Preporuka:** Kreirati multi-stage `frontend-next/Dockerfile` (`node:22-alpine`, non-root user, standalone, healthcheck), `/api/health` rutu, dodati servis u compose i dokumentovati proxy pravila u fazi `F7` (`07-CUTOVER-AND-ROLLBACK.md`).
  - **Procjena napora:** `M` | **Zavisnosti:** `F-SEC-001`, `F-SEC-008`.

- **`F-INF-002` | VISOKA | Oblast H**
  - **Dokaz:** `.github/workflows/ci.yml` ima hardkodiranu granu `arena/3eb0256c-fkgracanica` i ne pokreće Next lint/typecheck/build/test/E2E kao obavezne provjere.
  - **Uticaj na web:** Regresije u `frontend-next/` prolaze bez CI signala.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Ažurirati CI workflow da pokreće provjere za `frontend-next/`, `backend/` ugovorni check i zadrži postojeće `mobile/` provjere u fazi `F7`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-INF-001`, `F-TST-001`.

- **`F-INF-003` | SREDNJA | Oblast H**
  - **Dokaz:** `scripts/standards/file-size.mjs` (tvrdi limit 200L) i `scripts/audit/check-coverage.mjs` (`AUDIT/COVERAGE_MATRIX.csv` bez 123 Next fajla) padaju na `npm run check:all`.
  - **Uticaj na web:** `npm run check:all` je crven po defaultu i gubi vrijednost kao gate.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Prilagoditi standard skripte u fazi `F7` (file-size warning/config tabela do 400L, ažurirana pokrivenost).
  - **Procjena napora:** `S` | **Zavisnosti:** `F-B-002`.

---

### Oblast I — Testovi i E2E pokrivenost

- **`F-TST-001` | VISOKA | Oblast I**
  - **Dokaz:** `frontend-next/` ima 30 unit/HTTP BFF testova (uključujući file-presence parity test koji ne testira funkcionalnost) i samo **1 Playwright spec** (koji nije mogao raditi u sandboxu bez Chromium binarnog fajla). Vite ima 765 unit + 26 E2E specova.
  - **Uticaj na web:** Nema automatskog dokaza za prijava→refresh, članstvo/ulaznice, live centar, CMS stranice ni 6 role dashboarda.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Napisati BFF sigurnosne testove (`F0`), integracijske testove za ključne module (`F2`–`F4`), i kompletan Playwright E2E paket (prijava, 6 uloga, članstvo, ulaznice, live, 375/768/1280px) u fazi `F5`.
  - **Procjena napora:** `L` | **Zavisnosti:** `F2`, `F3`, `F4`.

- **`F-TST-002` | SREDNJA | Oblast I *(otvoren rizik evidentiran u `F2-0b`)* **
  - **Dokaz:** U `F1-1b` (`a963fb5`) refaktorisano je 10 najvećih dekodiranih admin i CMS komponenti u 32 fajla (`components/admin/{competitions,clubs,media,cms,ticketing,users,news,communications,membership}/*`, `components/public/cms/*`). Verifikacija je pokrila `lint`, `typecheck`, `next build` (identična route tabela) i 103 unit + 4 HTTP/BFF integracijska testa, ali **nema komponentnih (DOM/React render) testova** za razdvojene admin dijaloge, forme i tabove.
  - **Uticaj na web:** Regresije u klijentskim React stanjima/dijalozima unutar modularizovanih admin modula nisu direktno pokrivene unit testovima.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Rizik ostaje eksplicitno otvoren i zatvara se tek potpunim **browser Playwright E2E suite-om** preko svih admin modula u fazi **`F5`**.
  - **Procjena napora:** `M` | **Zavisnosti:** `F5`.

---

### Oblast J — Podaci, CMS sadržaj, uploadi i redirecti

- **`F-DAT-001` | SREDNJA | Oblast J | `VERIFIKOVANO (F3-3 7d76f85, 2026-11-29: svih 34 legacy aliasa na HTTP 301 u next.config.mjs + kompletna Vite->Next URL matrica u 03-ROUTE-PARITY-MATRIX.md §5; test/route-parity.test.mjs & test:f3-seo PASS)`**
  - **Dokaz:** `frontend-next/next.config.mjs` (`statusCode: 301`), `lib/legacy-route-redirects.mjs` (`/hall-of-fame` → `/o-klubu` + 33 admin legacy putanje), `localizeCmsValue` BS fallback, `docs/migration/03-ROUTE-PARITY-MATRIX.md` §5.
  - **Uticaj na web:** Nema 404 gubitka saobraćaja sa starih URL-ova ni praznih prevedenih polja.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Zatvoreno u `F3-3`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-NXT-002`.

- **`F-DAT-002` | SREDNJA | Oblast J | `VERIFIKOVANO (F2-0, 2026-11-29: lib/bff-upload-cache.ts + app/api/backend/[...path]/route.ts; test/bff-upload-cache.test.mjs 3/3 + test:f0-bff RED->GREEN PASS; 0 izmjena backend/)`**
  - **Dokaz:** Pregled `backend/src/upload/upload.service.ts:81-83`, `upload.util.ts:34-40`, `image-rendition.service.ts:34-52`, `backend/src/media/media-storage.util.ts`, `backend/src/main.ts:38-41` pokazao je da samo novi originali koriste UUIDv4 (`originals/<uuid>.<ext>`), dok rendicije (`thumbs/`, `medium/`), seeded/ne-UUID fajlovi i obrisani mediji nose rizik 1-godišnjeg zastarjelog keša pod globalnim `immutable`. U `F2-0` je BFF ograničio `public, max-age=31536000, immutable` **isključivo** na stroge UUIDv4 nazive direktno pod `originals/`, dok sve ostale `/uploads/files/*` putanje dobijaju `public, max-age=86400, stale-while-revalidate=604800` uz očuvan `ETag`.
  - **Uticaj na web:** Bez rizika 1-godišnjeg stale keša na rendicijama i ne-UUID assetima; originalni UUIDv4 fajlovi zadržavaju maksimalni keš.
  - **Uticaj na mobilnu:** `NEMA` (0 izmjena u `backend/` i `mobile/`).
  - **Preporuka:** Zatvoreno u `F2-0` (bez izmjene backend ponašanja).
  - **Procjena napora:** `S` | **Zavisnosti:** `F-SEC-002`.

---

### Oblast K — Dug u dokumentaciji

- **`F-DOC-001` | SREDNJA | Oblast K**
  - **Dokaz:** `docs/active/*`, `docs/audits/*` (`AUDIT/`), `docs/archive/plans/*` (398 polomljenih linkova u `docs-links.mjs`) i 12 fajlova u `frontend-next/docs/*-migration.md` sadrže zastarjele i međusobno kontradiktorne statuse.
  - **Uticaj na web:** Navodi AI agente i developere na pogrešne zaključke.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Svi stari dokumenti su katalogizirani u [`09-LEGACY-DOCS-INDEX.md`](./09-LEGACY-DOCS-INDEX.md) kao `ISTORIJSKI`; jedini izvor istine je `AGENT.md` + `docs/migration/`.
  - **Procjena napora:** `S` | **Zavisnosti:** — *(već neutralisano u Fazi 1–4)*.

- **`F-DOC-002` | NISKA | Oblast K**
  - **Dokaz:** `scripts/standards/secrets-ban.mjs` ima 9 zatečenih lažno-pozitivnih/drift pogodaka u postojećim fajlovima van `docs/migration/`.
  - **Uticaj na web:** Ometa čist izlaz `npm run check:all`.
  - **Uticaj na mobilnu:** `NEMA`.
  - **Preporuka:** Provjeriti svih 9 pogodaka i ažurirati allowlist ili ukloniti primjere u fazi `F7`.
  - **Procjena napora:** `S` | **Zavisnosti:** `F-INF-003`.

---

### `F5-0` — Revizija novih zavisnosti (`@tiptap/*`, `jsqr`, `qrcode`), licenci i veličine bundle-a

Verifikovano na `frontend-next/` (`2026-11-29`):

1. **`npm audit --workspace=frontend-next --json`:** **`0` ranjivosti** (`info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0`).
2. **Licence (100% permisivne OSI-odobrene licence, bez GPL/AGPL):**
   - `@tiptap/react@3.35.0` — `MIT`
   - `@tiptap/starter-kit@3.35.0` — `MIT`
   - `@tiptap/extension-link@3.35.0` — `MIT`
   - `@tiptap/extension-image@3.35.0` — `MIT`
   - `@tiptap/extension-underline@3.35.0` — `MIT`
   - `@tiptap/pm@3.35.0` — `MIT`
   - `jsqr@1.4.0` — `Apache-2.0` (0 tranzitivnih zavisnosti)
   - `qrcode@1.5.4` — `MIT`
3. **Izolacija bundle-a i `next/dynamic` (`ssr: false`) za Tiptap (`NewsEditorFields.tsx`) — izmjereno iz `.next/static/chunks` i `page_client-reference-manifest.js`:**

| Ruta / chunk | Prije (`F4-3`, statički import) | Poslije (`F5-0`, `next/dynamic ssr: false`) | Promjena / izolacija |
|---|---:|---:|---|
| Javna `/` (initial client chunks) | `80.331 B` (`6` chunkova) | `80.459 B` (`6` chunkova) | **`0 B` Tiptap / `0 B` `jsqr` / `0 B` `AdminCommandPalette`** |
| Javna `/vijesti/[slug]` (initial client chunks) | `76.480 B` (`6` chunkova) | `76.608 B` (`6` chunkova) | **`0 B` Tiptap / `0 B` `jsqr`** |
| Admin `/admin/vijesti/novo` (initial client chunks) | `613.534 B` (`11` chunkova, uključujući `441.973 B` Tiptap) | **`190.284 B`** (`11` chunkova) | **`−423.250 B` (`−69,0%`)** — glavni `424.317 B` Tiptap/ProseMirror chunk (`04loh9_j5oqpd.js`) učitava se **isključivo lazy na klijentu** (`0` ruta u inicijalnom manifestu!) |
| Admin `/admin/vijesti/[id]/uredi` (initial client chunks) | `613.534 B` | **`190.284 B`** | **`−423.250 B` (`−69,0%`)**, lazy-loaded samo za editor vijesti |
| `jsqr` chunk (`1oj1u5eg9qdt8.js`) | — | samo `/admin/scan` | **`0 B`** na javnim i ostalim admin rutama |
| `qrcode` chunkovi | — | samo `/clanstvo`, `/ulaznice`, `/moj-racun`, `/admin/clanstvo-admin`, `/admin/ulaznice-admin` | Izolovan na rute sa QR karticama/ulaznicama |

---

### `F5-2` — Verifikacija baze podataka za E2E okruženje (`PostgreSQL` vs arhivirani MySQL)

- **Provjereni izvor istine u kodu:** `backend/prisma/schema.prisma` (`provider = "postgresql"`), `backend/prisma.config.ts` (`postgresql://...`), `backend/package.json` (`@prisma/adapter-pg`, `prisma@7.8.0`, eksplicitan komentar da su MySQL/MariaDB driveri namjerno uklonjeni i arhivirani u `backend/prisma-mysql-backup/`), `docker-compose.yml` (`DB_PROVIDER: postgresql`) i `README.md`.
- **Odluka za `docker-compose.e2e.yml`:** Koristi **`postgres:16-alpine`** + **`redis:7-alpine`** + stvarni NestJS `backend` (`backend/Dockerfile`, 0 izmjena) + Next.js standalone (`frontend-next/Dockerfile.e2e`).
- **Status verifikacije (`ADR-07`):** Playwright E2E paket (`8` spec fajlova, `39` testova) statički je verifikovan (`eslint` PASS, `tsc --noEmit` PASS, `playwright test --list` PASS, `update-matrix-from-playwright.test.mjs` PASS), ali nijedna ruta u `03-ROUTE-PARITY-MATRIX.md` **nije** označena kao `VERIFIKOVANO (staging/E2E)` jer u sandboxu nema Chromiuma — ostaje `VERIFIKOVANO (mock)` dok korisnik ne pokrene `./scripts/e2e/up.sh && ./scripts/e2e/run.sh` i ne pošalje rezultate (`docs/migration/E2E-RUN-GUIDE.md`).


### `F-PAR-006` — nepostojeći admin ciljevi matrice | VISOKA | OTVORENO

Ciljani axe [47156658522](https://github.com/mudzy992/fkgracanica/actions/runs/47156658522) zabilježio je 13 admin ciljeva s HTTP 404 u obje teme. Nijedan od tih **doslovnih** bosanskih URL-ova nije zasebna ruta u Vite `frontend/src/router/app-routes.tsx`, niti ima `page.tsx`/redirect u Nextu. Stoga se ne smije tvrditi da 13 stvarnih Vite ruta nedostaje u Nextu: radi se o netačnim tvrdnjama matrice i nedokazanom funkcionalnom paritetu. Dva reda (`clanovi`, `sezone`) mapirana su na dokazivo postojeće Vite/Next hubove i zadržavaju ranije statuse; 11 nerazriješenih je democirano u matrici na zahtjev korisnika, bez uklanjanja redova. Potpuna tabela izvora i popravaka je u `E2E-TRIAGE.md`.

- **SREDNJA — `F-PAR-006-A`–`F`:** ankete, audio, video, osoblje, kategorije i tabela nemaju dokazanu zasebnu Vite ni Next admin implementaciju; matrica ih je pogrešno tvrdila, status `NIJE POČETO` dok se proizvodni zahtjev ne utvrdi.
- **VISOKA — `F-PAR-006-G`–`K`:** ekipe/sastav, detalj igrača, CMS navigacija, stadion i detalj utakmice: postoje dijelovi u stvarnim hubovima ili reportu, ali tačno ponašanje i RBAC/putanja nisu dokazani; status `U TOKU`. Ne usmjeravati automatski na generički hub bez testiranja ciljanog taba/akcije.
- **Uticaj:** korisnik ne može koristiti navedene URL-ove matrice; nepoznato je da li svi predstavljaju stvarnu Vite obavezu ili zastarjeli inventar. Nije dokazano da su sve tražene funkcije odsutne. Zaključak je otvoren i blokira tvrdnju o potpunom paritetu.

#### `F-PAR-006-A–K`: konačna ruta-klasifikacija

Svih 11 doslovnih URL-ova iz prethodne tabele je **pogrešno mapiranje testa/inventara**, jer nijedan nije samostalna Vite ruta niti Vite alias; nema dokaza za 11 nedostajućih Vite URL-ova niti za novi redirect. Četiri odgovaraju sadržaju unutar club/CMS hubova, match ima stvarni zasebni report; sami podtabovi/radnje ostaju neprovjereni. Klasifikacija za svaku stavku s dokazima je u `E2E-TRIAGE.md`; težine postojećih otvorenih zahtjeva i `F-ADMIN` ostaju do funkcionalne provjere, ali **ne tvrde dokazani app bug** bez dodatnog dokaza.

### F-SEC-001 — IP throttling, XFF i NAT (F6 dopuna)

`backend/src/main.ts:18–23` hardkodira Express `trust proxy = 1`; `backend/src/app.module.ts:68–76` hardkodira HTTP 100/60 s, a `backend/src/auth/auth.controller.ts:54–59` login 10/60 s. Pregled modula i env konfiguracije nije našao E2E env za promjenu ili isključenje ovih granica; ne podešavati izmišljenu varijablu niti mijenjati backend. Ispravnost zavisi od **stvarnog zadnjeg pouzdanog hopa i sanitizacije XFF**, uključujući Next BFF (`frontend-next/lib/bff-client-ip.ts`). Ako svi dijele proxy IP ili zajednički javni NAT (npr. stadion/operator), dijele i bucket; ni ispravan XFF ne razlikuje više uređaja iza istog NAT-a. Spoofable XFF omogućava zaobilaženje. Staging mora dokazati različite javne IP-ove i odvojeno dokumentovati očekivano dijeljenje iza istog NAT-a; bez toga NO-GO. Vidjeti `STAGING-CHECKLIST.md` i `RISK-02`.
