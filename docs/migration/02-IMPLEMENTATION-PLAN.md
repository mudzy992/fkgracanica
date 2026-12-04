# 02 — Plan implementacije migracije (Vite → Next.js)

**Datum:** 2026-11-29  
**Status:** `NIJE POČETO (čeka komandu „GO + ID faze“)`  
**Sažetak:** Kompletan, sekvencijalni plan migracije podijeljen u **10 faza (`F0`–`F9`)** i **27 PR-veličine zadataka**. Svaka faza ima jasne ulazne i izlazne kriterije i ostavlja sistem u potpuno radnom stanju. Svaki zadatak sadrži ID, povezane nalaze iz [`01-FINDINGS.md`](./01-FINDINGS.md), tačne fajlove/module, kriterij prihvatanja, testove, **mobile-safety provjeru**, procjenu napora (`S/M/L`) i rollback napomenu. Dashboardi po ulogama u fazi `F4` su striktno podijeljeni po pravilu **1 uloga = 1 segment**.

---

## Pregled redoslijeda faza

`F0 (Temelji/BFF/Sigurnost)` → `F1 (Shell/Auth/Dekodiranje)` → `F2 (Javne rute P1: Transakcije & Live)` → `F3 (Javne rute P2: CMS & Sadržaj)` → `F4 (6 Role Dashboarda: 1 uloga = 1 segment)` → `F5 (Testovi/E2E/API Contract Guard)` → `F6 (Performanse/SEO/PWA/a11y)` → `F7 (Docker/CI/Staging Smoke)` → `F8 (Cutover)` → `F9 (Uklanjanje Vite-a, nakon 14d stabilnosti)`

---

## FAZA `F0` — Temelji, BFF i uklanjanje svih sigurnosnih BLOKERA — `VERIFIKOVANO (2026-11-29)`
- **Ulazni kriterij:** Faze 1–4 završene, komanda `GO F0`.
- **Izlazni kriterij:** Svi `F-SEC-001`–`F-SEC-009` i `F-B-001` zatvoreni; `lint`, `typecheck`, `build` i prošireni BFF integracijski testovi prolaze; `git diff backend/ mobile/` = 0.

### `F0-1` — BFF IP forwarding, 401 POST body retry i blokiranje raw auth ruta — `VERIFIKOVANO (2026-11-29)`
- **Povezani nalazi:** `F-SEC-001`, `F-SEC-003`, `F-SEC-007`
- **Tačni fajlovi/moduli:** `frontend-next/lib/bff-client-ip.ts`, `frontend-next/app/api/backend/[...path]/route.ts`, `frontend-next/app/api/auth/{login,logout}/route.ts`, `frontend-next/test/{bff-client-ip.test.mjs,f0-bff-security.integration.mjs}`
- **Kriterij prihvatanja:** BFF prosljeđuje `X-Forwarded-For`/`X-Real-IP`; `POST`/`PUT`/`PATCH` nakon `401` + refresh uspješno ponavlja zahtjev bez 502; `/api/backend/auth/login|refresh|logout` vraća `403`.
- **Potrebni testovi:** HTTP integracijski testovi za XFF prosleđivanje, 401→refresh→POST retry s JSON i form payloadom, 403 za raw auth rute.
- **Mobile-safety provjera:** `NE` (samo Next BFF; potvrditi `git diff --stat backend/ mobile/` = prazno).
- **Napor:** `S` | **Rollback:** `git revert <commit>`.

### `F0-2` — BFF cache politika za `/uploads/files/*` i popravka `/aplikacija` APK linka — `VERIFIKOVANO (2026-11-29)`
- **Povezani nalazi:** `F-SEC-002`, `F-B-001`
- **Tačni fajlovi/moduli:** `frontend-next/app/api/backend/[...path]/route.ts`, `frontend-next/app/aplikacija/page.tsx`, `frontend-next/test/f0-bff-security.integration.mjs`
- **Kriterij prihvatanja:** `/uploads/files/*` nosi `Cache-Control: public, max-age=31536000, immutable` (bez `no-store`); APK link na `/aplikacija` koristi javnu relativnu proxy rutu (nigdje `http://backend:3000`).
- **Potrebni testovi:** Unit/HTTP test za `Cache-Control` header i izlazni `href` na `/aplikacija`.
- **Mobile-safety provjera:** `NE` (`backend` `/api/v1/uploads/files/*` i `/app-releases/latest/download` nepromijenjeni).
- **Napor:** `S` | **Rollback:** `git revert <commit>`.

### `F0-3` — `proxy.ts` refresh cookie podrška, Open Redirect i YouTube iframe/CSRF/Headers zaštita — `VERIFIKOVANO (2026-11-29)`
- **Povezani nalazi:** `F-SEC-004`, `F-SEC-005`, `F-SEC-006`, `F-SEC-008`, `F-SEC-009`, `F-SEC-011`
- **Tačni fajlovi/moduli:** `frontend-next/proxy.ts`, `frontend-next/lib/{security.ts,env.ts,media.ts,auth-cookies.ts}`, `frontend-next/app/prijava/{page.tsx,PrijavaClient.tsx}`, `frontend-next/app/vijesti/[slug]/page.tsx`, `frontend-next/next.config.mjs`, `frontend-next/app/api/health/route.ts`, `frontend-next/test/{security.test.mjs,f0-bff-security.integration.mjs}`
- **Kriterij prihvatanja:** `proxy.ts` pušta korisnika sa `fk_refresh_token`; `?next=//evil.tld` biva odbijen; `<iframe src>` prihvata samo validne `youtube-nocookie.com/embed/*`; CSRF `Origin` check aktivan na BFF mutacijama; security headeri (CSP/HSTS/XCTO/RP) podešeni; `/api/health` vraća `200 OK`.
- **Potrebni testovi:** Unit testovi za `sanitizeNextPath()`, `toSafeYouTubeEmbedUrl()`, CSRF validator i `proxy.ts` cookie matrice.
- **Mobile-safety provjera:** `NE` (isključivo `frontend-next/`).
- **Napor:** `M` | **Rollback:** `git revert <commit>`.

