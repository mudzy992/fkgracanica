# 04 — Matrica uloga i dozvola + refaktor dashboarda po ulogama

**Datum:** 2026-11-29  
**Status:** `VERIFIKOVANO (mock) — dokaz: backend/src/common/constants/permissions.ts, backend/src/rbac/rbac-seed.constants.ts, backend/src/common/guards/permissions.guard.ts, frontend-next/test/f4-rbac-matrix.test.mjs, frontend-next/test/f4-rbac-shell.integration.mjs`  
**Sažetak:** Tačna matrica **6 RBAC uloga × 41 stvarna backend dozvola** (ispravljena u odnosu na rani nacrt koji je navodio 42 i aproksimirana imena dozvola). Svaka stavka u Next navigaciji, `⌘K` paleti, route guard-u i akcijama provjerena je automatskim testom `test:f4-rbac-matrix` direktno protiv stvarnog `backend/src/rbac/rbac-seed.constants.ts` i `backend/src/common/constants/permissions.ts` — bez izmišljenih dozvola i bez ikakvih izmjena u `backend/`.

---

## 1. Pregled 6 RBAC uloga (ground truth: `backend/src/rbac/rbac-seed.constants.ts`)

| Uloga | Broj dozvola | Tačne backend dozvole | Stanje nakon `F4-0` | Ciljna početna ruta |
|---|---:|---|---|---|
| **Administrator** | 41 / 41 | Svih 41 ključ iz `PERMISSIONS` (`dashboard.read`, `settings.*`, `users.*`, `rbac.*`, `audit.read`, `finance.read`, `analytics.read`, `app-releases.manage`, `shop.manage`, `admissions.scan`, sadržaj, takmičenja, monetizacija) | `F4-0` fail-closed shell + `⌘K` + `NotificationBell`; `F4-1` Command Center slijedi | `/admin` |
| **Moderator** | 27 / 41 | `dashboard.read`, `news.{manage,approve}`, `gallery.{manage,approve}`, `sponsors.manage`, `trophies.manage`, `club-timeline.manage`, `contact.read`, `newsletter.{read,manage}`, `cms.manage`, `media.{read,upload,manage}`, `matches.manage`, `statistics.manage`, `live.{approve,manage}`, `hall-of-fame.manage`, `museum.manage`, `analytics.read`, `players.manage`, `clubs.manage`, `competitions.manage`, `ticketing.manage`, `membership.manage` *(NEMA `settings.*`, `users.*`, `rbac.*`, `audit.read`, `finance.read`, `app-releases.manage`, `shop.manage`, `admissions.scan`)* | `F4-0` fail-closed shell; `F4-2` Moderator Hub + fix `/admin/komunikacije` `settings.read` 403 slijedi | `/admin` |
| **Writer** | 5 / 41 | `news.manage`, `news.submit`, `gallery.manage`, `media.read`, `media.upload` *(NEMA `news.approve`, `gallery.approve`, `media.manage`)* | `F4-0` fail-closed shell; `F4-3` Writer Studio + Tiptap slijedi | `/admin/vijesti` |
| **Komentator** | 2 / 41 | `live.manage`, `matches.manage` *(NEMA `competitions.manage`, `live.approve`)* | `F4-0` fail-closed shell; `F4-4` Matchday Live Desk slijedi | `/admin/live` |
| **Redar** | 1 / 41 | `admissions.scan` *(NEMA `ticketing.manage`)* | `F4-0` fail-closed shell + Gate Mode bez bočnog menija; `F4-5` QR kamera skener slijedi | `/admin/scan` |
| **Član** | 0 / 41 | `[]` (samo autentifikovane korisničke rute `/auth/me`, `/membership/my`, `/tickets/my`, `/notifications`) | `F4-0` blokiran iz SVAKOG `/admin/*` (uključujući `/admin`, `/admin/profil`, `/admin/notifications`); `F4-6` `/moj-racun` slijedi (`Q4`) | `/moj-racun` |

---

## 2. Matrica uloga × dozvola × ruta/akcija (verifikovana `F4-0`)

