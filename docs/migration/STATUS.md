# STATUS — Vite → Next.js migracija (FK Gračanica Arena)

**Zadnje ažuriranje:** 2026-11-29 UTC  
**Aktivna grana:** `arena/f193063e-fkgracanica` (lokalni commitovi, bez push-a; `ADR-01`)  
**Jedini izvor istine za pravila:** [`AGENT.md`](../../AGENT.md)

---

## 1. Trenutno stanje

- **Trenutna faza:** `F3` (Javne rute — prioritet 2) — **`ZAVRŠENO & VERIFIKOVANO`** (`F3-0` → `F3-4`); **ZAUSTAVLJENO prije `F4`**, čeka se odobrenje (`GO F4`).
- **Završeni koraci u fazi `F3`:**
  - `fd4d6fc` — **`F3-0`**: Sigurnosni hardening membership join BFF toka (`/api/auth/join-membership`, blokiranje `/api/backend/membership/public/join`, `no-store`, neutraliziran `409` na UI nivou + `MOB-08`), F2 contract audit svih 7 endpointa/događaja protiv `backend/src`, i inicijalni git export.
  - `1f33f40` — **`F3-1`**: Pravi HTTP `404` (`notFound()`) + `noindex` na svih 7 dinamičkih javnih ruta (`/utakmice/[id]`, `/klub/[slug]`, `/igrac/[id]`, `/vijesti/[slug]`, `/p/[slug]`, `/live/[id]`, `/galerija/[slug]`), unaprijeđen `app/not-found.tsx` (`test:f3-not-found` 7/7 PASS).
  - `3645be1` — **`F3-2`**: Svih 17 Vite CMS widgeta kompletirano i sanitizirano (`SafeCmsHtml`, `SafeLink`/`safeCmsHref`, `mediaUrl()`, inline newsletter forma) + 23 otporne `error`/`loading` granice (sa `loading.tsx` ograničenim na 10 leaf ne-`notFound()` segmenata bez streaming soft-404; `test:f3-cms` PASS na `/` i `/p/svi-widgeti`).
  - `7d76f85` — **`F3-3`**: Svih 34 legacy redirecta prebačeno na permanentni HTTP `301`, dodani `app/sitemap.ts` (`/sitemap.xml`), `app/robots.ts` (`/robots.txt` poštuje `seo.robotsIndex`), XSS-sigurni JSON-LD (`SportsOrganization` na `/` i `Article` na `/vijesti/[slug]`), `metadataBase`, `canonical`, OG `bs_BA` i Twitter `summary_large_image` (`test:f3-seo` + 4 unit testa PASS; tabela u `03-ROUTE-PARITY-MATRIX.md` §5).
  - `6b172e6` — **`F3-4`**: WCAG 2.1 AA kontrast (dark + light tema, `--color-border`, light `--color-success`/`--color-danger`, uklonjen nevidljivi `text-white` na light-mode headerima/karticama), `@media (prefers-reduced-motion: reduce)`, `:focus-visible`, semantički `<main>`/`<h1>`/`htmlFor`, `Escape` zatvaranje mobilnog menija, `overflow-x-auto` tabela na `/liga`, `next/image` (`priority`/`sizes`) na 11 javnih ruta i komponenti (`test/f3-a11y-and-perf.test.mjs` 5/5 PASS).
- **Verifikacijski gate na kraju `F3`:** `eslint` (0), `tsc --noEmit` (0), **`141/141` unit testova PASS**, `next build --turbo` PASS (58 statičkih stranica + `/robots.txt` + `/sitemap.xml`), te svih 11 integracijskih/HTTP suita (`test:f0-bff`, `test:f1`, `test:f2-match`, `test:f2-membership`, `test:f2-ticketing`, `test:f3-not-found`, `test:f3-cms`, `test:f3-seo`, `test:auth-proxy`, `pwa-http.mjs`, `cms-renderer-http.mjs`) — **SVE PASS**.
- **Prenosivi git export (`migration-exports/`):** `fkgracanica-f3-complete.bundle` (`git bundle create`, verifikovan putem `git bundle verify`) + `f3-patches/` (`git format-patch 270cc85..HEAD`).
- **Sljedeći zadatak (čeka `GO F4`):** Faza `F4` — Refaktor svih 6 dashboarda po ulogama (`F4-0` Fail-closed RBAC shell → `F4-1` Administrator → `F4-2` Moderator → `F4-3` Writer → `F4-4` Komentator → `F4-5` Redar → `F4-6` Član `/moj-racun`).

