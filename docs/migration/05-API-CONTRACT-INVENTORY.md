# 05 — Inventar API ugovora i plan automatske zaštite

**Datum:** 2026-11-29  
**Status:** `VERIFIKOVANO (dokaz: grep/ekstrakcija 50 kontrolera / 272 rute u backend/src, mobile/src, frontend/src, frontend-next/src)`  
**Sažetak:** Kompletan inventar zamrznutog backend API ugovora (`/api/v1/*`, 50 kontrolera, 272 rute: 72 `@Public`, 200 zaštićenih), upload servisa (`/api/v1/uploads/files/*`) i Socket.IO `/realtime` gatewaya (8 događaja). Jasno je označeno **33 `MOBILE-CRITICAL` API domena** i **7 `MOBILE-CRITICAL` Socket.IO događaja** koje koristi produkcijska `mobile/` aplikacija. Na kraju je konkretan prijedlog automatske CI zaštite ugovora (OpenAPI + route/DTO snapshot check).

---

## 1. Zamrznuti parametri ugovora (NE MIJENJATI — §1.1)

- **Prefiks:** `/api/v1` (globalni NestJS prefiks)
- **Auth model:** `Authorization: Bearer <accessToken>` (15m) + `/api/v1/auth/refresh` (`refreshToken`, 7d) za mobile; `httpOnly` kolačići (`fk_access_token`, `fk_refresh_token`) isključivo na Next.js BFF sloju (backend vidi isti Bearer header).
- **Format grešaka:** NestJS standardni JSON `{ statusCode, message, error }`
- **Upload putanja:** `/api/v1/uploads/files/<filename>` (mobilna gradi pun URL direktno)
- **Realtime namespace:** Socket.IO `/realtime` (`auth.token` za autentifikovane sesije, javne sobe `match:<id>`, `global`)

---

## 2. Matrica API domena (39 domena / 50 kontrolera / 272 rute)

