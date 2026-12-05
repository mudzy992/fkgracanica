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

Zatim operator kroz prethodno provjerenu Coolify/edge proceduru vrati web upstream na Vite `frontend:3000` (port je definisan u `frontend/Dockerfile` na tagu); `/api/v1`, uploadi i Socket.IO ostaju direktno na backendu. Provjeriti health, login, mobile i rollback smoke. Ne mijenjati backend, bazu, upload volume ni API prefiks; ne izvršavati `down -v`. Sama `up` komanda ne prebacuje edge promet. Ako registry čuva digest prethodno provjerene produkcijske slike, koristiti ga umjesto lokalnog rebuilta prema operatorovom testiranom runbooku; sama gradnja ne garantuje identičan image niti povrat u nekoliko minuta.

---

## 1. Ciljna produkcijska topologija (Docker / Coolify / Reverse Proxy)

Ključno pravilo za mobilnu sigurnost: **reverse proxy (Traefik/Caddy/Nginx) nastavlja rutirati API, uploade i Socket.IO direktno na `backend`**, nezavisno od toga da li web servira Vite ili Next.js!

| Javna putanja | Upstream servis | Napomena |
|---|---|---|
| `/api/v1/*` | `backend:3000` | **MOBILE-CRITICAL** — direktno na NestJS, nikad kroz Next.js |
| `/api/v1/uploads/files/*` | `backend:3000` (uz edge cache) | **MOBILE-CRITICAL** — direktno serviranje upload fajlova |
| `/socket.io/*` (namespace `/realtime`) | `backend:3000` | **MOBILE-CRITICAL + `Q5` (`F2-1`)** — **OBAVEZNO direktno preko reverse proxyja (Traefik/Coolify) na istoj domeni, NIKAD kroz Next BFF!** Mora podržavati i `Upgrade: websocket` (`Connection: Upgrade`, timeout ≥ 60s) i HTTP long-polling fallback (`GET/POST /socket.io/?EIO=4&transport=polling`), bez izmjena backend CORS pravila ili Socket.IO događaja. |
| `/api/auth/*`, `/api/backend/*`, `/api/health` | `frontend-next:3000` | Next.js BFF rute (prosljeđuju `X-Forwarded-For` i `X-Real-IP` iz proxyja!) |
| `/*` (sve ostale web rute) | `frontend-next:3000` *(rollback: `frontend:3000`)* | Povrat ovisi o pripremljenoj slici i validiranoj edge proceduri; vrijeme nije dokazano |

### Produkcijski `frontend-next/Dockerfile` zahtjevi (faza `F7-1`)
- Multi-stage build na `node:24-bookworm-slim`: `deps` → `builder` (`output: 'standalone'`) → `runner` (non-root korisnik `node`).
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
3. Na odvojenom stagingu izgraditi Next servis `frontend` i gateway; aktivna produkcija se ne dira bez GO CUTOVER.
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

## F7-2/3: Next-only compose, cutover i povratak (plan, NIJE izvršeno)

Ovaj odjeljak ima prednost nad ranijim historijskim primjerima. `docker-compose.yml` sada definiše Next servis `frontend` i HAProxy `next-gateway`; zasebni overlay je uklonjen. Backend zadržava DB/Redis mreže i dobija privatnu Next mrežu; gateway je na ograničenoj `NEXT_EDGE_NETWORK`. Edge terminira TLS, uklanja korisničke XFF/forwarded headere i šalje **PROXY protocol** s izvornim IP-om gatewayu na `next-gateway:8080`; HAProxy prihvata samo PROXY protokol, zamjenjuje XFF sa `src`. **Coolify/edge podrška za PROXY i ograničenje članova mreže nisu ovdje dokazani: ako ih operator ne može postaviti i testirati, NO-GO.** Ne izlagati gateway javno niti dozvoliti nepouzdanim kontejnerima pristup mreži (inače mogu lažirati PROXY). Potvrditi Nest `trust proxy=1` zasebno za direktnu API putanju i Next BFF; stvarni klijenti iza istog NAT-a očekivano dijele IP limit.

Gateway ruta `/api/v1`, `/uploads`, `/socket.io` i `/realtime` direktno na backend; Engine.IO transport je `/socket.io/`, `/realtime` je prvenstveno namespace, ne obećanje da direktna ruta vraća 101. Ostalo ide na Next; Upgrade ili Connection: upgrade van dozvoljenih putanja se odbija. HAProxy `tune.http.maxhdr 100` i `tune.bufsize 32768` ograničavaju broj i ukupnu veličinu HTTP zaglavlja; staging mora dokazati stvarno odbijanje prevelikih zahtjeva. Ovo smanjuje inbound RISK-02, ne dokazuje odsustvo outbound ws rizika. Next limit 768 MiB/1,5 CPU, gateway 128 MiB/0,5 CPU: početne vrijednosti, revidirati poslije opterećenja; postojeći backend limit ostaje infrastrukturna odgovornost.