---

## FAZA `F1` — Zajednički shell, čišćenje code-golfed koda i ISR temelji — `VERIFIKOVANO (2026-11-29)`
- **Ulazni kriterij:** `F0` završena.
- **Izlazni kriterij:** Svih 23 code-golfed fajlova dekodirano (Prettier u `67ad111`) i modularizovano (`a963fb5`); `SafeCmsHtml` podržava sigurne `<img>` i YouTube/Vimeo `<iframe>`; dev artefakti očišćeni; `/premium/*`, `/admin/shop` i `/admin/loyalty` skriveni iza feature-flaga (`Q1`); `cookies()` uklonjen iz `app/layout.tsx` i ISR vraćen na 16 javnih ruta (49 `○` / 27 `ƒ`, `Q2`).

### `F1-1` — Dekodiranje i modularizacija 23 code-golfed fajla — `VERIFIKOVANO (F1-1a 67ad111 + F1-1b a963fb5, 2026-11-29)`
- **Povezani nalazi:** `F-B-002`, `F-API-003`
- **Tačni fajlovi/moduli:** Svih 23 code-golfed fajlova u `frontend-next/{app,components}/` + 22 novokreirana modularna fajla u `components/admin/{competitions,clubs,media,cms,ticketing,users,news,communications,membership}/` i `components/public/cms/`.
- **Kriterij prihvatanja:** Dva odvojena commita (`F1-1a` čisti Prettier sa `BUILD_ROUTES_IDENTICAL=YES`; `F1-1b` modularizacija bez promjene logike), `lint` + `typecheck` + `build` + 103/103 unit + 4 HTTP suita PASS, 0 izmjena u `backend/` i `mobile/`.
- **Potrebni testovi:** Kompletan unit i HTTP integracijski suite + diff `next build` route tabele prije/poslije.
- **Mobile-safety provjera:** `NE` (samo refaktor unutar `frontend-next/`).
- **Napor:** `M` | **Rollback:** `git revert a963fb5 67ad111`.

### `F1-2` — `SafeCmsHtml` sanitizer, Light/Dark tema + ISR bez root `cookies()` (`Q2`), feature-flag (`Q1`) i čišćenje dev artefakata — `VERIFIKOVANO (2026-11-29)`
- **Povezani nalazi:** `F-B-003`, `F-B-004`, `F-B-005`, `F-NXT-001`, `F-DAT-002` *(novi)*, `F-SEC-012` *(novi)*
- **Tačni fajlovi/moduli:** `frontend-next/lib/{theme.ts,feature-flags.ts,video-embed.mjs,security.ts,parse-safe-cms-html.ts,safe-cms-html.tsx,public-metadata.ts}`, `frontend-next/app/{layout.tsx,globals.css}`, `frontend-next/components/public/{ThemeToggle.tsx,PublicShell.tsx}`, `frontend-next/components/admin/{admin-nav.ts,AdminLayout.tsx}`, `frontend-next/proxy.ts`, `frontend-next/next.config.mjs`, `frontend-next/app/admin/{scan,shop,stanje}/page.tsx`, 16 ISR/premium ruta, `frontend-next/test/{safe-cms-html.test.mjs,theme-and-flags.test.mjs,f1-features.integration.mjs,cms-renderer-http.mjs}`
- **Kriterij prihvatanja:** `SafeCmsHtml` propušta sigurne HTTPS/relativne `<img>` i YouTube/Vimeo `<iframe>` sa `sandbox`, a blokira `http:`/`javascript:`/`data:`/`srcdoc`; `cookies()` uklonjen iz root `layout.tsx` (build prelazi sa `3 ○ / 73 ƒ` na `49 ○ (16 ISR 1m/1y) / 27 ƒ`); pre-hydration Light/Dark skripta verifikovana u VM i live HTML bez flasha; `/premium/*`, `/admin/shop` i `/admin/loyalty` skriveni iza `FEATURE_PREMIUM_MODULES` (404 off / 200+307 on); dev artefakti uklonjeni; dopunjeni `07-CUTOVER-AND-ROLLBACK.md`, `01-FINDINGS.md` i `08-DECISIONS-AND-OPEN-QUESTIONS.md`.
- **Potrebni testovi:** `lint`, `typecheck`, `build`, 109/109 unit (`test/*.test.mjs`), `test:f1`, `test:f0-bff`, `test:auth-proxy`, `cms-renderer-http.mjs`, `pwa-http.mjs`.
- **Mobile-safety provjera:** `NE` (`git diff --stat -- backend/ mobile/` prazan).
- **Napor:** `M` | **Rollback:** `git revert <commit>`.

---

## FAZA `F2` — Javne rute (Prioritet 1: BFF upload cache fix, ISR audit, Match Centar, Članstvo, Ulaznice) — `VERIFIKOVANO (2026-11-29)`
- **Ulazni kriterij:** `F1` završena.
- **Izlazni kriterij:** Zatvoreni `F-DAT-002` i BLOKER `F-PAR-001`; sva 3 `NIJE POČETO` stuba (`/utakmice/[id]`, `/clanstvo`, `/ulaznice`) i `/placanje/monri` imaju pun funkcionalni paritet, RED→GREEN unit + live HTTP integracijske testove, i `0` izmjena u `backend/` i `mobile/`.