| Endpoint / domena (`/api/v1/...`) | Vite | Next / BFF | Mobile | `MOBILE-CRITICAL` | Napomena |
|---|---|---|---|---|---|
| `POST /auth/login`, `/refresh`, `/logout`, `GET/PATCH /auth/me`, `/preferences`, `/password`, `/avatar` | DA | BFF `/api/auth/*` | DA (`mobile/src/lib/auth*`) | **DA** | Blokirati `/auth/login` i `/refresh` u generičkom Next proxyju (`F-SEC-007`); backend ugovor netaknut |
| `GET/POST/PATCH/DELETE /news/*` (javne + admin + kategorije) | DA | BFF + SSR | DA | **DA** | Bilingual polja (`titleBs/En`, `contentBs/En`), paginacija `{ data, meta }` |
| `GET/POST/PATCH/DELETE /categories/*` | DA | BFF | DA | **DA** | Kategorije vijesti |
| `GET/POST/PATCH/DELETE /matches/*` + `/matches/live`, `/matches/:id/events`, `/lineups`, `/stats` | DA | BFF + SSR | DA | **DA** | Ključno za javni match centar (`F-PAR-001`) i komentatora (`F-PAR-003`) |
| `GET /standings/*`, `POST /standings/recalculate` | DA | BFF + SSR | DA | **DA** | Ligaška tabela po sezoni/takmičenju |
| `GET/POST/PATCH/DELETE /clubs/*`, `/clubs/our` | DA | BFF + SSR | DA | **DA** | Podaci kluba, grbovi, uprava |
| `GET/POST/PATCH/DELETE /players/*` | DA | BFF + SSR | DA | **DA** | Roster, profili, statistike |
| `GET/POST/PATCH/DELETE /squads/*` | DA | BFF + SSR | DA | **DA** | Prvi tim i omladinske selekcije |
| `GET/POST/PATCH/DELETE /staff/*` | DA | BFF + SSR | DA | **DA** | Stručni štab i uprava |
| `GET/POST/PATCH/DELETE /competitions/*` | DA | BFF | DA | **DA** | Takmičenja |
| `GET/POST/PATCH/DELETE /seasons/*` | DA | BFF | DA | **DA** | Sezone |
| `GET/POST/PATCH/DELETE /gallery/*` | DA | BFF + SSR | DA | **DA** | Albumi i fotografije |
| `GET/POST/DELETE /uploads/*` + `GET /uploads/files/:name` | DA | BFF (slike direktno/keširano) | DA | **DA** | Popraviti `no-store` na Next proxyju (`F-SEC-002`); backend putanja zamrznuta |
| `GET/POST/PATCH/DELETE /pages/*` (CMS + 17 widgeta) | DA | BFF + SSR | DA | **DA** | Početna i `/stranica/:slug` |
| `GET/POST/PATCH/DELETE /navigation/*` | DA | BFF + SSR | DA | **DA** | Header/footer linkovi |
| `GET/POST/PATCH/DELETE /sponsors/*` | DA | BFF + SSR | DA | **DA** | Sponzori po nivoima |
| `GET/POST/PATCH/DELETE /trophies/*` | DA | BFF + SSR | DA | **DA** | Trofeji i uspjesi |
| `GET/POST/PATCH/DELETE /club-timeline/*` | DA | BFF + SSR | DA | **DA** | Historija kluba |
| `GET/PATCH /stadium/*` | DA | BFF + SSR | DA | **DA** | Stadion Luke |
| `GET/POST/PATCH /membership/*` + `/membership/checkout` + Monri callback + `/membership/my` | DA | BFF (`NIJE POČETO` UI) | DA | **DA** | Monri checkout tok + digitalna članska kartica (`F-PAR-001`) |
| `GET/POST/PATCH /ticketing/*` + `/tickets/checkout` + `/tickets/my` + `/tickets/scan` | DA | BFF (`NIJE POČETO` UI) | DA | **DA** | Kupovina karata, QR karta i Redar skener (`F-PAR-001`, `F-RBAC-004`) |
| `POST /payments/monri/callback`, `GET /payments/status/:id` | DA | BFF + redirect | DA | **DA** | Webhook/redirect povrat iz Monri-ja |
| `GET/POST/PATCH/DELETE /polls/*`, `POST /polls/:id/vote` | DA | BFF | DA | **DA** | Navijačke ankete |
| `GET/POST/PATCH/DELETE /videos/*` | DA | BFF + SSR | DA | **DA** | Video sekcija / YouTube |
| `GET/POST/PATCH/DELETE /audio/*` | DA | BFF + SSR | DA | **DA** | Audio / himna / podcast |
| `GET /search` | DA | BFF + SSR | DA | **DA** | Globalna pretraga |
| `GET /settings/public` | DA | BFF + SSR | DA | **DA** | Javne postavke kluba |
| `POST /contact` (javno) + `GET/PATCH /contact/*` (admin) | DA | BFF | DA (javno) | **DA** | Kontakt forma |
| `GET/POST /notifications/*`, `PATCH /notifications/:id/read` | DA | BFF | DA | **DA** | Obavijesti + mobilni push tokeni (`/push/*`) |
| `POST/DELETE /push/register` | NE | NE | DA (`mobile/src/lib/push.ts`) | **DA** | Isključivo mobilne push notifikacije (Expo/FCM) |
| `GET /app-releases/latest`, `/latest/download` + admin CRUD | DA | BFF (`F-B-001` bug) | DA | **DA** | Provjera verzije u mobilnoj i APK preuzimanje |
| `GET/POST /loyalty/*`, `/shop/*` | Parcijalno | Parcijalno (`F-B-005`) | DA | **DA** | Ne dirati backend rute ni kad se web shop sakrije (`Q1`) |
| `GET /health` | DA | Proxy/ops | DA (dijagnostika) | **DA** | Backend healthcheck |
| `GET/PATCH /settings` (admin SMTP/Monri) | DA | BFF | NE | NE | Samo Administrator (`settings.read/update`); ne pozivati za Moderatora (`F-RBAC-003`) |
| `GET/POST/PATCH/DELETE /newsletter/*` + email logovi | DA | BFF | NE | NE | Web admin newsletter + javna pretplata `POST /newsletter/subscribe` |
| `GET/POST/PATCH/DELETE /users/*` | DA | BFF | NE | NE | Upravljanje korisnicima (admin) |
| `GET/POST/PATCH/DELETE /roles/*` + `/permissions` | DA | BFF | NE | NE | Upravljanje RBAC ulogama (admin) |
| `GET /analytics/*` | DA | BFF | NE | NE | Web/poslovna analitika (admin) |
| `GET /audit/*` | DA | BFF | NE | NE | Audit log (admin) |

---

## 3. Matrica Socket.IO događaja (`backend/src/realtime/realtime.gateway.ts`, namespace `/realtime`)