### Env i priprema

| Varijabla | Lokalni izolovani E2E | Staging | Produkcija / izvor |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | E2E compose koristi `127.0.0.1` | HTTPS staging origin | kanonski HTTPS origin iz Coolify; build + runtime |
| `NEXT_PUBLIC_REALTIME_URL` | E2E koristi `http://127.0.0.1:4175/realtime` | isti staging origin + `/realtime` | kanonski origin + `/realtime`; javna build vrijednost, nije tajna |
| `NEXT_EDGE_NETWORK` | ne koristi se za E2E | ograničena staging Docker mreža | ograničena mreža edge+gateway; mora unaprijed postojati |
| `INTERNAL_API_URL` | `http://backend:3000/api/v1` | overlay hardkodiran privatni backend | isto; nikad browser localhost |
| `DATABASE_URL`, `REDIS_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, JWT/Monri i CA | sintetički E2E compose | staging tajne i CA u izolovanom backendu | postojeći Coolify secret store / postojeći compose; ne ispisivati, ne stavljati u build args |
| `FEATURE_PREMIUM_MODULES` | namjenski E2E servis | default off, uključiti samo nakon odluke | default off ako nije izričito odobreno |

### Pre-flight i koraci (izvršava operator tek poslije pisanog GO)

1. Potvrditi backup i povrat, dostupnost Vite servisa, odvojeni staging, DNS/TLS, prethodno pripremljene i validirane edge konfiguracije za Next i Vite. `next-gateway` smije biti dostupan samo pouzdanom edge-u; provjeriti PROXY protokol i XFF i sve stavke staging liste. Zabilježiti vlasnika, vrijeme i pragove. Nikad ne koristiti `down -v` nad produkcijom.
2. Sa učitanim sigurnim env-om i postojećom ograničenom edge mrežom (`NEXT_EDGE_NETWORK`), u repozitoriju operator pokreće:

```sh
docker compose -f docker-compose.yml config --quiet
docker compose -f docker-compose.yml build frontend
docker compose -f docker-compose.yml up -d --no-deps frontend next-gateway
docker compose -f docker-compose.yml ps
```

Backend/migrator moraju već biti zdravi; `--no-deps` namjerno ne dira bazu ni backend. Testirati konfiguraciju HAProxy prije uključenja: `docker compose -f docker-compose.yml exec -T next-gateway haproxy -c -f /usr/local/etc/haproxy/haproxy.cfg`. Pregledati izlaz `docker inspect` i potvrditi da Next i gateway **nemaju host portove**.
3. Na edge-u validirati unaprijed pripremljenu Next konfiguraciju koja upućuje na `next-gateway:8080` sa PROXY protokolom; prebaciti upstream pomoću **dokumentovane Coolify procedure operatora**, reload bez prekida. Ovo zavisi od konkretne Coolify konfiguracije i nije generička `docker compose` operacija. Zabilježiti stvarnu komandu/reviziju i prethodni upstream prije GO; bez poznate, unaprijed testirane komande rollbacka ne prebacivati.
4. Smoke s operatorovom domenom (`SITE=https://staging.example` postaviti na odobreni origin):

```sh
curl -fsS "$SITE/api/v1/health"
curl -fsS -o /dev/null -w 'home %{http_code}\n' "$SITE/"
curl -fsS -o /dev/null -w 'news %{http_code}\n' "$SITE/vijesti"
curl -sSI "$SITE/hall-of-fame" # očekivan 301 Location /o-klubu
curl -sS -o /dev/null -w 'missing %{http_code}\n' "$SITE/vijesti/nepostoji-xyz" # 404
curl -fsS "$SITE/socket.io/?EIO=4&transport=polling" # Engine.IO handshake 200
curl --http1.1 -i --max-time 5 -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' "$SITE/socket.io/?EIO=4&transport=websocket" # 101; timeout nakon 101 je očekivan
curl --http1.1 -i --max-time 5 -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' "$SITE/" # nikad 101
```

Potvrditi login/refresh svih uloga, Monri sandbox, stvarnu mobile aplikaciju, kameru HTTPS, upload i SEO/OG po checklisti. Nikad ne ispisivati tokene ili korisničke podatke u logove.

### Go/no-go, rollback i monitoring

GO samo ako staging checklist prođe, Q5 i RISK-02 kontrole stvarno rade, XFF/NAT ograničenja prihvaćena za stvarni promet, sve uloge/mobile/Monri rade i vlasnik odobri. NO-GO ako bilo koji sigurnosni hop, WS, plaćanje, skener ili mobile nije dokazan. Nakon cutovera rollback pri >1% 5xx tokom 3 minute, masovnim 429 ili bilo kakvom prekidu plaćanja, skenera ili mobile.