### `F2-0` — BFF `immutable` cache ograničen strogo na UUIDv4 `originals/` (`F-DAT-002`) — `VERIFIKOVANO (c68fa3a)`
- **Povezani nalazi:** `F-DAT-002` (`VERIFIKOVANO`)
- **Tačni fajlovi/moduli:** `frontend-next/lib/bff-upload-cache.ts`, `frontend-next/app/api/backend/[...path]/route.ts`, `frontend-next/test/bff-upload-cache.test.mjs`, `frontend-next/test/f0-bff-security.integration.mjs`
- **Kriterij prihvatanja:** `immutable` isključivo za `/uploads/files/originals/<uuidv4>.{ext}`, svi ostali uploadi (`thumbs/`, `medium/`, non-UUID) `public, max-age=86400, stale-while-revalidate=604800`, 0 backend izmjena.

### `F2-0b` — ISR language audit, CSP prihvaćen rizik, `F1-1b` test rizik, `Q5` Socket.IO zaključak — `VERIFIKOVANO (bdcc41e)`
- **Povezani nalazi:** `F-NXT-006`, `F-TST-002`, `F-SEC-012` (`PRIHVAĆEN RIZIK` / `RISK-01`), `Q5` (`ZATVORENO`)
- **Tačni fajlovi/moduli:** `docs/migration/{01-FINDINGS,07-CUTOVER-AND-ROLLBACK,08-DECISIONS-AND-OPEN-QUESTIONS,09-BACKLOG-OUT-OF-SCOPE}.md`

### `F2-1` — Javni Match Centar (`/utakmice/[id]`) + Socket.IO `/realtime` relativni path (`Q5`) — `VERIFIKOVANO (70c331f)`
- **Povezani nalazi:** `F-PAR-001` (dio 1/3), `F-PAR-003` (javni dio), `Q5`
- **Tačni fajlovi/moduli:** `frontend-next/app/utakmice/[id]/{page.tsx,MatchCenterClient.tsx,MatchCenterSections.tsx}`, `frontend-next/lib/{live-realtime.ts,match-center.ts,live-match.ts}`, `frontend-next/app/live/[id]/useLiveMatchRealtime.ts`, `frontend-next/test/{match-center.test.mjs,live-realtime.test.mjs,f2-match-center.integration.mjs}`
- **Mobile-safety provjera:** `DA` — relativni `/realtime` + `/socket.io` preko reverse proxyja (zabranjen BFF i cross-origin), 0 izmjena u `backend/src/realtime/` i `mobile/`.

### `F2-2` — Tok članstva i Monri checkout (`/clanstvo` + `/placanje/monri`) — `VERIFIKOVANO (c47c925)`
- **Povezani nalazi:** `F-PAR-001` (dio 2/3)
- **Tačni fajlovi/moduli:** `frontend-next/app/clanstvo/{page.tsx,MembershipClient.tsx,MembershipCardView.tsx}`, `frontend-next/app/placanje/monri/MonriBridgeClient.tsx`, `frontend-next/components/public/QrCodeImage.tsx`, `frontend-next/lib/{payment-return.ts,membership-public.ts}`, `frontend-next/test/{f2-membership-payment.test.mjs,f2-membership.integration.mjs}`
- **Mobile-safety provjera:** `DA` — postojeći `/api/v1/membership/*` i `/api/v1/payments/*`, 0 klijentskih iznosa/tajni, potvrda strogo sa servera, dokazana double-submit/refresh idempotencija i success/cancel/failure/expired-session (401) tokovi.

### `F2-3` — Tok kupovine ulaznica, Monri checkout i QR ulaznica (`/ulaznice` + `/placanje/monri`) — `VERIFIKOVANO`
- **Povezani nalazi:** `F-PAR-001` (`VERIFIKOVANO`)
- **Tačni fajlovi/moduli:** `frontend-next/app/ulaznice/{page.tsx,TicketsClient.tsx,TicketOrderList.tsx}`, `frontend-next/lib/ticketing-public.ts`, `frontend-next/test/{f2-ticketing-payment.test.mjs,f2-ticketing.integration.mjs}`
- **Mobile-safety provjera:** `DA` — postojeći `/api/v1/ticketing/*` i `/api/v1/payments/*`, 0 klijentske cijene/valute, dokazana 128-bit QR entropija (`ticket_<32 hex>`) i `404` zaštita tuđih narudžbi za druge korisnike.

---

## FAZA `F3` — Javne rute (Prioritet 2: `F3-0`..`F3-4`) — `ZAVRŠENO & VERIFIKOVANO (2026-11-29)`
- **Ulazni kriterij:** `F2` završena (`VERIFIKOVANO`).
- **Izlazni kriterij:** `F3-0` BFF/contract audit, pravi HTTP `404` na svih 7 dinamičkih ruta, svih 17 CMS widgeta sanitizirano, 23 `error`/`loading` granice bez soft-404, 34 `301` redirecta + `sitemap.xml` + `robots.txt` + JSON-LD + canonical/OG/Twitter, te a11y/contrast/reduced-motion/`next/image` za javne rute — **SVE PASS** (141/141 unit + 11 integracijskih HTTP suita).

### `F3-0` — Sigurnosni hardening join BFF toka, F2 contract audit i export — `VERIFIKOVANO (fd4d6fc)`
- **Tačni fajlovi/moduli:** `frontend-next/app/api/auth/join-membership/route.ts`, `app/api/backend/[...path]/route.ts`, `lib/live-realtime.ts`, `docs/migration/{05-API-CONTRACT-INVENTORY,06-MOBILE-IMPACT-AND-FOLLOWUP}.md` (`MOB-08`).

### `F3-1` — Pravi HTTP `404` (`notFound()`) na svih 7 dinamičkih javnih ruta — `VERIFIKOVANO (1f33f40)`
- **Povezani nalazi:** `F-PAR-006`, `F-NXT-002`
- **Tačni fajlovi/moduli:** `app/{utakmice/[id],klub/[slug],igrac/[id],vijesti/[slug],p/[slug],live/[id],galerija/[slug]}/page.tsx`, `app/not-found.tsx`, `test/f3-not-found.integration.mjs` (7/7 `404` na nepostojećim i `200` na postojećim resursima).