| Event / kanal | Vite | Next / BFF | Mobile (`mobile/src/lib/realtime.ts`) | `MOBILE-CRITICAL` | Napomena |
|---|---|---|---|---|---|
| `join:match` / `leave:match` (client → server) | DA | Planirano (`F2`/`F4`) | DA | **DA** | Pretplata na sobu `match:<id>` |
| `match:score` (server → client) | DA | Planirano | DA | **DA** | Ažuriranje rezultata uživo |
| `match:event` (server → client) | DA | Planirano | DA | **DA** | Gol, karton, izmjena, komentar |
| `match:status` (server → client) | DA | Planirano | DA | **DA** | Status meča (`LIVE`, `HT`, `FT`) |
| `match:lineup` (server → client) | DA | Planirano | DA | **DA** | Ažuriranje sastava/formacije |
| `match:stats` (server → client) | DA | Planirano | DA | **DA** | Statistika meča uživo |
| `notification:new` (server → client) | DA | Polling u web adminu (`Q3`) | DA | **DA** | Push obavijest; WS auth ostaje nepromijenjen za mobile |
| `admin:audit` / sistemski broadcast | Parcijalno | NE (polling) | NE | NE | Web admin koristi REST BFF |

---

## 4. Automatska zaštita API ugovora (`F5-1` — `VERIFIKOVANO`)

Implementirano u `F5-1` bez ijedne izmjene u `backend/`, `mobile/`, `frontend/` ili `.github/workflows/ci.yml`:

1. **AST ekstraktor i snapshot checker (`scripts/contracts/extract-backend-routes.mjs`):**
   - Koristi TypeScript Compiler API za determinističku ekstrakciju svih **272 HTTP ruta** (`72` `@Public`, `200` zaštićenih, `249` `MOBILE-CRITICAL`), globalnog prefiksa `/api/v1`, auth guardova i `@RequirePermissions`/`@RequireAnyPermission`, request/response DTO klasa (**31 DTO** sa poljima i dekoratorima), statičkog mounta `/api/v1/uploads/files/` i **Socket.IO `/realtime` gatewaya** (`12` događaja, `8` `MOBILE-CRITICAL`: `match:join`, `match:leave`, `match:clock`, `match:comment`, `match:event`, `match:score`, `match:status`, `notification:new`).
   - Zamrznuti snapshot: [`contracts/backend-routes.snapshot.json`](./contracts/backend-routes.snapshot.json) (`SHA-256: 59b736d0c0c4c7ac9cc9c002602d2c5585bce7534ae292654ab8cd125807c8c9`).
2. **npm skripte i obavezan trag u `06-MOBILE-IMPACT-AND-FOLLOWUP.md`:**
   - `npm run check:api-contracts` pada (`exit 1`) na bilo koju razliku rute, guard/permission pravila, DTO polja ili Socket.IO događaja **i** ako posljednji `CONTRACT-SNAPSHOT-SHA256` u [`06-MOBILE-IMPACT-AND-FOLLOWUP.md`](./06-MOBILE-IMPACT-AND-FOLLOWUP.md) §3 ne odgovara snapshotu.
   - Ručno ažuriranje (`npm run update:api-contracts -- --confirm-mobile-impact`) zahtijeva eksplicitan unos u `06-MOBILE-IMPACT-AND-FOLLOWUP.md` prije nego što check prođe.
3. **CI prijedlog bez diranja postojećeg CI-ja:** [`CI-API-CONTRACT-PROPOSAL.patch`](./CI-API-CONTRACT-PROPOSAL.patch) (`git apply --check` = PASS; `.github/workflows/ci.yml` netaknut).
4. **RED → GREEN dokaz (`scripts/contracts/extract-backend-routes.test.mjs`, 4/4 PASS + live temp copy):**
   - Privremena izmjena `@Get('me')` → `@Get('me-v2-breaking')` u kopiji `backend/src` oborila check (`exit 1`, `[MOBILE-CRITICAL] Removed route: GET /api/v1/auth/me`); nakon reverta check vratio `exit 0` (`PASS`).

---

## 5. `F3-0` Contract Check: Mock fixture vs stvarni `backend/src` i Vite `frontend/src` (`F2-1`..`F2-3`)