Za povrat u nekoliko minuta operator odmah aktivira i reloaduje **unaprijed validiranu Vite edge konfiguraciju** prema `frontend:3000` (konkretna Coolify komanda/procedura mora biti u operativnom zapisniku prije GO); zadržava iste direktne API/upload/Socket.IO rute, po potrebi purge HTML cache. Onda:

```sh
curl -fsS -o /dev/null -w 'rollback home %{http_code}\n' "$SITE/"
curl -fsS "$SITE/api/v1/health"
curl -fsS "$SITE/socket.io/?EIO=4&transport=polling"
docker compose -f docker-compose.yml logs --tail=200 frontend next-gateway
```

Potvrditi Vite sadržaj, login, mobile i plaćanje; logovi ne smiju sadržavati tokene. Ne rušiti DB niti brisati volumene. Mjeriti 5xx/429 i latenciju po ruti, websocket reconnect, Monri, Node/HAProxy RAM i CPU, CSP, 404, redirect i SEO/Search Console; prvih 72 h pojačano, ukupno 14 dana.

## Coolify — domena, gateway i granice povjerenja (plan; staging nije prošao)

- **Javni ulaz je TLS edge na domeni, ne direktni Next port.** Odobrena domena treba završiti na Coolifyjevom TLS edge-u koji pristupa `next-gateway:8080` preko ograničene `NEXT_EDGE_NETWORK`; edge prema HAProxyju mora poslati **PROXY protocol** s izvornom adresom klijenta. `frontend:3000` / alias `frontend-next:3000` je interni Next i ne smije biti javna ruta niti host port. Gateway također nema host port. U Composeu `frontend` dodatno pripada implicitnoj `default` mreži radi kompatibilnosti: operator mora dokazati da nijedan nepouzdani član te mreže ne može zaobići gateway. Ako se to ne može dokazati, **NO-GO**.
- Domena u Coolifyju mora mapirati na edge/gateway servis i **8080**, a ne na `frontend:3000`. Da li Coolifyjeva konkretna domena, backend transport i mreža zaista to podržavaju nije potvrđeno; običan HTTP upstream prema HAProxy `accept-proxy` ne radi jer nedostaje PROXY zaglavlje. Ne pretpostavljati da Coolify automatski šalje PROXY ili da Traefik uopće postoji u ovoj instalaciji.
- Obavezni Next env/build args: `NEXT_PUBLIC_SITE_URL` (kanonski HTTPS origin) i `NEXT_PUBLIC_REALTIME_URL` (isti origin + `/realtime`), te već postojeći backend env (uključujući `DATABASE_URL`, `REDIS_URL`, JWT i admin konfiguraciju) iz sigurnog storea. `NEXT_EDGE_NETWORK` mora biti unaprijed kreirana i ograničena; `INTERNAL_API_URL` je server-only `http://backend:3000/api/v1`. `NEXT_PUBLIC_SOCKET_IO_PATH` je opcioni Next build-time izbor, podrazumijevano `/socket.io`; trenutni Dockerfile ne prosljeđuje prilagođenu vrijednost — za ovaj plan koristiti podrazumijevani path i potvrditi ga na stagingu. Nikad ne ispisivati tajne.
- Promjena prema starom Composeu: `frontend` gradi `frontend-next/Dockerfile` umjesto ranijeg Vite Dockerfilea; dodani su `next-gateway`, `next_private`, `next_edge` i backendova privatna mreža. Postojeći backend/worker upload mountovi i ostali postojeći volumeni nisu izmijenjeni. Stari `docker-compose.next.yml` overlay više ne postoji. Ovo je konfiguracija grane, ne dokaz stvarnog deploya.
- HAProxy ograničava upgrade samo na `/socket.io` i `/realtime`, rutira njih te `/api/v1` i `/uploads` direktno na backend, ostalo na Next; briše korisničke XFF/X-Real-IP i postavlja adresu dobijenu iz PROXY protokola. Time čuva Socket.IO transport/polling i izvor IP-a za rate-limit, uz ispravnu i ograničenu edge mrežu. Bez dokazano pouzdanog PROXY izvora i XFF hop-counta ova zaštita ne vrijedi.
- **Alternativa samo prijedlog:** ako operator potvrdi da postojeći Coolify edge/Traefik podržava sve potrebne HTTP i WebSocket rute, ispravno overwrite-uje XFF i realizuje siguran trust chain bez ovog HAProxy hopa, direktno rutiranje edge→backend za API/upload/socket i edge→Next za ostalo moglo bi pojednostaviti topologiju. Nije implementirano ni validirano. Traefik dokumentuje PROXY v1/v2 za **TCP** servise, što samo po sebi ne dokazuje podršku konkretnog Coolify HTTP upstreama ([Traefik dokumentacija](https://doc.traefik.io/traefik/v3.1/routing/services/)). Svaka zamjena zahtijeva staging test IP-a, spoofinga, WS/pollinga, uploadova i mobilnog backenda te odluku vlasnika.