### `F3-2` — Svih 17 CMS widgeta sanitizirano + inline newsletter + 23 `error`/`loading` granice — `VERIFIKOVANO (3645be1)`
- **Povezani nalazi:** `F-PAR-002`, `F-PAR-006`
- **Tačni fajlovi/moduli:** `components/public/CmsPageSections.tsx`, `components/public/cms/{cms-section-helpers.tsx,NewsletterInlineForm.tsx}`, `lib/media-url.ts`, `components/public/{RouteLoadingSkeleton,RouteErrorFallback}.tsx`, `app/{error,global-error}.tsx`, 10 `error.tsx` i 10 leaf ne-`notFound()` `loading.tsx`, `test/f3-cms-17-widgets.integration.mjs`.

### `F3-3` — `301` redirect mapa, `sitemap.xml`, `robots.txt`, JSON-LD i canonical/OG/Twitter paritet — `VERIFIKOVANO (7d76f85)`
- **Povezani nalazi:** `F-A-002`, `F-NXT-002`, `F-DAT-001`
- **Tačni fajlovi/moduli:** `next.config.mjs` (`statusCode: 301`), `app/{sitemap.ts,robots.ts,layout.tsx}`, `lib/{seo-json-ld.ts,public-metadata.ts}`, svih 22 javne stranice, `test/{seo-json-ld.test.mjs,f3-seo-and-redirects.integration.mjs}`, `docs/migration/03-ROUTE-PARITY-MATRIX.md` §5.

### `F3-4` — Javni A11y (WCAG AA dark+light), `reduced-motion`, semantika, responsive i `next/image` — `VERIFIKOVANO (6b172e6)`
- **Povezani nalazi:** `F-NXT-003` (javne rute), `F-NXT-005` (statička + matematička verifikacija; live headless Chromium 375/768/1280 + axe ostaju za `F5`/`F6`)
- **Tačni fajlovi/moduli:** `app/globals.css`, `components/public/{PublicShell,CmsPageSections,GalleryPhotoGrid}.tsx`, `app/{liga,prijava,galerija/[slug],igrac/[id],klub/[slug],vijesti/[slug],trofeji,tim,o-klubu/kuca-slavnih,muzej,sponzori,clanstvo,live/[id],utakmice/[id],platforma}/*`, `test/f3-a11y-and-perf.test.mjs`.

---

## FAZA `F4` — Refaktor svih 6 dashboarda po ulogama (1 uloga = 1 segment)
- **Ulazni kriterij:** `F3` završena.
- **Izlazni kriterij:** Svih 6 uloga ima fail-closed server RBAC, namjenski dashboard iz [`04-ROLE-PERMISSION-MATRIX.md`](./04-ROLE-PERMISSION-MATRIX.md), 0 UI↔backend 403 nekonzistentnosti i pun admin paritet (Tiptap, `⌘K`, `NotificationBell`, `EmailLogPanel`).

### `F4-0` — Fail-closed RBAC shell, navigacija po dozvolama, `⌘K` i `NotificationBell` — `VERIFIKOVANO (mock)`
- **Povezani nalazi:** `F-RBAC-002`, `F-PAR-005`
- **Tačni fajlovi/moduli:** `frontend-next/lib/{rbac.ts,admin-route-permissions.ts,role-home.ts,auth.tsx,auth-sync.ts,api.ts}`, `frontend-next/app/admin/layout.tsx`, `frontend-next/components/admin/{AdminLayout.tsx,admin-nav.ts,NotificationBell.tsx,AdminCommandPalette.tsx}`, `frontend-next/test/{f4-rbac-matrix.test.mjs,f4-rbac-shell.integration.mjs}`.
- **Dokaz:** `test:f4-rbac-matrix` (svih 6 uloga × 41 backend dozvola × sve admin rute & akcije direktno protiv `backend/src/rbac/rbac-seed.constants.ts` i `permissions.ts`, fail-closed na `null`/error/`Član`/unmapped, mid-session downgrade & `401`/`403` pravila, `Q3` 30s polling, `⌘K` filtriranje) + `test:f4-rbac` (6/6 live HTTP BFF provjera).
- **Mobile-safety provjera:** `git diff --stat 270cc85 -- backend/ mobile/ frontend/` = prazno.

### `F4-1` — Segment 1: Dashboard za `Administrator` (Command Center + RBAC UI) — `VERIFIKOVANO (mock)`
- **Povezani nalazi:** `F-RBAC-001`, `F-RBAC-006`
- **Tačni fajlovi/moduli:** `frontend-next/components/admin/dashboards/AdminDashboard.tsx`, `frontend-next/app/admin/page.tsx`, `frontend-next/lib/{users-admin-model.ts,permissions.ts}`, `frontend-next/components/admin/users/UserAdminEditors.tsx`, `frontend-next/app/admin/{postavke,audit}/page.tsx`, `frontend-next/test/f4-1-admin-dashboard.test.mjs`.
- **Dokaz:** 4 primarne KPI kartice + operativni pregled (`GET /dashboard/kpis`), Audit feed (`GET /audit?page=1&limit=8`), grupisana 6-domenska harmonika za svih 41 backend dozvola u `RoleEditor`, čisti nazivi bez sirovih permission stringova u `/admin/postavke` i `/admin/audit`, `147/147` unit testova PASS.
- **Mobile-safety provjera:** `git diff --stat 270cc85 -- backend/ mobile/ frontend/` = prazno.

