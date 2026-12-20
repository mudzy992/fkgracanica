# 07 — Plan prelaska (Cutover) i Rollback Runbook

**Datum:** 2026-11-29  
**Status:** `NIJE POČETO (izvršava se u fazama F7–F9 uz izričito odobrenje vlasnika)`  
**Sažetak:** Operativni priručnik za bezbjedan prelazak produkcije sa Vite (`frontend/`) na Next.js (`frontend-next/`) bez zastoja za web i sa **0% uticaja na produkcijsku mobilnu aplikaciju**. Sadrži Docker/Compose/reverse-proxy topologiju, checklist prije i poslije cutovera, smoke testove, stroge Go/No-Go kriterije, **<5-minutni rollback plan na Vite**, monitoring, SEO/redirect zaštitu i uslove za kasnije uklanjanje `frontend/` direktorija.

---

## Kriterij produkcijskog uklanjanja Vitea — SVA četiri uslova

1. Staging je prošao, s identifikovanim runom i dokazima za sve obavezne provjere.
2. Produkcijski cutover je izveden i radi stabilno najmanje **14 uzastopnih dana bez rollbacka**.
3. Postojeća mobilna aplikacija je nakon cutovera potvrđena protiv produkcije (prijava/refresh, uploadi, realtime, plaćanja i QR tokovi).
4. Tagovi `vite-final` i `vite-prod-2026-12` i tačna produkcijska Vite Docker slika (identificirana digestom) su sačuvani u dostupnom registru **najmanje 90 dana** i operator je provjerio povrat.

Ovo su uslovi za **uklanjanje produkcijske mogućnosti rollbacka**; kod je uklonjen samo na ovoj grani, tagovi postoje, a dostupnost i čuvanje produkcijske slike tek treba dokazati. Ovo nije dokaz da su uslovi ispunjeni; uz njih važe i go/no-go uslovi ispod te izričita komanda vlasnika. Merge grane za uklanjanje u `main` znači **cutover** zbog Coolify auto-deploya i smije se obaviti samo nakon komande **GO CUTOVER**, uz obavezne staging dokaze. Produkcijski deploy se ne izvršava u koraku A.

### Povrat Vitea iz taga (operator, samo po nalogu i poslije staging probe)

Tag `vite-final` (`0f799ff22aedd25f055cd94475fbcc2dc10052ae`) je posljednji commit s Vite i Next kodom; nije potvrđeni produkcijski commit. `vite-prod-2026-12` (`f187686ef901f33680b413dad989d334042ec083`) označava kod koji stvarno radi u produkciji i koristi se za rollback. Oba taga potvrđena su na originu 2026-12-05; to nije dokaz 90-dnevnog zadržavanja niti dostupnosti produkcijske slike. Docker build i rollback nisu potvrđeni dok staging proba i registrovani image digest ne uspiju. Preporučeni brzi povrat je prethodno sačuvana identična produkcijska Vite slika, a ne čekanje kompilacije.

Primjer tačnih komandi za operatora na odobrenom Docker hostu; `ROLLBACK_DIR` mora biti **nov, nepostojeći direktorij**, a `COMPOSE_PROJECT` tačan postojeći produkcijski Compose naziv. Učitajte odobreni produkcijski env/secret store iz Coolifyja bez ispisa tajni; posebno su potrebni postojeći build `VITE_API_URL`, `VITE_REALTIME_URL`, `VITE_SOCKET_IO_PATH` i Compose varijable. Izvršiti tek uz prethodno testiranu infrastrukturu i pisani GO za rollback:

```sh
: "${ROLLBACK_DIR:?Postavite novi put za rollback worktree}"
: "${COMPOSE_PROJECT:?Postavite postojeci Compose project}"
git cat-file -e 'vite-prod-2026-12^{commit}'       # ako nedostaje, preuzeti ocuvani tag od operatora
git worktree add --detach "$ROLLBACK_DIR" vite-prod-2026-12
git -C "$ROLLBACK_DIR" checkout --detach vite-prod-2026-12
git -C "$ROLLBACK_DIR" rev-parse HEAD       # mora biti f187686ef901f33680b413dad989d334042ec083
docker compose -p "$COMPOSE_PROJECT" -f "$ROLLBACK_DIR/docker-compose.yml" config --quiet
docker compose -p "$COMPOSE_PROJECT" -f "$ROLLBACK_DIR/docker-compose.yml" build frontend
docker compose -p "$COMPOSE_PROJECT" -f "$ROLLBACK_DIR/docker-compose.yml" up -d --no-deps --no-build frontend
docker compose -p "$COMPOSE_PROJECT" -f "$ROLLBACK_DIR/docker-compose.yml" ps frontend
```

