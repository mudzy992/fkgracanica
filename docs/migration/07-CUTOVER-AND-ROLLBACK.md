# 07 — Plan prelaska (Cutover) i Rollback Runbook

**Datum:** 2026-11-29  
**Status:** `NIJE POČETO (izvršava se u fazama F7–F9 uz izričito odobrenje vlasnika)`  
**Sažetak:** Operativni priručnik za bezbjedan prelazak produkcije sa Vite (`frontend/`) na Next.js (`frontend-next/`) bez zastoja za web i sa **0% uticaja na produkcijsku mobilnu aplikaciju**. Sadrži Docker/Compose/reverse-proxy topologiju, checklist prije i poslije cutovera, smoke testove, stroge Go/No-Go kriterije, **<5-minutni rollback plan na Vite**, monitoring, SEO/redirect zaštitu i uslove za kasnije uklanjanje `frontend/` direktorija.

---

## 1. Ciljna produkcijska topologija (Docker / Coolify / Reverse Proxy)

Ključno pravilo za mobilnu sigurnost: **reverse proxy (Traefik/Caddy/Nginx) nastavlja rutirati API, uploade i Socket.IO direktno na `backend`**, nezavisno od toga da li web servira Vite ili Next.js!

| Javna putanja | Upstream servis | Napomena |
|---|---|---|
| `/api/v1/*` | `backend:3000` | **MOBILE-CRITICAL** — direktno na NestJS, nikad kroz Next.js |
| `/api/v1/uploads/files/*` | `backend:3000` (uz edge cache) | **MOBILE-CRITICAL** — direktno serviranje upload fajlova |
| `/socket.io/*` (namespace `/realtime`) | `backend:3000` | **MOBILE-CRITICAL + `Q5` (`F2-1`)** — **OBAVEZNO direktno preko reverse proxyja (Traefik/Coolify) na istoj domeni, NIKAD kroz Next BFF!** Mora podržavati i `Upgrade: websocket` (`Connection: Upgrade`, timeout ≥ 60s) i HTTP long-polling fallback (`GET/POST /socket.io/?EIO=4&transport=polling`), bez izmjena backend CORS pravila ili Socket.IO događaja. |
| `/api/auth/*`, `/api/backend/*`, `/api/health` | `frontend-next:3000` | Next.js BFF rute (prosljeđuju `X-Forwarded-For` i `X-Real-IP` iz proxyja!) |
| `/*` (sve ostale web rute) | `frontend-next:3000` *(rollback: `frontend:80`)* | Samo zamjena ovog jednog upstreama vraća Vite za < 2 min |

### Produkcijski `frontend-next/Dockerfile` zahtjevi (faza `F7-1`)
- Multi-stage build na `node:22-alpine`: `deps` → `builder` (`output: 'standalone'`) → `runner` (non-root korisnik `nextjs:nodejs`).
- Env varijable (bez tajni u slici!):
  - Server-only: `INTERNAL_API_URL=http://backend:3000/api/v1`, `NODE_ENV=production`, `PORT=3000`, `HOSTNAME=0.0.0.0`.
  - Javne (`NEXT_PUBLIC_*`): `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_REALTIME_URL`.
- Resursi: memorija limit `512M`–`1G`, CPU `0.5`–`1.0`, Docker `HEALTHCHECK` na `http://127.0.0.1:3000/api/health` svakih 15s.
- `frontend` (Vite) image i compose profil ostaju sačuvani pod tagom `vite-fallback` tokom cijelog perioda stabilizacije.

---

## 2. Go / No-Go kriteriji (SVI obavezni prije cutovera)

