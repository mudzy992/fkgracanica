# Staging & Real-Browser Verification Checklist (Konsolidovano: `F0`–`F4` → ulaz u `F5` / `F8`)

**Datum:** 2026-11-29  
**Svrha:** Centralna, izvršna lista svih provjera koje se **NE MOGU** u potpunosti dokazati u sandboxu (bez živog PostgreSQL/NestJS backenda, bez realnog reverse proxyja, bez headless Chromiuma, bez fizičke mobilne kamere i bez pravog Monri sandboxa). Svaka stavka ovdje mora proći prije nego rute pređu iz `VERIFIKOVANO (mock)` u **`VERIFIKOVANO (staging/E2E)`** (`ADR-07`).

---

## 1. Infrastruktura, Proxy, CSP i HTTPS (`F0`–`F1`, `F4-5`)

- [ ] **Reverse proxy IP / `X-Forwarded-For` (`F-SEC-001`, `F1-2`):** Poslati zahtjev iza pravog Traefik/Coolify/Nginx proxyja na `/api/auth/login` i `/api/backend/*` sa lažiranim `X-Forwarded-For: 1.2.3.4`; potvrditi u NestJS logovima da `req.ip` dobija stvarnu klijentsku IP adresu, a ne IP proxyja/Next kontejnera ni lažirani `1.2.3.4`, te da `ThrottlerGuard` (`100 req/60s`) izoluje različite korisnike.
- [ ] **Real-browser CSP provjera (`F-SEC-012`, `RISK-01`, `Q2`):** Otvoriti staging u Chrome i Firefox DevTools Console/Network i potvrditi **0 CSP grešaka** za:
  - Light/Dark pre-hydration inline skriptu (`#fk-theme-init`) + reload u Light temi bez flash-a tamne teme (`Q2`),
  - Next 16 App Router hidrataciju,
  - YouTube (`youtube-nocookie.com`) i Vimeo (`player.vimeo.com`) embed u vijestima i CMS sekcijama,
  - Monri checkout formu / redirect / iframe (`https://*.monri.com`),
  - upload slike preko `/api/backend/uploads/files/*` (`Cache-Control` `immutable` samo za UUIDv4 u `originals/`, `max-age=86400` za `thumbs/`/`medium/`).
- [ ] **Socket.IO `/realtime` reverse proxy (`Q5`, `F2-1`, `F4-4`):**
  - WebSocket upgrade: `wss://<staging-domena>/socket.io/?EIO=4&transport=websocket` vraća HTTP **`101 Switching Protocols`** direktno sa `backend:3000` (nikad kroz Next BFF!).
  - Long-polling fallback: `GET https://<staging-domena>/socket.io/?EIO=4&transport=polling` vraća HTTP **`200 OK`** sa Engine.IO handshakeom.
- [ ] **HTTPS + `Permissions-Policy` za Redar kameru (`F4-5`):** Potvrditi validan TLS certifikat na staging/prod domeni i da reverse proxy **ne prepisuje** Next-ov `Permissions-Policy: camera=(self)` header sa `camera=()`.

---

## 2. Javni tokovi, Monri naplata i SEO/A11y (`F2`–`F3`)

- [ ] **Monri sandbox end-to-end (`F2-2`, `F2-3`):**
  - Članstvo (`/clanstvo`): guest registracija (`/api/auth/join-membership`), Monri plaćanje, povratak na `/clanstvo?paid=1&...`, potvrda preko `/payments/membership/confirm-session`, prikaz aktivne QR članske kartice, provjera idempotencije pri reloadu (`F5` refresh ne duplira članstvo).
  - Ulaznice (`/ulaznice`): rezervacija + Monri online uplata + blagajna (`box_office`) + sezonska karta; potvrda preko `/payments/tickets/confirm-session`, prikaz QR tek nakon plaćanja, cancel/failure/401-expired tokovi.
- [ ] **Stvarni 404 & SEO crawler provjera (`F3-1`, `F3-3`):** `curl -I` na nepostojeći `/vijesti/nepostoji`, `/utakmice/nepostoji`, `/p/nepostoji` vraća HTTP `404` + `noindex`; `/sitemap.xml` i `/robots.txt` validni na staging domeni; `/hall-of-fame` vraća `301` → `/o-klubu`.
- [ ] **Vizualna, Responsive (375 / 768 / 1280px) i WCAG 2.1 AA provjera u pravom Chromiumu (`F3-4`, `F5-2`):**
  - 0 horizontalnog overflowa (`scrollWidth <= clientWidth`) u Light i Dark temi na svih 27 javnih ruta i 6 role dashboarda.
  - Kontrast teksta, fokus prstenovi (`:focus-visible`), `skip-to-content` i tastaturna navigacija (Tab / Escape).