Zatim operator kroz prethodno provjerenu Coolify/edge proceduru vrati web upstream na Vite `frontend:3000` (port je definisan u `frontend/Dockerfile` na tagu); `/backend/api/v1`, uploadi i `/backend/socket.io` ostaju direktno na backendu sa strip prefixom. Provjeriti health, login, mobile i rollback smoke. Ne mijenjati backend, bazu, upload volume ni API prefiks; ne izvršavati `down -v`. Sama `up` komanda ne prebacuje edge promet. Ako registry čuva digest prethodno provjerene produkcijske slike, koristiti ga umjesto lokalnog rebuilta prema operatorovom testiranom runbooku; sama gradnja ne garantuje identičan image niti povrat u nekoliko minuta.

---

## 1. Ciljna produkcijska topologija (Docker / Coolify / Reverse Proxy)

Ključno pravilo za mobilnu sigurnost: **reverse proxy (Traefik/Caddy/Nginx) nastavlja rutirati API, uploade i Socket.IO direktno na `backend`**, nezavisno od toga da li web servira Vite ili Next.js!

| Javna putanja | Upstream servis | Napomena |
|---|---|---|
| `/backend/api/v1/*` | `backend:3000` (strip `/backend`) | **MOBILE-CRITICAL** — direktno na NestJS, nikad kroz Next.js |
| `/backend/api/v1/uploads/files/*` | `backend:3000` (strip `/backend`) (uz edge cache) | **MOBILE-CRITICAL** — direktno serviranje upload fajlova |
| `/backend/socket.io/*` (namespace `/realtime`) | `backend:3000` | **MOBILE-CRITICAL + `Q5` (`F2-1`)** — **OBAVEZNO direktno preko reverse proxyja (Traefik/Coolify) na istoj domeni, NIKAD kroz Next BFF!** Mora podržavati i `Upgrade: websocket` (`Connection: Upgrade`, timeout ≥ 60s) i HTTP long-polling fallback (`GET/POST /backend/socket.io/?EIO=4&transport=polling`), bez izmjena backend CORS pravila ili Socket.IO događaja. |
| `/api/auth/*`, `/api/backend/*`, `/api/health` | `frontend:3000` | Next.js BFF rute (prosljeđuju `X-Forwarded-For` i `X-Real-IP` iz proxyja!) |
| `/*` (sve ostale web rute) | `frontend:3000` *(rollback: `frontend:3000`)* | Povrat ovisi o pripremljenoj slici i validiranoj edge proceduri; vrijeme nije dokazano |

### Produkcijski `frontend-next/Dockerfile` zahtjevi (faza `F7-1`)
- Multi-stage build na `node:24-bookworm-slim`: `deps` → `builder` (`output: 'standalone'`) → `runner` (non-root korisnik `node`).
- Env varijable (bez tajni u slici!):
  - Server-only: `INTERNAL_API_URL=http://backend:3000/api/v1`, `NODE_ENV=production`, `PORT=3000`, `HOSTNAME=0.0.0.0`.
  - Javne (`NEXT_PUBLIC_*`): `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_REALTIME_URL`, `NEXT_PUBLIC_SOCKET_IO_PATH` (BUILD).
- Resursi: memorija limit `512M`–`1G`, CPU `0.5`–`1.0`, Docker `HEALTHCHECK` na `http://127.0.0.1:3000/api/health` svakih 15s.
- Vite slika mora biti sačuvana po digestu, a kod pod tagom `vite-prod-2026-12`; dostupnost i povrat nisu potvrđeni.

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
     - Socket.IO realtime konekciju (`wss://.../backend/socket.io` + namespace `/realtime`) na `/live/[id]` i `/utakmice/[id]`,
     - učitavanje uploadovanih slika preko `/api/backend/uploads/files/*` i eksternih HTTPS slika u CMS sadržaju.
  3. **Socket.IO `/realtime` reverse-proxy smoke test (`Q5` / `F2-1` — WebSocket upgrade + polling fallback):**
     - **WebSocket upgrade provjera:** otvoriti `/utakmice/<id>` i `/live/<id>` na stagingu na istoj javnoj domeni; u DevTools Network → WS potvrditi da `wss://<domena>/backend/socket.io/?EIO=4&transport=websocket` vraća HTTP **`101 Switching Protocols`** direktno sa `backend:3000` (bez Next BFF proxyja i bez CORS grešaka) te prima `match:score:updated` / `match:clock:updated` / `match:event:added` nakon `join:match`.
     - **HTTP polling fallback provjera:** testirati sa blokiranim WebSocketom (ili `curl "https://<domena>/backend/socket.io/?EIO=4&transport=polling"`) i potvrditi HTTP **`200 OK`** sa validnim Engine.IO handshake payloadom (`0{"sid":...}`), čime je garantovan fallback u restriktivnim mobilnim/korporativnim mrežama.
     - **Mobile-safety potvrda:** postojeći `backend/src/realtime/` namespace `/realtime` i svi nazivi događaja ostaju nepromijenjeni; produkcijska mobilna aplikacija uredno prima live događaje.