| Uloga | Backend dozvole | Next rute | Backend guard | Next guard (`F4-0`) | UI akcije & status nekonzistentnosti |
|---|---|---|---|---|---|
| Administrator | `settings.{read,update}`, `users.{read,create,update,delete}`, `rbac.{read,update}`, `audit.read`, `finance.read`, `app-releases.manage`, `analytics.read` | `/admin`, `/admin/postavke`, `/admin/korisnici`, `/admin/audit`, `/admin/finance`, `/admin/app-releases`, `/admin/analitika` | `@RequirePermissions(...)` | `proxy.ts` cookie + fail-closed `evaluateAdminAccess` (`lib/rbac.ts`) | **ZATVORENO (`F4-0`):** fail-closed na `/auth/me` error i unmapped rute; `F4-1` dodaje grupisanu RBAC matricu (41 dozvola) i KPI Command Center. |
| Moderator | `contact.read`, `newsletter.{read,manage}` *(BEZ `settings.read`)* | `/admin/komunikacije` | `@RequirePermissions('newsletter.manage')` (kampanje) vs `@RequirePermissions('settings.read')` (`/settings/private`, `/email-log`) | `evaluateAdminAccess` + `canSendNewsletterCampaign` + `visibleCommunicationsTabs` | **ZATVORENO (`F4-2`, `F-RBAC-003`):** Moderator pravi **0** poziva na `/settings/private` i `/email-log`, šalje kampanje bez 403, a `EmailLogPanel` se montira isključivo uz `settings.read` (`test:f4-2` PASS). |
| Moderator | `news.{manage,approve}`, `gallery.{manage,approve}`, `cms.manage`, `media.{read,upload,manage}`, `clubs.manage`, `players.manage`, `competitions.manage`, `matches.manage`, `live.{manage,approve}`, `membership.manage`, `ticketing.manage`, `sponsors/trophies/timeline/hof/museum` | Sve redakcijske, takmičarske, klupske i prodajne `/admin/*` rute | `@RequirePermissions('<key>')` | `evaluateAdminAccess` + `filterNavGroupsForPermissions` | **ZATVORENO (`F4-0`):** sekcija *Sistem* potpuno skrivena iz navigacije i `⌘K`; `NotificationBell` (30s BFF polling `Q3`) uključen; `F4-2` dodaje Moderator Dashboard. |
| Writer | `news.manage`, `news.submit`, `gallery.manage`, `media.read`, `media.upload` | `/admin/vijesti`, `/admin/vijesti/novo`, `/admin/vijesti/[id]/uredi`, `/admin/galerija`, `/admin/mediji`, `/admin/notifications`, `/admin/profil` | `news.approve` za objavu; `gallery.approve` za objavu albuma; `media.manage` za brisanje/rename medija | `evaluateAdminAccess` + `ADMIN_ACTION_PERMISSIONS` | **ZATVORENO NA SHELLU (`F4-0`):** `news.publish`, `gallery.publish`, `media.delete` = `false` za Writer; `F4-3` dodaje Writer studio + mobile-safe Tiptap WYSIWYG. |
| Komentator | `live.manage`, `matches.manage` | `/admin/live`, `/admin/live/[id]`, `/admin/matches/[id]/report`, `/admin/takmicenja` (read-only za takmičenja), `/admin/notifications`, `/admin/profil` | `live.manage` (konzola/događaji/komentari), `competitions.manage` (za kreiranje sezona/takmičenja), `live.approve` (za odobrenja) | `evaluateAdminAccess` + `ADMIN_ACTION_PERMISSIONS` | **ZATVORENO NA SHELLU (`F4-0`):** `competitions.write` i `live.approve` = `false` za Komentatora; `F4-4` donosi fokusirani Matchday Live Desk + reconnect/idempotency. |
| Redar | `admissions.scan` | `/admin/scan`, `/admin/notifications`, `/admin/profil` | `@RequireAnyPermission('admissions.scan', 'ticketing.manage')` | `evaluateAdminAccess` + Gate Mode u `AdminLayout` (bez admin sidebara na `/admin/scan`) | **ZATVORENO NA SHELLU (`F4-0`):** fokusirani header na `/admin/scan`; `F4-5` dodaje kamera QR skener + ručni fallback + dupli sken. |
| Član | `[]` (0 admin dozvola) | Blokiran iz `/admin/*` → ciljno `/moj-racun` (`Q4`) | `JwtAuthGuard` samo na ličnim `/membership/my`, `/tickets/my`, `/auth/me` | `evaluateAdminAccess` → `member-denied` na SVIM `/admin/*` rutama | **ZATVORENO NA SHELLU (`F4-0`):** 0 stavki u admin navigaciji i `⌘K`, blokiran `/admin`, `/admin/profil`, `/admin/notifications`; `F4-6` kreira `/moj-racun` i auto-redirect. |
| Feature-flagged (`Q1`) | `shop.manage` | `/admin/shop`, `/admin/loyalty` (mrtav unos, `P-F8-01`) | `FEATURE_PREMIUM_MODULES=false` default | `proxy.ts` + `evaluateAdminAccess` (`feature-disabled`) | **ZATVORENO (`F1-2` + `F4-0`):** sakriveno iz menija, `⌘K` i blokirano rutom kad je flag isključen. |