---

## 3. Svih 6 RBAC uloga i sigurnosna verifikacija na pravom backendu (`F4-0`–`F4-6`)

Prijaviti se na stagingu sa svih **6 stvarnih seed/test naloga** i potvrditi:

- [ ] **Administrator (`F4-1`):** `/admin` Command Center KPI + Audit feed učitavaju realne podatke; `/admin/korisnici` prikazuje 6-domensku matricu svih 41 dozvola; `⌘K` Command Palette + `NotificationBell` (30s polling `Q3`) rade bez greške; `/admin/komunikacije` prikazuje tab *Email log*.
- [ ] **Moderator (`F4-2`, `F-RBAC-003`):** `/admin` učitava Moderator Operations Hub; `/admin/komunikacije` otvara i šalje newsletter kampanju + CSV eksport uz **0 HTTP 403** u Network tabu i **0 poziva na `/settings/private` i `/email-log`**; direktni URL `/admin/korisnici`, `/admin/postavke`, `/admin/audit`, `/admin/finance` blokirani.
- [ ] **Writer (`F4-3`):** `/admin` učitava Redakcijski studio bez dugmadi *Objavi*/*Odobri*/*Obriši*; kreiranje i uređivanje vijesti u **Tiptap WYSIWYG** editoru (naslovi, liste, citat, slika iz Media Pickera, YouTube embed) → **sačuvati i otvoriti istu vijest u produkcijskoj mobilnoj aplikaciji** (potvrditi čist prikaz bez HTML tagova!).
- [ ] **Komentator (`F4-4`):** `/admin` učitava Matchday Live Desk; na aktivnoj utakmici (`/admin/live/[id]`) provjeriti touch targete ≥48px na telefonu, live konekciju (`Povezano`), gašenje/paljenje mreže (`Van mreže` → `Ponovno povezivanje…` → auto-sync), i brzi dvoklik na *Dodaj događaj* (potvrditi da ne kreira dupli gol). Potvrditi da javni `/utakmice/[id]` i **mobilna aplikacija** primaju događaj u realnom vremenu!
- [ ] **Redar (`F4-5`):** Prijava vodi direktno na `/admin/scan` **bez admin sidebara**; testirati fizičkom kamerom telefona preko HTTPS-a:
  1. validna plaćena ulaznica → zeleni baner `DOZVOLJEN ULAZ`, brojač `+1`,
  2. ponovno skeniranje iste ulaznice → crveni/žuti baner `VEĆ ISKORIŠTENA ULAZNICA`,
  3. nevažeći QR kod → crveni baner `ODBIJEN ULAZ`,
  4. ručni fallback unos radi kad je kamera isključena/odbijena.
- [ ] **Član (`F4-6`, `Q4`):** Prijava sa `/prijava` (čak i sa `?next=/admin`) vodi direktno na **`/moj-racun`**; direktni odlazak na `/admin` ili `/admin/postavke` preusmjerava na `/moj-racun`; prikazane vlastita digitalna članska kartica + QR plaćenih ulaznica + `PATCH /auth/preferences`; pokušaj čitanja tuđeg `orderId` preko `/api/backend/ticketing/orders/<tuđi-id>` vraća **`403`** ili **`404`**.
- [ ] **Mid-session downgrade & multi-tab logout (`F4-0`, `ADR-08`):** Oduzeti korisniku ulogu dok je ulogovan u drugom tabu → na sljedećoj akciji (`403`) ili fokusu taba odmah gubi pristup; klik na *Odjava* u Tabu 1 odjavljuje i Tab 2.

---

## 4. Mobile-Safety Smoke (OBAVEZNO prije i nakon cutovera)

- [ ] Postojeća produkcijska mobilna aplikacija (bez novog builda) radi 100%: login/refresh, čitanje vijesti napisanih u Next Tiptap editoru, slike iz `/api/v1/uploads/files/*`, live utakmica (`/realtime`), članska kartica i ulaznice.