- [ ] **Staging 48h test:** Next.js kontejner radi 48h na stagingu bez memory leaka, 5xx grešaka ili `429` throttle grešaka.
- [ ] **Lighthouse na stagingu:** Performance ≥ 90, SEO ≥ 95, Accessibility ≥ 90; 0 horizontalnog overflowa na 375/768/1280px.
- [ ] **Monri sandbox/test transakcija** (članstvo + ulaznica) + **Redar QR skener** potvrđeni end-to-end.
- [ ] **OBAVEZAN HTTPS ZAHTJEV za Redar kameru (`F4-5`, `getUserMedia`):** Produkcijska i staging domena **MORAJU** raditi preko **HTTPS-a** sa validnim TLS certifikatom (i bez `Permissions-Policy: camera=()` blokade na `/admin/scan`). Svi mobilni preglednici (iOS Safari, Android Chrome) blokiraju `navigator.mediaDevices.getUserMedia` u ne-sigurnom (`http://`) kontekstu; na HTTP-u skener automatski prelazi na ručni unos QR koda (fallback), što je prihvatljivo isključivo za lokalni razvoj, **nikada za stadion/produkciju**.
- [ ] **Rollback uvježban na stagingu** i izmjeren na < 5 minuta.
- [ ] **Izričito odobrenje vlasnika** i odabran prozor niskog prometa (ne na dan utakmice!).

---

## 3. Checklist prije cutovera (T-24h do T-0)

1. Potvrditi postojeći tag `vite-prod-2026-12` i svjež backup PostgreSQL baze; ne mijenjati tagove.
2. Smanjiti DNS/CDN TTL samo ako se mijenja host (ako se mijenja samo Coolify/Traefik upstream na istom serveru, DNS ostaje netaknut).
3. Na odvojenom stagingu izgraditi Next servis `frontend` i potvrditi Coolify rute; aktivna produkcija se ne dira bez GO CUTOVER.
4. Potvrditi `GET http://frontend:3000/api/health` → `200 OK`, `/sitemap.xml` → `200`, `/robots.txt` → `200`.
5. Tek nakon GO kroz Coolify rutirati `/backend` sa strip prefixom na backend, a ostalo na `frontend:3000`.

---

## 4. Smoke testovi odmah poslije cutovera (T+0 do T+15 min)

### A. Web smoke
- [ ] `/` (početna + CMS widgeti), `/vijesti`, `/vijesti/<slug>` (slike + YouTube + OG meta tagovi), `/utakmice`, `/utakmice/<id>`, `/tabela`, `/ekipa`.
- [ ] `/prijava` → login kao Administrator, Moderator (otvoriti `/admin/newsletter` — bez 403!), Writer, Komentator, Redar (`/admin/ulaznice/skener`), Član (`/moj-racun`).
- [ ] Sačekati/simulirati 401 refresh na POST zahtjevu (potvrditi bez 502).
- [ ] `/aplikacija` → klik na APK preuzimanje vraća HTTP 200 binarni stream (ne `backend:3000`).
- [ ] `/clanstvo` i `/ulaznice` → pokretanje Monri forme bez greške.
- [ ] Provjera security headera (`curl -I https://<domena>/`) i `Cache-Control` za `/backend/api/v1/uploads/files/*`.
- [ ] Nepostojeći URL (`/vijesti/nepostoji-xyz`) vraća pravi HTTP `404` (ne 200 soft-404).

### B. Mobile-safety smoke (OBAVEZNO)
- [ ] Otvoriti postojeću produkcijsku mobilnu aplikaciju bez reinstalacije.
- [ ] Provjeriti: učitavanje naslovnice/vijesti, slike iz `/backend/api/v1/uploads/files/*`, prijava/refresh, live utakmica (`/realtime`), pregled članske kartice i ulaznica.

---

## 5. Rollback plan (< 5 minuta povratak na Vite)