### `F4-2` — Segment 2: Dashboard za `Moderator` + popravka `/admin/komunikacije` 403 & `EmailLogPanel` — `VERIFIKOVANO (mock)`
- **Povezani nalazi:** `F-RBAC-001`, `F-RBAC-003`, `F-PAR-005`
- **Tačni fajlovi/moduli:** `frontend-next/components/admin/dashboards/ModeratorDashboard.tsx`, `frontend-next/app/admin/page.tsx`, `frontend-next/components/admin/communications/{CommunicationsAdmin.tsx,NewsletterTabs.tsx,EmailLogPanel.tsx,communications-shared.tsx}`, `frontend-next/lib/communications-admin-model.ts`, `frontend-next/test/{f4-2-moderator-communications.test.mjs,f4-2-moderator.integration.mjs}`.
- **Dokaz:** Moderator bez `settings.read` uspješno otvara urednički centar, pregledava i šalje newsletter kampanje i eksportuje CSV uz **0 HTTP 403** i **0 poziva na `/settings/private` i `/email-log`** (`test:f4-2` 4/4 PASS + `149/149` unit testova PASS); `EmailLogPanel` montiran isključivo za uloge sa `settings.read`.
- **Mobile-safety provjera:** `git diff --stat 270cc85 -- backend/ mobile/ frontend/` = prazno.

### `F4-3` — Segment 3: Dashboard za `Writer` + Mobile-Safe Tiptap WYSIWYG i Media Picker — `VERIFIKOVANO (mock)`
- **Povezani nalazi:** `F-RBAC-001`, `F-PAR-004`, `F-PAR-005`
- **Tačni fajlovi/moduli:** `frontend-next/components/admin/dashboards/WriterDashboard.tsx`, `frontend-next/components/admin/news/{TiptapNewsEditor.tsx,NewsEditorFields.tsx,NewsEditor.tsx}`, `frontend-next/lib/news-rich-html.ts`, `frontend-next/app/admin/{page.tsx,vijesti/page.tsx}`, `frontend-next/package.json`, `frontend-next/test/f4-3-writer-tiptap.test.mjs`, `docs/migration/05-API-CONTRACT-INVENTORY.md` (§7).
- **Dokaz:** Revizija formata vijesti (`News.content`) dokumentovana za backend/Vite/Next/mobile u `05-API-CONTRACT-INVENTORY.md` §7; `@tiptap/*@3.35.0` ograničen na mobilno-kompatibilni podskup (`p`, `br`, `h2`, `h3`, `strong`, `em`, `u`, `s`, `ul`/`ol`/`li`, `blockquote`, `a`, `img`, `div[data-youtube-video]>iframe` normalizovan isključivo kroz `toSafeVideoEmbedUrl()` sa `youtube-nocookie.com` + `sandbox`); round-trip i stvarni `mobile/src/lib/html-text.ts` (`htmlToParagraphs`) + XSS/table/form test (`152/152` PASS); `WriterDashboard` bez akcija objave/odobravanja.
- **Mobile-safety provjera:** `git diff --stat 270cc85 -- backend/ mobile/ frontend/` = prazno.

### `F4-4` — Segment 4: Dashboard za `Komentator` (Matchday Live Desk & Live Konzola) — `VERIFIKOVANO (mock)`
- **Povezani nalazi:** `F-RBAC-001`, `F-PAR-003`
- **Tačni fajlovi/moduli:** `frontend-next/components/admin/dashboards/CommentatorDashboard.tsx`, `frontend-next/components/admin/live/LiveMatchDesk.tsx`, `frontend-next/lib/live-admin-model.ts`, `frontend-next/app/admin/{page.tsx,live/page.tsx}`, `frontend-next/test/f4-4-commentator-live.test.mjs`.
- **Dokaz:** `CommentatorDashboard` (Matchday Live Desk bez akcija odobravanja/brisanja utakmica), touch targeti `min-h-12` (≥48px), relativni Socket.IO `/realtime` reconnect indikator (`Povezano` / `Ponovno povezivanje…` / `Van mreže`) sa auto-refetch, i `createLiveSingleFlightGuard()` idempotency zaštita od dvostrukih golova/događaja; `buildLiveEventPayload()` usklađen sa `backend/src/live/live.dto.ts` i `mobile/src/lib/realtime.ts`; `156/156` unit testova PASS.
- **Mobile-safety provjera:** `git diff --stat 270cc85 -- backend/ mobile/ frontend/` = prazno.

### `F4-5` — Segment 5: Dashboard za `Redar` (Full-Screen Kamera QR Skener) — `VERIFIKOVANO (mock)`
- **Povezani nalazi:** `F-RBAC-001`, `F-RBAC-004`
- **Tačni fajlovi/moduli:** `frontend-next/app/admin/scan/page.tsx`, `frontend-next/components/admin/ticketing/QrScannerDesk.tsx`, `frontend-next/lib/ticket-scanner-model.ts`, `frontend-next/components/admin/AdminLayout.tsx`, `frontend-next/package.json` (`jsqr@1.4.0`), `frontend-next/test/f4-5-redar-scanner.test.mjs`, `docs/migration/07-CUTOVER-AND-ROLLBACK.md`.
- **Dokaz:** `Redar` ulazi direktno na `/admin/scan` u full-screen kiosk režimu bez admin sidebara, bez `⌘K` i bez polling zvonca; kamera QR skener (`getUserMedia` + `BarcodeDetector` sa `jsqr` fallbackom + cooldown dedupe), ručni fallback unos, visoko-kontrastni zeleni/crveni baner (`VALID`, `ALREADY_USED`, `INVALID`, `NETWORK_ERROR`), brojač sesije i zadnjih 10 skeniranja; HTTPS zahtjev dokumentovan u `07-CUTOVER-AND-ROLLBACK.md` (uz `Permissions-Policy: camera=(self)` u `next.config.mjs`); `161/161` unit testova PASS.
- **Mobile-safety provjera:** `git diff --stat 270cc85 -- backend/ mobile/ frontend/` = prazno (koristi postojeće `POST /ticketing/validate` i `POST /ticketing/inspect`).

