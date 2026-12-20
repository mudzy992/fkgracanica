# Staging & Real-Browser Verification Checklist (Konsolidovano: `F0`–`F4` → ulaz u `F5` / `F8`)

**Datum:** 2026-11-29  
**Svrha:** Centralna, izvršna lista svih provjera koje se **NE MOGU** u potpunosti dokazati u sandboxu (bez živog PostgreSQL/NestJS backenda, bez realnog reverse proxyja, bez headless Chromiuma, bez fizičke mobilne kamere i bez pravog Monri sandboxa). Svaka stavka ovdje mora proći prije nego rute pređu iz `VERIFIKOVANO (mock)` u **`VERIFIKOVANO (staging/E2E)`** (`ADR-07`).

---

Next-only Compose je `docker-compose.yml` (servis `frontend` i postojeći backend); stari overlay je uklonjen. Rollback se priprema iz `vite-prod-2026-12`, ne iz ove grane. Nije izvršeno.

## 1. Infrastruktura, Proxy, CSP i HTTPS (`F0`–`F1`, `F4-5`)

- [ ] **PRVO — javni `/backend` health i Socket.IO polling:** na odobrenoj staging domeni provjeriti da oba zahtjeva dođu do backenda, ne do Next HTML 404. Health mora vratiti **200, `application/json` i validan JSON**; polling mora vratiti **200 i Engine.IO open paket `0{...}`**, čiji dio nakon `0` je JSON (polling nije samostalan JSON dokument). Ne ispisivati `sid` niti ostale sesijske podatke. Primjer (`DOMENA` postavlja operator):

  ```bash
  DOMENA='staging.example.test'
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  health=$(curl -sS -o "$tmp/health" -w '%{http_code} %{content_type}' "https://$DOMENA/backend/api/v1/health")
  socket=$(curl -sS -o "$tmp/socket" -w '%{http_code} %{content_type}' "https://$DOMENA/backend/socket.io/?EIO=4&transport=polling")
  echo "health: $health; socket: $socket"
  [[ "$health" == '200 application/json'* && "$socket" == '200 '* ]] || exit 1
  node -e 'const fs=require("fs"); JSON.parse(fs.readFileSync(process.argv[1],"utf8")); const b=fs.readFileSync(process.argv[2],"utf8"); if (!b.startsWith("0")) throw Error("Not an Engine.IO open packet"); const o=JSON.parse(b.slice(1)); if (!o.sid || !Array.isArray(o.upgrades)) throw Error("Invalid Engine.IO open packet"); console.log("health JSON and Engine.IO open packet OK");' "$tmp/health" "$tmp/socket"
  ```
  Zabilježiti status i rezultat, bez tijela polling odgovora; potvrditi zasebno websocket upgrade i mobilni uređaj.

- [ ] **Coolify domena i port (NEPROVJERENO):** potvrditi UI rutu `fkgracanica.ba101.top` → `frontend:3000` te Compose labele `/backend` → `backend:3000` sa strip prefixom, prioritetom i HTTPS (bez duple backend UI rute). Nema host portova; provjeriti izolaciju zadane mreže i pristup samo kroz Coolify proxy. Bez dokaza NO-GO.
- [ ] **Novi upload slike nakon deploya:** upload i dohvat originala i derivata provjeriti bez brisanja podataka.
- [ ] **Postojeći uploadi nakon deploya:** bez brisanja ili izmjena volumena otvoriti više ranije postojećih original/thumb/medium slika preko javnih URL-ova; provjeriti HTTP status, sadržaj i isti mount `/mnt/shared-app-files/fkgracanica:/app/uploads` na backendu i workeru. Zabilježiti URL-ove bez osjetljivih podataka i rezultat.
- [ ] **Rollback proba s mjerenjem:** u izolovanom stagingu pripremiti očuvanu produkcijsku Vite sliku/tag `vite-prod-2026-12`; izmjeriti vrijeme od odluke do povratka sa validiranim edge upstreamom i web/API/upload/socket/mobile smoke testom. Zabilježiti vremena početka/kraja, digest, operatora i rezultate; cilj <5 min, bez brisanja volumena. Ne izvršavati na produkciji u ovoj fazi.
- [ ] **Postojeći mobile build iza Coolify proxyja:** na stvarnom uređaju bez reinstalacije/builda potvrditi login/refresh, vijesti, postojeće slike, realtime, članstvo i ulaznice preko `/backend/api/v1` i `/backend/socket.io`; produkcijski build ima fiksnu domenu pa staging zahtijeva odobreno izolovano usmjeravanje bez uticaja na produkciju; potom posebna produkcijska potvrda nakon odobrenog cutovera.