### Okidači za trenutni rollback (bez rasprave)
- Stopa `5xx` na webu > **1%** tokom 3 uzastopne minute.
- Masovni `429 Too Many Requests` na BFF-u ili kolaps prijave/refresh toka.
- Bilo kakav prekid Monri naplate, Redar skenera ili javnog live centra.
- Bilo kakva regresija u produkcijskoj mobilnoj aplikaciji.

### Koraci rollbacka (2–4 minute)
1. **Reverse proxy / Coolify:** vratiti upstream na unaprijed pripremljenu Vite sliku iz `vite-prod-2026-12`; raspoloživost pripravnog servisa mora biti dokazana, ne pretpostavljena.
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

## 7. Uklanjanje Vite aplikacije i produkcijska zaštita

Na ovoj grani kod Vite aplikacije je uklonjen; zadržan je samo neizmijenjeni workspace manifest (MOB-09). Ovo nije produkcijski cutover. Za produkcijsko uklanjanje i dalje vrijede sva četiri kriterija na početku dokumenta, uključujući 14 dana i 90-dnevno čuvanje. Rollback dolazi isključivo iz sačuvane slike ili taga `vite-prod-2026-12`, nikada iz ove grane.

---

## Hitni `/backend` routing — Compose labele (NEPROVJERENO na edge-u)

Produkcijski simptom koji je korisnik prijavio: `/backend/api/v1/health` vraća Next HTML 404 umjesto backend JSON-a. Ranija `docker compose config --quiet` provjerila je valjanost i CI je provjeravao servise, internu zadanu mrežu i socket build path, ali **nije provjeravao nijednu javnu backend router labelu niti aktivni Coolify edge**. Validan Compose zato nije bio dokaz javne rute: prihvaćena je neprovjerena pretpostavka da je `/backend` odvojeno konfigurisan u UI-ju. CI sada provjerava konkretan Host + `PathPrefix` za `/backend`, strip middleware, prioritet 100, port i povezivanje na `web`; i dalje ne može potvrditi proxy ili UI konfiguraciju.

Compose vraća labele iz arhive: `PUBLIC_DOMAIN` je hostname bez sheme/puta, default `fkgracanica.ba101.top`; backend se dodatno spaja na **external `web`**, dok `default`, `db_net`, `redis_net`, env i volumeni ostaju. Router koristi `websecure`, TLS resolver `le`, port 3000 i prioritet 100, te skida `/backend`. To je arhivirana konfiguracija, **nije dokaz da je aktivni Coolify proxy koristi**: operator mora prije primjene potvrditi da mreža `web` postoji i da je proxy na njoj, da postoje baš entrypoint `websecure` i resolver `le`, te da backend sluša na portu 3000. Ako stvarni Coolify koristi drugu mrežu/entrypoint/resolver, ne pretpostavljati kompatibilnost — prvo uskladiti i provjeriti na stagingu.

Frontend zadržava postojeći UI Host router bez putanje; Compose mu ne dodaje drugi router. **Ne unositi backend domenu/rutu u Coolify UI ako isti backend router već dolazi iz Compose labela**, niti održavati drugi router za istu domenu i prefiks. Provjeriti da UI ne generiše konfliktne labele/rute i da stvarni prioritet Host frontend routera bude **manji od 100**; UI može zadati eksplicitni prioritet koji Compose ne može vidjeti, pa 100 sam po sebi nije dokaz pobjede. Ako se ovo ne može potvrditi, NO-GO. Prije i poslije odobrene primjene operator provjerava health JSON i Engine.IO open paket prema [STAGING-CHECKLIST.md](STAGING-CHECKLIST.md), WebSocket upgrade te postojeći mobile; nikakva produkcijska primjena nije obavljena u ovom radu.

## Coolify — jedna domena i prefix (plan, NEPROVJERENO)

Dokazi o postojećem ugovoru: `docs/_retired/docker-compose1.yaml` labele, `docs/INFRASTRUCTURE.md` (API `/backend/…` sa strip prefixom) i `.env.example`. Konfiguracija u Coolify UI-ju **nije potvrđena**. Operator treba pregledati i zabilježiti UI vrijednosti, usmjeravanje, TLS, prioritet putanje i rezultat staging proba; korisnik treba potvrditi prije GO:

| Coolify domena / ruta | Servis i interni port | Obrada |
|---|---|---|
| `https://fkgracanica.ba101.top` | `frontend:3000` | ostale rute na Next |
| `https://fkgracanica.ba101.top/backend` | `backend:3000` | `/backend` strip prefix; `/backend/api/v1` → `/api/v1`, `/backend/socket.io` → `/socket.io` |