- [ ] **0 otvorenih `BLOKER` i `VISOKA` nalaza** iz [`01-FINDINGS.md`](./01-FINDINGS.md).
- [ ] **100% (`70/70`) ruta** u [`03-ROUTE-PARITY-MATRIX.md`](./03-ROUTE-PARITY-MATRIX.md) ima status `VERIFIKOVANO`.
- [ ] **Svih 6 role dashboarda** verifikovano (Playwright E2E + ručni UAT vlasnika).
- [ ] **API Contract Guard (`F5-1`) ZELEN** + `git diff main -- backend/ mobile/` potvrđuje 0 breaking izmjena.
- [ ] **OBAVEZAN STAGING SMOKE TEST (Proxy IP & Real-Browser CSP — dodato u `F1-2`):**
  1. **Stvarni proxy hop-count & `X-Forwarded-For` klijentska IP adresa:** na stagingu iza stvarnog reverse proxyja (Traefik/Caddy/Nginx) poslati zahtjev preko Next BFF-a (`/api/auth/login` i `/api/backend/*`) sa lažiranim `X-Forwarded-For: 1.2.3.4` headerom i provjeriti u NestJS logovima (`req.ip`) da backend dobija **stvarnu javnu IP adresu klijenta** (ne IP adresu proxyja/Next kontejnera i ne lažirani `1.2.3.4`), te da se `ThrottlerGuard` (`100 req/60s`) broji nezavisno po različitim klijentima (`F-SEC-001`). Ako ispred NestJS-a stoji više od 1 proxy hopa, prilagoditi reverse-proxy `X-Forwarded-For` overwrite (ili dokumentovani `trust proxy` hop count).
  2. **CSP provjera u pravom browseru (Chrome/Firefox DevTools Console & Network — 0 `Content-Security-Policy` grešaka):** otvoriti staging u stvarnom browseru i ručno potvrditi da CSP **NE blokira**:
     - pre-hydration Light/Dark inline skriptu (`#fk-theme-init`) niti Next.js hidrataciju (`TURBOPACK` / `self.__next_f`), uz test osvježavanja u Light temi bez flash-a tamne teme (`Q2`, `F-SEC-012`),
     - YouTube (`youtube-nocookie.com`) i Vimeo (`player.vimeo.com`) embed u vijestima i CMS rich-text sekcijama (`F-SEC-006`, `F-B-003`),
     - Monri payment formu / redirect / iframe tok na `/clanstvo` i `/ulaznice` (`https://*.monri.com`),
     - Socket.IO realtime konekciju (`wss://.../socket.io` + namespace `/realtime`) na `/live/[id]` i `/utakmice/[id]`,
     - učitavanje uploadovanih slika preko `/api/backend/uploads/files/*` i eksternih HTTPS slika u CMS sadržaju.
  3. **Socket.IO `/realtime` reverse-proxy smoke test (`Q5` / `F2-1` — WebSocket upgrade + polling fallback):**
     - **WebSocket upgrade provjera:** otvoriti `/utakmice/<id>` i `/live/<id>` na stagingu na istoj javnoj domeni; u DevTools Network → WS potvrditi da `wss://<domena>/socket.io/?EIO=4&transport=websocket` vraća HTTP **`101 Switching Protocols`** direktno sa `backend:3000` (bez Next BFF proxyja i bez CORS grešaka) te prima `match:score:updated` / `match:clock:updated` / `match:event:added` nakon `join:match`.
     - **HTTP polling fallback provjera:** testirati sa blokiranim WebSocketom (ili `curl "https://<domena>/socket.io/?EIO=4&transport=polling"`) i potvrditi HTTP **`200 OK`** sa validnim Engine.IO handshake payloadom (`0{"sid":...}`), čime je garantovan fallback u restriktivnim mobilnim/korporativnim mrežama.
     - **Mobile-safety potvrda:** postojeći `backend/src/realtime/` namespace `/realtime` i svi nazivi događaja ostaju nepromijenjeni; produkcijska mobilna aplikacija uredno prima live događaje.
- [ ] **Staging 48h test:** Next.js kontejner radi 48h na stagingu bez memory leaka, 5xx grešaka ili `429` throttle grešaka.
- [ ] **Lighthouse na stagingu:** Performance ≥ 90, SEO ≥ 95, Accessibility ≥ 90; 0 horizontalnog overflowa na 375/768/1280px.
- [ ] **Monri sandbox/test transakcija** (članstvo + ulaznica) + **Redar QR skener** potvrđeni end-to-end.
- [ ] **OBAVEZAN HTTPS ZAHTJEV za Redar kameru (`F4-5`, `getUserMedia`):** Produkcijska i staging domena **MORAJU** raditi preko **HTTPS-a** sa validnim TLS certifikatom (i bez `Permissions-Policy: camera=()` blokade na `/admin/scan`). Svi mobilni preglednici (iOS Safari, Android Chrome) blokiraju `navigator.mediaDevices.getUserMedia` u ne-sigurnom (`http://`) kontekstu; na HTTP-u skener automatski prelazi na ručni unos QR koda (fallback), što je prihvatljivo isključivo za lokalni razvoj, **nikada za stadion/produkciju**.
- [ ] **Rollback uvježban na stagingu** i izmjeren na < 5 minuta.
- [ ] **Izričito odobrenje vlasnika** i odabran prozor niskog prometa (ne na dan utakmice!).

---

## 3. Checklist prije cutovera (T-24h do T-0)

1. Kreirati git tag `pre-nextjs-cutover` i potvrditi svjež backup PostgreSQL baze (iako se DB šema ne mijenja).
2. Smanjiti DNS/CDN TTL samo ako se mijenja host (ako se mijenja samo Coolify/Traefik upstream na istom serveru, DNS ostaje netaknut).
3. Izgraditi i podići `frontend-next` kontejner paralelno uz aktivni `frontend` (Vite) kontejner na internoj mreži.
4. Potvrditi `GET http://frontend-next:3000/api/health` → `200 OK`, `/sitemap.xml` → `200`, `/robots.txt` → `200`.
5. Preusmjeriti `/*` (izuzev `/api/v1/*` i `/realtime`) na `frontend-next:3000`.