### `F4-6` — Segment 6: Portal za `Član` (`/moj-racun`) i preusmjerenje iz `/admin` — `VERIFIKOVANO (mock)`
- **Povezani nalazi:** `F-RBAC-001`, `F-RBAC-005`
- **Tačni fajlovi/moduli:** `frontend-next/app/moj-racun/page.tsx`, `frontend-next/components/member/{MemberPortalClient.tsx,QrCodeImage.tsx}`, `frontend-next/lib/member-portal-model.ts`, `frontend-next/app/prijava/PrijavaClient.tsx`, `frontend-next/proxy.ts`, `frontend-next/app/admin/profil/page.tsx`, `frontend-next/test/{f4-6-member-portal.test.mjs,f4-6-member-idor.integration.mjs}`, `docs/migration/STAGING-CHECKLIST.md`.
- **Dokaz:** `Član` (0 admin dozvola) nakon prijave sa `/prijava` (čak i sa `?next=/admin*`) ulazi direktno na `/moj-racun` (`Q4`), ne može ući u `/admin`, vidi digitalnu QR člansku karticu (`GET /membership/me`), plaćene QR ulaznice (`GET /ticketing/orders` uz strogo zaključavanje QR-a za neplaćene) i postavke obavijesti (`PATCH /auth/preferences`); IDOR dokaz (`test:f4-6` 6/6 PASS) potvrđuje `403`/`404` pri pokušaju pristupa tuđem `orderId` ili admin endpointima; `164/164` unit testova PASS.
- **Mobile-safety provjera:** `git diff --stat 270cc85 -- backend/ mobile/ frontend/` = prazno.

---

## FAZA `F5` — Testovi, Playwright E2E i automatska zaštita API ugovora
- **Ulazni kriterij:** `F4` završena.
- **Izlazni kriterij:** `F5-0` sigurnosna i scope revizija zatvorena; automatski API contract check aktivan (`F5-1`); Playwright E2E + Docker E2E okruženje + `E2E-RUN-GUIDE.md` spremni (`F5-2`, dok status ruta ostaje `VERIFIKOVANO (mock)` sve do stvarnog pokretanja u okruženju sa Chromiumom).

### `F5-0` — Scope disciplina (`⌘K` default OFF), runtime RBAC, Redar PII, cross-tab signal & zavisnosti — `VERIFIKOVANO (mock)`
- **Tačni fajlovi/moduli:** `frontend-next/lib/{feature-flags.ts,rbac.ts}`, `frontend-next/components/admin/{AdminLayout.tsx,news/NewsEditorFields.tsx}`, `frontend-next/test/f5-0-hardening.test.mjs`, `docs/migration/{01-FINDINGS.md,09-BACKLOG-OUT-OF-SCOPE.md}`.
- **Dokaz:** `AdminCommandPalette (⌘K)` isključen iza default-OFF flaga `FEATURE_ADMIN_COMMAND_PALETTE` i upisan u `09-BACKLOG-OUT-OF-SCOPE.md`; runtime RBAC test za prilagođene/izmijenjene uloge (`isExclusiveGateScanner`, `canPerformAdminAction`, `filterNavGroupsForPermissions`, `evaluateAdminAccess`); Redar skener dokazan bez dodatnih PII upita/polja; cross-tab logout dokazan da piše samo numerički timestamp u `localStorage`; `npm audit` = `0` ranjivosti, MIT/Apache-2.0 licence, Tiptap preko `next/dynamic({ ssr: false })` smanjuje inicijalni bundle `/admin/vijesti/novo` sa `613.534 B` na `190.284 B` (`−69,0%`, `0 B` u javnom bundle-u). `169/169` unit testova PASS.
- **Mobile-safety provjera:** `git diff --stat 270cc85 -- backend/ mobile/ frontend/` = prazno.

### `F5-1` — Automatska zaštita zamrznutog backend API i Socket.IO ugovora — `VERIFIKOVANO`
- **Povezani nalazi:** `F-API-001`
- **Tačni fajlovi/moduli:** `scripts/contracts/extract-backend-routes.mjs`, `scripts/contracts/extract-backend-routes.test.mjs`, `docs/migration/contracts/backend-routes.snapshot.json`, `docs/migration/CI-API-CONTRACT-PROPOSAL.patch`, `docs/migration/{05-API-CONTRACT-INVENTORY.md,06-MOBILE-IMPACT-AND-FOLLOWUP.md}`, `package.json` (`check:api-contracts`, `update:api-contracts`).
- **Kriterij prihvatanja:** AST skripta bez DB-a provjerava svih `272` ruta (`249` `MOBILE-CRITICAL`), `31` DTO klase, `/api/v1/uploads/files/` i Socket.IO `/realtime` (`12` događaja / `8` `MOBILE-CRITICAL`) i pada na svaku razliku ili neusklađen `CONTRACT-SNAPSHOT-SHA256` unos u `06-MOBILE-IMPACT-AND-FOLLOWUP.md`.
- **Potrebni testovi:** `npm run check:api-contracts` PASS, `node --test scripts/contracts/extract-backend-routes.test.mjs` (`4/4` PASS), `git apply --check docs/migration/CI-API-CONTRACT-PROPOSAL.patch` PASS, live RED (`exit 1`) → GREEN (`exit 0`) dokaz na privremenoj kopiji `backend/src`.
- **Mobile-safety provjera:** `DA` — direktno zaključava 100% mobilnog ugovora; `git diff --stat 270cc85 -- backend/ mobile/ frontend/ .github/` = prazno.
- **Napor:** `M` | **Rollback:** `git revert <commit>`.