- [ ] **Reverse proxy IP / `X-Forwarded-For` (`F-SEC-001`, `F1-2`):** Poslati zahtjev iza pravog Traefik/Coolify/Nginx proxyja na `/api/auth/login` i `/api/backend/*` sa lažiranim `X-Forwarded-For: 1.2.3.4`; potvrditi u NestJS logovima da `req.ip` dobija stvarnu klijentsku IP adresu, a ne IP proxyja/Next kontejnera ni lažirani `1.2.3.4`, te da `ThrottlerGuard` (`100 req/60s`) izoluje različite korisnike.
- [ ] **Real-browser CSP provjera (`F-SEC-012`, `RISK-01`, `Q2`):** Otvoriti staging u Chrome i Firefox DevTools Console/Network i potvrditi **0 CSP grešaka** za:
  - Light/Dark pre-hydration inline skriptu (`#fk-theme-init`) + reload u Light temi bez flash-a tamne teme (`Q2`),
  - Next 16 App Router hidrataciju,
  - YouTube (`youtube-nocookie.com`) i Vimeo (`player.vimeo.com`) embed u vijestima i CMS sekcijama,
  - Monri checkout formu / redirect / iframe (`https://*.monri.com`),
  - upload slike preko `/api/backend/uploads/files/*` (`Cache-Control` `immutable` samo za UUIDv4 u `originals/`, `max-age=86400` za `thumbs/`/`medium/`).
- [ ] **Socket.IO `/realtime` reverse proxy (`Q5`, `F2-1`, `F4-4`):**
  - WebSocket upgrade: `wss://<staging-domena>/backend/socket.io/?EIO=4&transport=websocket` vraća HTTP **`101 Switching Protocols`** direktno sa `backend:3000` (nikad kroz Next BFF!).
  - Long-polling fallback: `GET https://<staging-domena>/backend/socket.io/?EIO=4&transport=polling` vraća HTTP **`200 OK`** sa Engine.IO handshakeom.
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

---

## F7-4 redoslijed izvođenja i očekivani ishodi (obavezno prije GO)

Ovo je **plan**, ne tvrdnja da je staging testiran. Evidentirati datum, commit/image digest, edge konfiguraciju, uređaj/browser, rezultat i vlasnika za svaku stavku. Ranije spominjanje Traefika nije tvrdnja da postoji; potvrditi stvarni Coolify edge. Zaustaviti se na NO-GO bez zaobilaženja.