Coolify mora podržati dijeljenje domene i prioritet `/backend` rute i WebSocket; ako nije potvrđeno i testirano: **NO-GO**. `/realtime` je Socket.IO namespace, ne transportni HTTP path. Next nema host port, pristupa mu se kroz Coolify proxy; zadana Docker mreža povezuje frontend i backend. Pristup nepoznatim kontejnerima i izolaciju te mreže operator mora provjeriti. To smanjuje izloženost (RISK-02), ali nije dokaz da nema ranjivosti; WebSocket upgrade izvan `/backend/socket.io` ne smije dati 101, uključujući `/realtime` i Next rute. Ograničenja veličine i broja zaglavlja te outbound rizik također zahtijevaju provjeru na stvarnom edge-u.

### Varijable

| Ime | Obavezna | Primjer | Build ili runtime |
|---|---|---|---|
| `PUBLIC_DOMAIN` | Ne, Compose default `fkgracanica.ba101.top` | `staging.example.test` | hostname za backend Traefik Host pravilo |
| `NEXT_PUBLIC_SITE_URL` | Ne, Compose ima produkcijski default; staging mora prepisati | `https://fkgracanica.ba101.top` | BUILD (i runtime za server) |
| `NEXT_PUBLIC_REALTIME_URL` | Ne, Compose ima default; staging mora prepisati na isti origin | `https://fkgracanica.ba101.top/realtime` | BUILD (i runtime za server) |
| `NEXT_PUBLIC_SOCKET_IO_PATH` | Ne, default | `/backend/socket.io` | BUILD, ugrađen u browser bundle |
| `INTERNAL_API_URL` | Compose ga postavlja | `http://backend:3000/api/v1` | runtime server-only |
| `DATABASE_URL`, `API_PUBLIC_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Da | siguran Coolify store; `API_PUBLIC_URL=https://fkgracanica.ba101.top/backend` | backend runtime; bez ispisivanja tajni |
| `REDIS_URL`, `SOCKET_IO_PATH`, `UPLOAD_PATH`, `CORS_ORIGINS`, `DB_PROVIDER`, ostali postojeći backend env | prema postojećem backendu | `SOCKET_IO_PATH=/socket.io` interno | runtime, postojeće postavke ostaju |
| `FEATURE_PREMIUM_MODULES` | Ne | `false` | runtime |

`VITE_API_URL`, `VITE_REALTIME_URL`, `VITE_SOCKET_IO_PATH` nisu potrebni Next buildu; sačuvati ih za rollback na Vite, ne mijenjati mobilne `EXPO_PUBLIC_*`. Backend, migrator i worker zadržavaju env i sve volumene. External `db_net`, `redis_net` ostaju; backend se dodatno spaja na zadanu mrežu za Next. Upload mount `/mnt/shared-app-files/fkgracanica:/app/uploads` ostaje.

### Staging i rollback (NEPROVJERENO)

- Na izolovanom stagingu postaviti staging domenu u sve javne BUILD vrijednosti i potvrditi routing u UI-ju, DNS/TLS, strip prefix, portove i nema host portova. Mobilni produkcijski build bez izmjene ima ugrađenu produkcijsku domenu: koristiti sigurno, odobreno staging usmjeravanje te domene na uređaju bez uticaja na produkciju; ako nije moguće, zabilježiti NO-GO / odvojeni naknadni produkcijski smoke, ne tvrditi da je staging prošao.
- Potvrditi login/refresh i API `/backend/api/v1`, slike, članstvo, ulaznice, polling i WebSocket upgrade na `/backend/socket.io` te namespace `/realtime`, i reconnect u postojećem mobilnom buildu. Izvan transportne putanje upgrade ne smije dati 101.
- Provjeriti lažni XFF i stvarni `req.ip` preko Coolify → Next BFF → backend i direktno `/backend/api/v1`. Isti klijent iz više mreža i različiti klijenti sa različitim javnim IP-ovima: mjeriti throttling i 429; klijenti iza istog NAT-a dijele bucket. Ne logovati tajne.
- Nakon odobrenog deploya provjeriti nove uploade slike i stare original/thumb/medium slike bez promjene ili brisanja mountova. Prethodno na stagingu izmjeriti rollback na sačuvani tag/sliku `vite-prod-2026-12`, uključujući web, API, mobile i socket smoke; cilj <5 min. Ne raditi `down -v`.
- Tek nakon pisanog GO operator koristi provjerenu Coolify proceduru; zabilježiti prethodnu konfiguraciju, digest, vlasnika i vrijeme. Prvih 72 h pojačano praćenje i 14 dana posmatranja ostaju. **STOP prije koraka B.**