### `F5-2` — Playwright E2E paket, Docker E2E stack i `E2E-RUN-GUIDE.md` — `SPREMNO ZA IZVRŠAVANJE (statički verifikovano; rute ostaju VERIFIKOVANO (mock) do stvarnog E2E run-a)`
- **Povezani nalazi:** `F-TST-001`, `F-NXT-005`
- **Tačni fajlovi/moduli:** `frontend-next/playwright.config.ts`, `frontend-next/Dockerfile.e2e`, `frontend-next/e2e/{helpers/e2e-env.ts,public-flows.spec.ts,roles-rbac.spec.ts,membership-ticketing.spec.ts,match-center-realtime.spec.ts,writer-tiptap.spec.ts,redar-scanner.spec.ts,responsive-a11y.spec.ts}`, `docker-compose.e2e.yml`, `scripts/e2e/{up.sh,seed.sh,seed-e2e.mjs,run.sh,update-matrix-from-playwright.mjs,update-matrix-from-playwright.test.mjs}`, `docs/migration/E2E-RUN-GUIDE.md`.
- **Kriterij prihvatanja:** Pokriveni javni tokovi, svih 6 uloga (prijava, landing, zabranjene rute, cross-tab logout signal), članstvo i ulaznice sa Monri test potpisom (SHA-512), Match Center realtime (2 browser konteksta), Writer Tiptap round-trip, Redar ručni skener (valid/duplicate/invalid + 0 PII), responsive `375`/`768`/`1280px` horizontal overflow check i `@axe-core/playwright` WCAG 2.1 AA; DB verifikovana kao **PostgreSQL** (`backend/prisma/schema.prisma`); `0` ruta unaprijeđeno na `VERIFIKOVANO (staging/E2E)` bez stvarnog izvršavanja.
- **Potrebni testovi (statička verifikacija u sandboxu):** `eslint` PASS, `tsc --noEmit` PASS, `playwright test --list` (`39` testova u `8` fajlova) PASS, `bash -n scripts/e2e/*.sh` PASS, `node --test scripts/e2e/update-matrix-from-playwright.test.mjs` PASS; stvarni Chromium run izvršava korisnik prema `docs/migration/E2E-RUN-GUIDE.md`.
- **Mobile-safety provjera:** `DA` (`git diff --stat 270cc85 -- backend/ mobile/ frontend/` = prazno).
- **Napor:** `L` | **Rollback:** `git revert <commit>`.

---

## FAZA `F6` — Performanse, SEO, `next/image`, `next/font`, PWA i pristupačnost

**Aktivni redoslijed po posljednjem nalogu:** `F6-1` sigurnost E2E seeda prije novih testnih popravki; `F6-2` pregled Actions workflowa i ciljano pokretanje putem `spec`; `F6-3` grupisanje i otklanjanje korijenskih uzroka 29 padova. F6-1 i F6-2 provjereni su u stvarnim izolovanim runovima; F6-3 je u toku, session popravka je lokalno i ciljano testirana (detalji `STATUS.md` i `E2E-TRIAGE.md`). U ovoj iteraciji korišten je 1 od najviše 5 punih CI runova (46719791989: 25 passed / 13 failed / 1 flaky); ostali runovi su ciljani. Ako nakon limita ostane preko 10 padova, stati. Ranije opisani zadaci SEO/PWA i API snapshot ograničenja ostaju odgođeni, osim ako korisnik ponovo odredi prioritet. Jedan zadatak/hipoteza = jedan commit; prije `F7` stati.

- **Ulazni kriterij:** `F5` završena.
- **Izlazni kriterij:** Svi SEO/OG/sitemap/robots/JSON-LD zahtjevi ispunjeni; `next/image` i `next/font` aktivni; PWA SW siguran; Lighthouse Performance/SEO/Accessibility ≥ 90; 0 high/critical ranjivosti u `frontend-next/`.

### `F6-1` — Potpuni SEO paritet (`sitemap.ts`, `robots.ts`, `metadataBase`, OG, JSON-LD, redirecti)
- **Povezani nalazi:** `F-A-002`, `F-NXT-002`, `F-DAT-001`
- **Tačni fajlovi/moduli:** `frontend-next/src/app/{sitemap.ts,robots.ts,layout.tsx}`, `generateMetadata()` na dinamičkim rutama, `frontend-next/next.config.ts` (`redirects`)
- **Kriterij prihvatanja:** `/sitemap.xml` i `/robots.txt` validni; svaka javna ruta ima jedinstven `title`, `description`, `canonical`, OG sliku (paritet sa `og-server.mjs`) i JSON-LD (`SportsTeam`, `NewsArticle`, `SportsEvent`).
- **Potrebni testovi:** Integracijski test XML/robots/OG headera.
- **Mobile-safety provjera:** `NE`.
- **Napor:** `M` | **Rollback:** `git revert <commit>`.

### `F6-2` — `next/image`, `next/font`, PWA `sw.js`, WCAG AA a11y i zavisnosti
- **Povezani nalazi:** `F-NXT-003`, `F-NXT-004`, `F-NXT-005`, `F-SEC-010`
- **Tačni fajlovi/moduli:** `frontend-next/next.config.ts`, javne komponente sa slikama, `frontend-next/public/sw.js`, `frontend-next/src/app/(public)/offline/page.tsx`, `frontend-next/package.json`
- **Kriterij prihvatanja:** Slike na `next/image` uz `sizes` i `priority` za LCP; `sw.js` network-first bez keširanja RSC grešaka; `skip-to-content`, `:focus-visible`, `aria-live` na live rezultatu; a11y/tema usklađena sa `Q2`; `npm audit` čist za `frontend-next/`.
- **Potrebni testovi:** Playwright axe/a11y check + responsive 375/768/1280px check + bundle analiza.
- **Mobile-safety provjera:** `DA` — ne mijenjati pakete unutar `mobile/`.
- **Napor:** `M` | **Rollback:** `git revert <commit>`.