| Endpoint / događaj | Stvarni `backend/src` ugovor | Vite `frontend/src` | Next `frontend-next/` + F2 mock | Otkrivena razlika & akcija (samo Next + mock, `0` izmjena u backendu) |
|---|---|---|---|---|
| `POST /payments/checkout/*` (`membership`, `tickets`, `season-pass`) | `PaymentsController` + `MonriProvider.bridgeUrl`: HTTP `201`, prima `{ membershipId/orderId/passId, successUrl, cancelUrl, provider? }` (server određuje cijenu, `BE-07/P-B07-1`); vraća `{ url: "${origin}/placanje/monri?sid=<ref>", sessionId: "<ref>", provider: "monri" }` | Šalje i zastarjeli `amount` (backend ignoriše) | Next ne šalje `amount`/`currency`; F2 mock je vraćao `200` + relativni `{ url: "/placanje/monri?sid=..." }` bez `sessionId`/`provider` | **POPRAVLJENO u mockovima (`f2-membership.integration.mjs`, `f2-ticketing.integration.mjs`)**: vraća `201` + apsolutni `${origin}/placanje/monri?sid=...` + `sessionId` + `provider`; Next `isSafeCheckoutRedirectUrl` već podržava oba oblika i pokriveno testom. |
| `POST /payments/*/confirm-session` (`membership`, `tickets`, `season-pass`) | `MonriOps.confirm*` / `StripeProvider` / `PaypalOps`: HTTP `201`, prima `{ sessionId, provider?, returnUrl? }`; vraća `{ membershipId/orderId/passId, status: 'ACTIVE' \| 'paid' }` (Stripe može vratiti i `paymentStatus` kad nije plaćeno); nevalidan digest → `400`, tuđi resurs → `400` | Šalje `{ sessionId, provider, returnUrl }` | Next šalje identično; F2 mock vraćao `200` umjesto `201` | **POPRAVLJENO u mockovima**: status usklađen na `201`, `MonriProvider.getForm()` usklađen sa svih 10+ potpisanih polja (`authenticity_token`, `digest`, `amount`, `currency`, `order_number`, `order_info`, `transaction_type`, `language`, `ch_full_name`, `ch_email`). |
| `POST /membership/public/join` | `MembershipService.joinOnline` (`JoinMembershipDto`): HTTP `201`, prima `{ email, password, firstName?, lastName? }`; vraća `{ membership, accessToken, refreshToken, user }`; postojeći email → `409 Conflict` prije `bcrypt.hash` | Direktno čuva `accessToken`/`refreshToken` u browseru | Prije `F3-0`: išlo kroz `/api/backend/membership/public/join` (curio JWT u browser JSON + dupli `/api/auth/login`!) | **POPRAVLJENO u Next BFF (`F-SEC-013`)**: ruta blokirana (`403`) u `/api/backend/[...path]`; dodan `/api/auth/join-membership` koji postavlja `httpOnly` kolačiće, **briše `accessToken`/`refreshToken` iz JSON odgovora**, postavlja `Cache-Control: no-store`, neutralizira `409` poruku na UI nivou; backend `409`/timing ostavljen kao **`MOB-08`** (zamrznut backend). |
| `POST /ticketing/reserve` | `TicketingController.reserve` + `TicketingOrdersService.reserve`: HTTP `201`, prima `{ matchId, category, categoryId?, quantity, paymentIntent? }` (inline TS tip, ne čita `price`; cijena iz server kategorije); vraća `TicketOrder` sa `tickets[]` i 128-bit QR (`ticket_<32hex>`) | Šalje iste ključeve bez klijentske cijene | Next šalje iste ključeve bez `price`; F2 mock vraćao `200` umjesto `201` | **POPRAVLJENO u mocku (`f2-ticketing.integration.mjs`)**: status `201`; ugovor 100% usklađen. |
| `GET /statistics/matches/:id/overview` | `StatisticsService.getMatchStatistics`: HTTP `200`, vraća `{ team: { home, away }, players: { home, away } }`; nepostojeći meč → `404` | Čita `team.{home,away}` i `players.{home,away}` | `MatchStatisticsOverview` + `f2-match-center.integration.mjs` 100% identični | **BEZ RAZLIKE** — potpuno usklađeno. |
| `GET /news/published` | `NewsController.findPublished`: HTTP `200`, vraća `News[]` (čisti niz, uključuje `relatedMatches: [{ matchId, match }]`, `category`, `tags`, `gallery`, `author`) | Filtrira po `relatedMatches` | `getRelatedNews` + `filterRelatedNewsForMatch` očekuju identičan `News[]` niz | **BEZ RAZLIKE** — potpuno usklađeno. |
| Socket.IO `match:comment` (i `match:event`) | `LiveService.addComment` → `prisma.liveComment.create`: emituje `{ id, matchId, userId, message, minute, createdAt }` u sobu `match:<id>` | Prima komentar sa `matchId` | Prije `F3-0`: `applyLiveRealtimeUpdate` nije odbacivao tuđi `matchId` na `match:event` i `match:comment`! | **POPRAVLJENO u Next (`lib/live-realtime.ts`)** sa RED→GREEN testom (`test/live-realtime.test.mjs`): tuđi `matchId` se striktno ignoriše na `match:event` i `match:comment`. |