---

## 3. Mid-session promjena dozvola, odjava i istek sesije (`F4-0`, `ADR-08`)

| Scenarij | Ponašanje backenda (postojeće, netaknuto) | Ponašanje Next.js (`F4-0`) | Dokaz / test |
|---|---|---|---|
| **Mid-session oduzimanje uloge/dozvole** (npr. Administrator → Writer ili 0 dozvola) | `JwtStrategy.validate` čita aktivne dozvole iz baze (`isActive: true`, `deletedAt: null`) na **svakom** zahtjevu → odmah vraća **`403`** na neovlaštene rute i osvježene dozvole na `GET /auth/me`. | 1) Svaki `403` u `apiFetch` ili React Query (`QueryCache`/`MutationCache`) emituje `fk:auth-status` → `AuthProvider` odmah poziva `refreshUser()` (`/api/backend/auth/me`).<br>2) Fokus/povratak na tab revalidira `/auth/me` (throttle 15s).<br>3) `evaluateAdminAccess` trenutačno prebacuje rutu u `forbidden`/`member-denied`. | `test:f4-rbac-matrix` + `test:f4-rbac` (test #3: mid-session downgrade `tok-admin` → `403` na `/settings/private` + osvježen `/auth/me`) |
| **Istek sesije (`401`)** | BFF pokuša single-flight refresh sa `fk_refresh_token`; ako je i refresh istekao → vraća `401`. | `401` u `apiFetch` / React Query odmah čisti `user` stanje u `AuthProvider` → `AdminLayout` fail-closed preusmjerava na `/prijava?next=<trenutna_ruta>`. | `test:f4-rbac` (test #6) + `test:f0-bff` + `test:f4-rbac-matrix` |
| **Pad servisa autentifikacije (`5xx` / mreža)** | `/auth/me` vraća `503` ili mreža puca. | `AuthProvider` postavlja `authError` i briše `user` → `AdminLayout` prikazuje **fail-closed** blokirani ekran sa dugmetom *Pokušaj ponovo* (nikada ne prikazuje admin sadržaj). | `test:f4-rbac` (test #4) + `test:f4-rbac-matrix` |
| **Odjava (`logout`) + multi-tab sync** | `POST /api/auth/logout` poništava `fk_access_token` i `fk_refresh_token` (`Max-Age=0`) i javlja backendu `/auth/logout`. | `logout()` zapisuje `fk_auth_logout_at` u `localStorage` → svi ostali otvoreni tabovi preko `storage` eventa odmah čiste sesiju i odlaze na `/prijava`. | `test:f4-rbac` (test #5) + `lib/auth.tsx` |

---

## 4. Plan segmenata `F4-1`–`F4-6` (strogo refaktor postojećih mogućnosti, bez novih funkcija)

- **Segment 1 (`F4-1` — Administrator):** Command Center KPI kartice, Audit feed, grupisana matrica svih **41** dozvola po domenama u `/admin/korisnici`, verifikacija `/admin/postavke`.
- **Segment 2 (`F4-2` — Moderator):** Operations & Editorial Hub, ispravka `/admin/komunikacije` (`F-RBAC-003` — uklanjanje ovisnosti o `settings.read` za slanje newslettera), `EmailLogPanel` (vidljiv samo uz `settings.read`), CSV eksporti.
- **Segment 3 (`F4-3` — Writer):** Redakcijski studio + **mobile-safe Tiptap WYSIWYG** (prethodna revizija `backend/`, `frontend/`, `mobile/` formata u `05-API-CONTRACT-INVENTORY.md`, strogi podskup HTML tagova, round-trip test, `toSafeVideoEmbedUrl`).
- **Segment 4 (`F4-4` — Komentator):** Fokusirani Matchday Live Desk + otporna live konzola (reconnect indikator, klijentska idempotencija protiv duplih unosa bez promjene backenda/Socket.IO događaja, touch targeti ≥48px).
- **Segment 5 (`F4-5` — Redar):** Full-screen mobilni QR skener (`html5-qrcode` + ručni unos fallback), rukovanje duplim skenom, minimalni prikaz bez tuđih PII podataka, dokumentacija HTTPS kamere u `07-CUTOVER-AND-ROLLBACK.md`.
- **Segment 6 (`F4-6` — Član `/moj-racun`):** Odvojeni portal `/moj-racun` (`Q4`), automatski redirect iz `/admin` i `/prijava` za ulogu `Član`, dokaz IDOR zaštite (`403`/`404` za tuđe ID-ove).