## 2. Izračunata dovršenost migracije (iz `03-ROUTE-PARITY-MATRIX.md`)

Formula (§4.3): **Strogi %** = `VERIFIKOVANO / 70`; **Ponderisani napredak koda** = `(1.0×V + 0.75×I + 0.40×T + 0.0×N) / 70`.

| Segment | Ukupno | `VERIFIKOVANO` | `IMPLEMENTIRANO (neverifikovano)` | `U TOKU` | `NIJE POČETO` | Strogi % | Ponderisani % |
|---|---:|---:|---:|---:|---:|---:|---:|
| Javne rute | 27 | 11 | 15 | 1 | 0 | **40,7%** | **83,9%** (`22,65/27`) |
| Admin / role rute | 43 | 0 | 27 | 16 | 0 | **0,0%** | **62,0%** (`26,65/43`) |
| **UKUPNO (70 Vite ruta)** | **70** | **11** | **42** | **17** | **0** | **15,7%** | **70,4%** (`49,30/70`) |
| Role dashboardi (6 uloga) | 6 | 0 | 0 | 2 | 4 | **0,0%** | **13,3%** (`0,80/6`) |

## 3. Aktivni blokeri i nalazi (`01-FINDINGS.md`)

- **Zatvoreno u `F0` (11 nalaza, 8 BLOKERA):** `F-SEC-001`, `F-SEC-002`, `F-SEC-003`, `F-SEC-004`, `F-SEC-005`, `F-SEC-006`, `F-SEC-007`, `F-SEC-008`, `F-SEC-009`, `F-SEC-011`, `F-B-001`.
- **Zatvoreno u `F1` (5 nalaza):** `F-B-002`, `F-B-003`, `F-B-004`, `F-B-005`, `F-NXT-001`.
- **Zatvoreno u `F2` (2 nalaza, 1 BLOKER):** `F-DAT-002` (`F2-0`) i BLOKER **`F-PAR-001`** (`F2-1`/`F2-2`/`F2-3`).
- **Zatvoreno u `F3` (5 potpuno zatvorenih + 2 javne cjeline završene):** `F-A-002`, `F-PAR-002`, `F-PAR-006`, `F-NXT-002`, `F-DAT-001`; uz javni dio `F-NXT-003` (`next/image` na 11 javnih ruta; `next/font` ostaje u `F6`) i `F-NXT-005` (WCAG AA dark+light, `reduced-motion`, landmarks, responsive statički; live Chromium 375/768/1280 + axe ostaje u `F5`/`F6`).
- **Prihvaćeni / dokumentovani rizici:** `F-SEC-012` (`PRIHVAĆEN RIZIK` / `RISK-01`), `F-NXT-006` (ISR BS server HTML / EN DB polja na 8 ISR ruta bez SEO regresije vs Vite; prijedlog `/[lang]` u backlogu), `F-TST-002` (browser E2E paket u `F5`).
- **Preostali otvoreni BLOKERI (1 od 10):** `F-INF-001` (`frontend-next/Dockerfile` → faza `F7`).
- **Okruženje blokeri (dokumentovani):** Playwright Chromium nije instaliran u sandboxu (mreža dozvoljava samo github/npm/pypi); `backend` nema Postgres/Redis ni download Prisma engine binarnog fajla (61/84 Jest suita prolazi).

## 4. Mobilna sigurnost (`06-MOBILE-IMPACT-AND-FOLLOWUP.md`)

- `mobile/`, `backend/` i `frontend/` ugovor: **0 izmjena** (`VERIFIKOVANO` putem `git diff --name-only 270cc85..HEAD -- backend/ mobile/ frontend/`).
- **33 `MOBILE-CRITICAL`** API domena + **7** Socket.IO događaja na `/realtime` zaključano i nepromijenjeno; **8 stavki** (`MOB-01`–`MOB-08`, uključujući `MOB-08` iz `F3-0`) odloženo za kasniju mobile + API v2 fazu.

## 5. Otvorena pitanja za korisnika (`08-DECISIONS-AND-OPEN-QUESTIONS.md`)

**Nema otvorenih pitanja** — `Q1`–`Q5` su **`ZATVORENO`** (2026-11-29).