---

## 4. Smoke testovi odmah poslije cutovera (T+0 do T+15 min)

### A. Web smoke
- [ ] `/` (početna + CMS widgeti), `/vijesti`, `/vijesti/<slug>` (slike + YouTube + OG meta tagovi), `/utakmice`, `/utakmice/<id>`, `/tabela`, `/ekipa`.
- [ ] `/prijava` → login kao Administrator, Moderator (otvoriti `/admin/newsletter` — bez 403!), Writer, Komentator, Redar (`/admin/ulaznice/skener`), Član (`/moj-racun`).
- [ ] Sačekati/simulirati 401 refresh na POST zahtjevu (potvrditi bez 502).
- [ ] `/aplikacija` → klik na APK preuzimanje vraća HTTP 200 binarni stream (ne `backend:3000`).
- [ ] `/clanstvo` i `/ulaznice` → pokretanje Monri forme bez greške.
- [ ] Provjera security headera (`curl -I https://<domena>/`) i `Cache-Control` za `/api/v1/uploads/files/*`.
- [ ] Nepostojeći URL (`/vijesti/nepostoji-xyz`) vraća pravi HTTP `404` (ne 200 soft-404).

### B. Mobile-safety smoke (OBAVEZNO)
- [ ] Otvoriti postojeću produkcijsku mobilnu aplikaciju bez reinstalacije.
- [ ] Provjeriti: učitavanje naslovnice/vijesti, slike iz `/api/v1/uploads/files/*`, prijava/refresh, live utakmica (`/realtime`), pregled članske kartice i ulaznica.

---

## 5. Rollback plan (< 5 minuta povratak na Vite)

### Okidači za trenutni rollback (bez rasprave)
- Stopa `5xx` na webu > **1%** tokom 3 uzastopne minute.
- Masovni `429 Too Many Requests` na BFF-u ili kolaps prijave/refresh toka.
- Bilo kakav prekid Monri naplate, Redar skenera ili javnog live centra.
- Bilo kakva regresija u produkcijskoj mobilnoj aplikaciji.

### Koraci rollbacka (2–4 minute)
1. **Reverse proxy / Coolify:** vratiti upstream za `/*` sa `frontend-next:3000` nazad na `frontend:80` (koji je ostavljen u pripravnosti).
2. **Cache purge:** očistiti eventualni CDN/reverse-proxy HTML keš za `/`.
3. **Verifikacija:** `curl -I https://<domena>/` potvrđuje Vite odgovor + login + mobilni smoke.
4. **Dijagnostika:** sačuvati logove `docker logs frontend-next` prije zaustavljanja kontejnera; dokumentovati uzrok u `docs/migration/STATUS.md` i popraviti prije novog pokušaja.

---

## 6. Monitoring (14 dana stabilizacije) i SEO zaštita

- **Monitoring (prvih 72h pojačano, ukupno 14 dana):**
  - HTTP 4xx/5xx/429 stope po ruti (posebno `/api/auth/*`, `/api/backend/*`, `/clanstvo`, `/ulaznice`).
  - RAM/CPU `frontend-next` kontejnera i TTFB / LCP (Core Web Vitals).
  - Backend logovi za `ThrottlerException`, CORS greške i `Prisma` timeout-e.
  - Google Search Console: praćenje indeksiranja, 404 skokova i `sitemap.xml` statusa.
- **SEO i redirect zaštita:**
  - Sve 27 javne Vite URL putanje zadržane su **1:1** bez promjene slugova.
  - Za eventualne stare/alternativne putanje (npr. `/admin/profil` → `/moj-racun` za `Član`, trailing slash normalizacija) definisani `301`/`308` redirecti u `frontend-next/next.config.ts`.
  - Verifikovati Open Graph prikaz (`og:title`, `og:description`, `og:image`) kroz Facebook/Viber/WhatsApp debugger na dan cutovera.

---

## 7. Uklanjanje Vite aplikacije (`F9` — tek poslije stabilnosti)

`frontend/` se **NE BRIŠE** prije nego što budu ispunjena **sva 4 uslova**:
1. Prošlo najmanje **14 uzastopnih dana** rada Next.js-a u produkciji bez P0/P1 incidenata i bez rollbacka.
2. Google Search Console ne bilježi pad organskog prometa niti skok 404 grešaka.
3. Svi 6 role dashboarda su korišteni u stvarnom klupskom radu (uključujući bar jednu domaću utakmicu sa Redar skenerom i Komentator live konzolom).
4. Vlasnik dao **izričitu pisanu komandu `GO F9`**.