---

## FAZA `F7` — Produkcijski Docker, Coolify/Compose, CI i staging smoke
- **Ulazni kriterij:** `F6` završena.
- **Izlazni kriterij:** Multi-stage `frontend-next/Dockerfile` gradi i starta standalone server (<512MB RAM); CI zelen na aktivnoj grani; staging smoke 100% PASS.

### `F7-1` — `frontend-next/Dockerfile`, `docker-compose.yml` (uporedni servis) i build skripte
- **Povezani nalazi:** `F-INF-001`
- **Tačni fajlovi/moduli:** `frontend-next/Dockerfile`, `docker-compose.yml`, `.dockerignore`, `scripts/docker-prod-build.sh`, `scripts/sync-docker-locks.sh`, `.env.example`
- **Kriterij prihvatanja:** `docker build -f frontend-next/Dockerfile` uspijeva; kontejner radi kao non-root user na portu `3000`; `GET /api/health` vraća `200`; `frontend` (Vite) servis ostaje dostupan za instant rollback.
- **Potrebni testovi:** Docker build + `docker run` healthcheck & smoke curl na javnu rutu.
- **Mobile-safety provjera:** `DA` — provjeriti da reverse proxy pravila iz `07-CUTOVER-AND-ROLLBACK.md` čuvaju direktno rutiranje `/api/v1/*`, `/api/v1/uploads/files/*` i `/realtime` prema backendu.
- **Napor:** `M` | **Rollback:** `git revert <commit>`.

### `F7-2` — Ažuriranje CI pipeline-a i `scripts/standards/*`
- **Povezani nalazi:** `F-INF-002`, `F-INF-003`, `F-DOC-002`
- **Tačni fajlovi/moduli:** `.github/workflows/ci.yml`, `scripts/standards/file-size.mjs`, `scripts/standards/secrets-ban.mjs`, `scripts/audit/check-coverage.mjs`
- **Kriterij prihvatanja:** CI pokreće `frontend-next` (lint, typecheck, build, test, Playwright E2E), `backend` contract guard i postojeće `mobile` provjere; `npm run check:all` PASS.
- **Potrebni testovi:** Lokalni `npm run check:all` + CI run na PR-u.
- **Mobile-safety provjera:** `DA` — postojeći `mobile` CI jobovi ostaju aktivni i zeleni.
- **Napor:** `S` | **Rollback:** `git revert <commit>`.

---

## FAZA `F8` — Cutover (prelazak produkcije na Next.js)
- **Ulazni kriterij:** `F7` završena, svi Go/No-Go kriteriji iz [`07-CUTOVER-AND-ROLLBACK.md`](./07-CUTOVER-AND-ROLLBACK.md) ispunjeni, **izričito odobrenje vlasnika**.
- **Izlazni kriterij:** Produkcijski web promet preusmjeren na `frontend-next`, post-cutover smoke i mobilni smoke 100% PASS, 14-dnevni monitoring pokrenut.
- **Zadaci (`F8-1`):** Izvršiti korake iz `07-CUTOVER-AND-ROLLBACK.md` (staging verifikacija → proxy prebacivanje → post-cutover smoke za web + mobile → 14 dana stabilnosti).
- **Mobile-safety provjera:** `DA` — odmah nakon prebacivanja testirati produkcijsku mobilnu aplikaciju (login, vijesti, live meč, upload slike, push).
- **Napor:** `S` | **Rollback:** < 5 minuta prebacivanjem reverse proxy upstreama nazad na `frontend` (Vite) kontejner.

---

## FAZA `F9` — Uklanjanje Vite aplikacije (`frontend/`)
- **Ulazni kriterij:** Prošlo ≥ 14 stabilnih dana nakon `F8` bez P0/P1 incidenata + **izričito odobrenje vlasnika** (§1.2).
- **Izlazni kriterij:** `frontend/` i `frontend/server/og-server.mjs` uklonjeni iz repozitorija, compose-a i CI-a; `docs/migration/` arhiviran kao završen.
- **Zadaci (`F9-1`):** Uklanjanje `frontend/`, ažuriranje root `package.json`, `docker-compose.yml`, CI-a i `docs/`.
- **Mobile-safety provjera:** `DA` — provjeriti da nijedan upload/proxy rule ili CI provjera za `mobile/` nije uklonjen zajedno sa `frontend/`.
- **Napor:** `S` | **Rollback:** `git revert` ili tag `pre-vite-removal`.

## FAZA `F-ADMIN` — auditirane admin funkcije i inventar

- **Nalaz:** `F-PAR-006-A–K` (klasifikacija po putanji u `E2E-TRIAGE.md`). Svih 11 prijavljenih 404 su pogrešna mapiranja nepostojećih Vite ruta, ne dokazani nedostajući legacy URL-ovi; nema dokazanog aliasa bez redirecta. Ne implementirati izmišljene 301 redirecte.
- **Zadatak:** za postojeće Vite i Next club/CMS hubove uporediti formation, players, stadium, menu, RBAC, fixtures i radnje; za match provjeriti stvarni `/admin/matches/:id/report`; obezbijediti da verifikacija otvara stvarni podtab i koristi ispravan tip ID-a. Ostale samostalne zahtjeve razriješiti s vlasnikom prema izvornom inventaru bez lažne tvrdnje o postojanju Vite rute. Nijedan red se ne briše niti promovira bez dokaza; ovaj zadatak se sada ne implementira.
- **Kriterij:** dokumentovana odluka po zahtjevu, relevantni stvarni ekrani i njihova ponašanja dokazani te matrica ažurirana updaterom isključivo iz punog JSON-a; pravi otkriveni paritetni nedostaci moraju dobiti težinu i svoj nalaz.