1. [ ] **Mreža i TLS:** Next nema host port; promet kroz Coolify proxy, potvrditi izolaciju zadane mreže, DNS/TLS, UI rute i strip prefix (`RISK-02`, `F-SEC-001`). NEPROVJERENO.
2. [ ] **XFF hop-count i rate-limit:** isti klijent iz više mreža te simultano koristiti najmanje dva klijenta sa **različitim javnim IP-ovima**. Na direktnoj `/backend/api/v1/auth/login` i preko `/api/auth/login` potvrditi odgovarajuće `req.ip` u sigurnim logovima (bez credentiala), lažni XFF se ne prihvata. Iscrpiti 10 prijava/60 s za jednog klijenta koristeći odobrene testne naloge; drugi ostaje nezavisan. Očekivano 429 samo za iscrpljeni IP, zatim oporavak po isteku prozora. Zasebno provjeriti više uređaja iza **istog NAT-a**: oni zakonito dijele IP bucket; dokumentovati efekt na stadionu/operateru i kapacitet/odluku vlasnika. Ne tvrditi da IP limiter razdvaja uređaje iza istog NAT-a.
3. [ ] **Q5 / RISK-02:** `/backend/socket.io/?EIO=4&transport=websocket` → 101, polling → 200; namespace `/realtime` i reconnect. Upgrade na bilo kojoj putanji izvan `/backend/socket.io`, uključujući `/realtime`, `/`, `/api/health` i `/_next/webpack-hmr`, ne smije dati 101. Potvrditi stvarne edge granice zaglavlja i IPv4/IPv6. NEPROVJERENO.
4. [ ] **CSP i sigurnosni headeri:** Chrome i Firefox; tema bootstrap/hydration, YouTube/Vimeo, Monri i slike rade bez CSP grešaka; CSP/HSTS/XCTO/Permissions-Policy prisutni; `camera=(self)` sačuvan. Očekivano nema neopravdanih blokada niti slabljenja pravila.
5. [ ] **Tema, kontrast, overflow (`E2E-15-A/B`, `E2E-19`):** dark/light sa reloadom bez flasha, uključujući `/vijesti`; tekst ≥4,5:1 (ili propisani prag za krupni tekst), fokus vidljiv. Izmjeriti 375/768/1280 u oba browsera i obje teme na javnim i dostupnim role rutama: `scrollWidth <= clientWidth`; identificirati i zapisati bilo koji element koji prelijeva. Posebno ponoviti authenticated axe i identificirati dugme prethodno 3,34:1; 0 ozbiljnih/kritičnih nalaza. Flaky retry nije dokaz prolaza.
6. [ ] **Monri sandbox:** članstvo i ulaznice od iniciranja preko uspjeha, cancel/failure i isteka do povratka, idempotentni reload. Očekivano ispravni status i QR samo nakon plaćanja; nema stvarne naplate. Ne tvrditi backend forged-digest bug bez pozitivnog dokaza.
7. [ ] **Kamera na HTTPS:** na fizičkom telefonu kao Redar dozvola, validan, iskorišten i nevažeći QR, zatim odbijena dozvola i ručni unos. Očekivano odgovarajuća dozvola/odbijanje i ručni fallback; ne brojati emulaciju kao fizičku kameru.
8. [ ] **301 / SEO:** `curl -I /hall-of-fame` → 301 i `Location: /o-klubu`; provjeriti sve legacy redirecte iz `frontend-next/lib/legacy-route-redirects.mjs` prema `next.config.mjs`, bez lanaca/petlji. Ne-postojeći sadržaj → 404; `robots.txt`, sitemap, canonical i OG odgovaraju stagingu/produkciji. Ne stvarati redirect za nepostojeće admin inventarske ciljeve.
9. [ ] **Writer Tiptap / mobile (`E2E-14-G`):** nakon klika H2 odmah tipkati cijeli `Izvještaj sa utakmice` bez čekanja, isto za bold; sačuvati, ponovo otvoriti i u stvarnoj mobile aplikaciji prikazati. Očekivano puni tekst i markup na webu te čist puni tekst u mobile, bez izgubljenih znakova; provjeriti i tipkovnicu/touch i izvornu HTML formu.
10. [ ] **Jezik na svim ISR rutama:** BS→EN→BS, reload i povrat nakon >60 s na `/`, `/vijesti`, `/vijesti/[slug]`, `/utakmice/[id]`, `/ulaznice`, `/trofeji`, `/tim`, `/sponzori`, `/pretraga`, `/p/[slug]`, `/o-klubu`, `/liga`, `/muzej`, `/o-klubu/kuca-slavnih`, `/klub/[slug]`, `/kontakt`, `/igrac/[id]`, `/galerija`, `/galerija/[slug]`, `/clanstvo`, `/aplikacija`; ako je premium uključen, i `/premium`, `/premium/shop`, `/premium/shop/cart`, `/premium/shop/checkout`, `/premium/loyalty`. Očekivano traženi jezik bez miješanja cachea, hydration grešaka #418/#423 ili pogrešnog jezika u drugoj sesiji. Odabrati stvarne testne ID/slugove; prazni/404 nisu dokaz.
11. [ ] **Mobile safety i rollback:** postojeća mobilna aplikacija bez reinstalacije: login/refresh, vijesti/slike, live, članska kartica i ulaznice rade. Validirati i izmjeriti unaprijed pripremljeni Vite rollback u stagingu: upstream povrat, API/WS ostaju ispravni, web/mobile smoke prođe za nekoliko minuta, bez brisanja volumena. Tek po svim dokazima vlasnik odlučuje GO.