---

## 7. Ugovor formata vijesti (`News.content` — `F4-3` MOBILE-CRITICAL revizija)

Verifikovano direktno u kodu prije implementacije Tiptap WYSIWYG editora:

| Sloj | Tačni fajlovi | Format / ponašanje | Kompatibilnost & ograničenja |
|---|---|---|---|
| **Backend storage** | `backend/src/news/news.service.ts`, `news-relations.util.ts`, `prisma/schema.prisma` | Čuva `News.content` doslovno kao HTML string (`String` u PostgreSQL). Backend ne mijenja HTML; zasebno validira `videoUrl` putem `news-video.util.ts`. | **ZAMRZNUTO** — Next editor mora slati isključivo čist, sanitizovan HTML u `content`. |
| **Vite proizvođač** | `frontend/src/components/admin/RichTextEditor.tsx`, `rich-text-extensions.ts`, `secure-youtube.ts` | `@tiptap/react@3.35.0` sa `StarterKit` (`heading: [2, 3]`), `Underline`, `Link` (`rel="noopener noreferrer"`), `Image` i `SecureYoutube` (`<div data-youtube-video=""><iframe src="https://www.youtube.com/embed/..."></iframe></div>`). | Referentni format za postojeće vijesti u bazi. |
| **Next javni potrošač** | `frontend-next/app/vijesti/[slug]/page.tsx`, `lib/parse-safe-cms-html.ts`, `lib/safe-cms-html.tsx` | Allowlist parser (`SafeCmsHtml`): renderuje `p`, `br`, `h2`–`h4`, `strong`/`b`, `em`/`i`, `u`, `s`, `ul`, `ol`, `li`, `blockquote`, `a` (http/https/mailto/relativni), `img` (sigurni `mediaUrl`), `div[data-youtube-video]` i `iframe` **isključivo kroz `toSafeVideoEmbedUrl()`** (HTTPS YouTube/Vimeo + strogi `sandbox`). | Svaki nepodržani tag (`<script>`, `<style>`, `<table>`, `<form>`, `on*`, `style=`, nepouzdani `<iframe>`) biva uklonjen. |
| **Mobilni potrošač** | `mobile/app/news/[slug].tsx`, `mobile/src/components/news/NewsHtmlBody.tsx`, `mobile/src/lib/html-text.ts` | `htmlToParagraphs(html)` zove `stripHtml(html)`: pretvara `<br>` i `</p>` u `\n`, uklanja `<p ...>` i sve preostale `<...>` tagove, dekodira osnovne HTML entitete (`&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;`, `&nbsp;`, numeričke) i prikazuje svaki pasus u `<Text>`. | **KOMPATIBILNO:** Standardni HTML podskup (`<p>`, `<h2>`, `<h3>`, `<strong>`, `<em>`, `<u>`, `<s>`, `<ul>`/`<ol>`/`<li>`, `<blockquote>`, `<a>`, `<img>`, `<div data-youtube-video><iframe></div>`, `<br>`) ostaje 100% čitljiv u mobilnoj aplikaciji bez curenja tagova ili JSON-a. |

**Obavezni sigurnosni i round-trip podskup za Next Tiptap (`frontend-next/lib/news-rich-html.ts`):**
- Dozvoljeni tagovi: `p`, `br`, `h2`, `h3`, `strong`, `b`, `em`, `i`, `u`, `s`, `ul`, `ol`, `li`, `blockquote`, `a`, `img`, `div` (samo `data-youtube-video`), `iframe` (samo HTTPS YouTube/Vimeo normalizovan kroz `toSafeVideoEmbedUrl()` sa `sandbox="allow-scripts allow-same-origin allow-presentation"`).
- Zabranjeni čvorovi/markovi (isključeni u Tiptap `StarterKit` + očišćeni u `sanitizeNewsHtml()`): `codeBlock`, `code`, `horizontalRule`, `table`, `form`, `input`, `script`, `style`, `svg`, `object`, `embed`, `style="..."`, svi `on*` atributi, `javascript:`/`data:` URL-ovi.
- Verifikacija: `frontend-next/test/f4-3-writer-tiptap.test.mjs` provjerava round-trip na realističnoj vijesti i prolaz kroz stvarni `mobile/src/lib/html-text.ts` (`htmlToParagraphs`).


