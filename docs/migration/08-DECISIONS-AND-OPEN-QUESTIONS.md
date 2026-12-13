# 08 — Odluke i otvorena pitanja za korisnika

**Datum:** 2026-11-29  
**Status:** `ZATVORENO (sve odluke Q1–Q4 potvrđene od vlasnika 2026-11-29 prije pokretanja F0)`  
**Sažetak:** Evidencija (1) samostalnih odluka agenta (`ADR-01`–`ADR-06`) i (2) odluka vlasnika na sva četiri otvorena pitanja (`Q1`–`Q4`, status: **`ZATVORENO`**). Trenutno nema otvorenih blokirajućih pitanja za faze `F0`–`F7`.

---

## 1. Samostalno donesene odluke (ADR)

| ID | Odluka | Obrazloženje |
|---|---|---|
| `ADR-01` | Rad ostaje na grani `arena/f193063e-fkgracanica` umjesto kreiranja `migration/nextjs`. | Arena platforma fiksira sesiju za ovu granu i zabranjuje prebacivanje/kreiranje drugih grana. Sve je lokalno commitovano bez push-a; vlasnik može granu preimenovati ili spojiti po želji. |
| `ADR-02` | Zadržana oba `09-` dokumenta: `09-BACKLOG-OUT-OF-SCOPE.md` (§5) i `09-LEGACY-DOCS-INDEX.md` (§2.3). | Master prompt eksplicitno zahtijeva oba fajla u različitim sekcijama; odvojeni fajlovi čuvaju čistu strukturu bez miješanja backlog ideja i indeksa starih planova. |
| `ADR-03` | `.cursorrules` i `.cursor/rules/*` arhivirani putem `git mv` u `docs/archive/agent-rules/`, a korisna responsive pravila prenesena u `AGENT.md`. | Neutrališe dvofazno zastajkivanje i tvrdi 200L code-golfing, bez nepovratnog brisanja. |
| `ADR-04` | Backend API ugovor (`/api/v1/*`, `/uploads/files/*`, `/realtime`) i `mobile/` ostaju 100% zamrznuti; sva unapređenja API-ja prebačena u `06-MOBILE-IMPACT-AND-FOLLOWUP.md`. | Garancija da produkcijska mobilna aplikacija radi bez novog builda (§1.1). |
| `ADR-05` | Procenat dovršenosti u matrici prikazuje obje vrijednosti: strogi `VERIFIKOVANO / 70` (`0,0%`) i ponderisani napredak koda (`56,3%`). | Potpuna istinitost (§1.3, §4.3) bez prikrivanja činjenice da funkcionalni E2E paritet još nije verifikovan. |
| `ADR-06` | Tiptap WYSIWYG editor se ugrađuje u fazi `F4-3` (paritet sa Vite `RichTextEditor.tsx`), a kamera QR skener (`html5-qrcode` + ručni fallback) u `F4-5` (paritet sa Vite Redar skenerom). | Oba alata već postoje u referentnoj Vite aplikaciji, pa pripadaju punom funkcionalnom paritetu bez potrebe za blokiranjem na pitanju. |
| `ADR-07` | Razdvajanje verifikacije na dva nivoa: `VERIFIKOVANO (mock)` i `VERIFIKOVANO (staging/E2E)` (retroaktivno na `F0`–`F3` i unaprijed za `F4`+). **Strogi %** u `03-ROUTE-PARITY-MATRIX.md` i `STATUS.md` broji **ISKLJUČIVO** `VERIFIKOVANO (staging/E2E)`. | Mock integracijski testovi u sandboxu dokazuju ugovor i kod, ali ne zamjenjuju pravi staging backend, stvarnu bazu, pravi Monri, stvarni browser/kameru i realni WebSocket. Razdvajanje sprječava lažni osjećaj gotovosti i čini prelaz ka `F5` potpuno transparentnim. |
| `ADR-08` | Mid-session RBAC sinhronizacija i fail-closed strategija (`F4-0`): `AuthProvider` revalidira `/auth/me` na fokus/vidljivost taba (throttle 15s), na svaki `403` odgovor odmah osvježava `/auth/me`, na svaki `401` odmah briše sesiju i preusmjerava na `/prijava`, a `logout()` sinhronizuje sve otvorene tabove putem `localStorage` eventa (`fk_auth_logout_at`). | Backend `JwtStrategy.validate` na svakom zahtjevu čita aktivne dozvole iz baze (`isActive: true`, `deletedAt: null`), pa je autoritet na serveru trenutan. Ovakav klijentski mehanizam uklanja stale UI/navigaciju bez ikakvih izmjena backenda ili JWT tokena. |

---

## 2. Odluke vlasnika na otvorena pitanja (§6.4) — SVE ZATVORENO

| ID | Pitanje | Status | Donesena odluka (2026-11-29) | Uticaj na faze |
|---|---|---|---|---|
| `Q1` | Šta uraditi sa Next-only rutama `/premium/*`, `/admin/shop` i `CartProvider`? | **`ZATVORENO`** | **Feature-flag** za `/premium/*`, `/admin/shop` i mrtvi `/admin/loyalty` tokom migracije (`FEATURE_PREMIUM_MODULES`, default `false` → HTTP 404 u `proxy.ts`, skriveno iz navigacije, kod i backend rute netaknuti radi mobilne). | `F1-2` |
| `Q2` | Tema javnog weba i root `cookies()` koji gasi ISR? | **`ISPRAVLJENO`** | Vite javni dio je samo taman: javne rute su po defaultu tamne i zanemaruju spremljenu/sistemsku svijetlu temu. `NEXT_PUBLIC_FEATURE_PUBLIC_THEME=true` (ili `1`, build-time) uključuje raniji izbor i prekidač; admin zadržava postojeću light/dark postavku. Inline inicijalizacija bez root `cookies()` čuva ISR; CSP napomena `F-SEC-012` ostaje. | Vizualna faza, Q2 ispravka |
| `Q3` | Admin obavijesti uživo: BFF polling vs backend WS-ticket? | **`ZATVORENO`** | **BFF polling `30s`** za admin obavijesti; `POST /api/v1/auth/ws-ticket` se **NE uvodi** (potvrđeno odloženo kao `MOB-01` u [`06-MOBILE-IMPACT-AND-FOLLOWUP.md`](./06-MOBILE-IMPACT-AND-FOLLOWUP.md)). | `F4-0` |
| `Q4` | URL adresa portala za ulogu `Član`? | **`ZATVORENO`** | **Odvojeni portal `/moj-racun`** uz automatski redirect iz `/admin` za ulogu `Član` (0 admin dozvola). | `F4-6` |
| `Q5` | Rutiranje Socket.IO `/realtime` za Next javni Match Centar (`F2-1`)? | **`ZATVORENO`** | **Direktno preko reverse proxyja (Traefik/Coolify) na istoj domeni** (NE kroz Next BFF). U Next kodu koristiti relativni path (`/backend/socket.io`, namespace `/realtime`), bez novih backend CORS izmjena i bez ikakvih izmjena postojećih Socket.IO događaja i namespace-a (`MOBILE-CRITICAL`). | `F2-1`, `F7` |

---

## 2a. Prihvaćeni rizici (sa uslovima revizije)

| ID | Rizik | Status | Obrazloženje i primarne kontrole | Uslov pod kojim se revidira |
|---|---|---|---|---|
| `RISK-01` (`F-SEC-012`) | `script-src 'self' 'unsafe-inline'` u enforcing CSP headeru (`frontend-next/next.config.mjs`) | **`PRIHVAĆEN RIZIK`** | Next.js 16.4.6 App Router (Turbopack) emituje per-route/per-request inline skripte (`TURBOPACK.push` i `self.__next_f.push`). Po W3C CSP2/3, dodavanje `'sha256-...'` hasha u enforcing `script-src` poništava `'unsafe-inline'` i ruši React hidrataciju, dok per-request `nonce` gasi Static/ISR (`Q2`). **Primarna odbrana protiv XSS-a** su strogi allowlist parser **`SafeCmsHtml`** (`lib/parse-safe-cms-html.ts`, `lib/safe-cms-html.tsx`), **`toSafeVideoEmbedUrl()`** (`lib/video-embed.mjs`, samo HTTPS YouTube/Vimeo + `sandbox`), React automatsko escapovanje i `httpOnly` auth kolačići (tokeni nedostupni JS-u). `THEME_INIT_SCRIPT_SHA256` ostaje deterministički testiran i spreman. | Revidirati čim (a) Next.js zvanično podrži statičko SRI/hashiranje RSC inline skripti kompatibilno sa ISR-om, ili (b) se nakon cutovera uvede edge-proxy hashing, ili (c) se pojavi novi HTML/script injection vektor u aplikaciji. |

---

## 3. Prijedlozi za fazu `F8` (Post-cutover čišćenje — ne blokira `F2`–`F7`)

| ID | Prijedlog | Status | Dokaz (grep across cijelog repozitorija, `F1-2`) | Ciljna faza |
|---|---|---|---|---|
| `P-F8-01` | Ukloniti mrtvi unos `/admin/loyalty` iz `frontend-next/components/admin/admin-nav.ts` | **PREDLOŽENO ZA `F8`** *(trenutno nije obrisano; sakriveno iza `FEATURE_PREMIUM_MODULES`)* | Grep provjera u `F1`: `frontend/src/` = **0 pogodaka**; `mobile/` = **0 pogodaka**; `frontend-next/` = samo stavka u `components/admin/admin-nav.ts:89` (nema `app/admin/loyalty/page.tsx`, nije u `NEXT_ADMIN_ROUTES`) i javni preview link `/premium/loyalty`; `backend/src/loyalty/loyalty.controller.ts` izlaže samo `GET /loyalty/tiers`, `GET /loyalty/points`, `POST /loyalty/earn` (**0 admin endpointa**). Ruta je dokazano mrtva na webu i ne koristi je nijedan dio backenda ni mobilne aplikacije. | `F8` |

---

## 4. Otvoreno pitanje — F6 GitHub Actions E2E

- **Zahtjev:** E2E konfigurisati i pokretati na GitHub Actions u izolovanom okruženju, uz izvještaj i traceove potrebne za F6-0.
- **Sukob ograničenja:** raniji zahtjev izričito traži prazan diff za `.github/`. Postojeći `.github/workflows/ci.yml` ima Next browser smoke u mock jobu, ali ne zaseban Next full-stack job sa seedovanom E2E bazom i uploadom Playwright JSON/HTML izvještaja. Pretvaranje postojećeg mock joba u full-stack prikrivenim izmjenama npm skripti nije preporučljivo jer mijenja njegovu svrhu i ne rješava pouzdano prikupljanje svih artefakata.
- **Odluka korisnika:** odobren je uski izuzetak za novi `.github/workflows/next-e2e.yml` na aktivnoj grani. `backend/`, `mobile/` i `frontend/` ostaju netaknuti. Workflow koristi kratkotrajni GitHub-hosted runner, izolovane testne servise i sintetičke podatke te upload izvještaja i logova i pri padu. Rezultate tek treba provjeriti nakon stvarnog pokretanja.

### `RISK-02` — Next compiled ws: prihvaćen rizik uz uslovnu mitigaciju

**Odluka vlasnika:** PRIHVAĆEN RIZIK, ne tvrdnja da je ranjivost zakrpljena ili neiskoristiva. Izvor Next 16.4.6 deklarira ws 8.2.3; četiri relevantna advisora i njihove uslove vidi `F-SEC-010`. Nema novijeg 16.4 patcha. Socket.IO klijent se učitava u browseru, ali Next samostalno sadrži fallback; Node 24 ima globalni WebSocket. Bounded test nije vidio 101, ali zatvaranje/timeout nisu HTTP odgovor niti dokaz svih ulaznih i izlaznih puteva.

**Obavezno prije staging/produkcijskog izlaganja:** Next bez host portova, promet kroz Coolify proxy; upgrade izvan `/backend/socket.io` ne smije dati 101; ograničiti veličinu i broj HTTP zaglavlja i dodatno rate/concurrency na edge-u. Ove kontrole ne sprečavaju napad od zlonamjernog izlaznog ws peer-a niti potvrđuju sigurnost backend Socket.IO; pratiti memoriju/restart i staging zahtjeve. F7 konfiguracija i staging checklist moraju implementirati i provjeriti kontrolu; do tada je ona **planirana, ne primijenjena**.

**Revizija:** pri svakom ažuriranju Next-a provjeriti stvarnu verziju/upstream compiled ws i advisoryje; ili nakon staging dokaza edge pravila, ne-101 na ostalim putanjama i runtime ponašanja, te ranije pri novom incidentu/advisoryju. U `next.config.mjs` nema rewrites za socket rute; uzrok visenja probe nije dokazan i nije uklanjan nepostojeći rewrite.

### ADR-09 — web sesije pri cutoveru

**Odluka vlasnika:** planirati obaveznu ponovnu prijavu svih web korisnika pri prelasku na Next; nema automatskog prenosa Vite web sesije. Vite drži access/refresh tokene u browser `localStorage` (`frontend/src/lib/api.ts`), dok Next BFF pri prijavi postavlja `httpOnly`, `Secure` u produkciji, `SameSite=Lax` kolačiće (`frontend-next/lib/auth-cookies.ts`). Ne kopirati stare tokene preko JavaScripta niti logovati sesije. Sama promjena formata ne opoziva već izdate backend tokene; eventualno opozivanje je zasebna operativna/security odluka. Potvrditi put prijave, logout, refresh i eventualne povratke iz Monri plaćanja na stagingu prije produkcije. Mobilni klijent i njegovo spremanje sesije nisu mijenjani; očekuje se da nije pogođen, ali je obavezna post-cutover produkcijska mobile smoke potvrda.

**Predložena obavijest korisnicima:**

> Unaprijedili smo web stranicu FK Gračanica. Zbog sigurnijeg načina prijave, molimo da se ponovo prijavite na web stranici. Vaš račun i podaci ostaju nepromijenjeni. Mobilna aplikacija nastavlja raditi kao i dosad. Ako imate poteškoća s prijavom ili uplatom, kontaktirajte klub.

Objaviti prije cutovera i na stranici prijave u dogovorenom komunikacijskom kanalu; ne obećavati bezuslovni rad mobilne aplikacije prije produkcijskog smoke testa.

### Stabilizacija: jezik u dijeljenom ISR shellu (otvoreno za odobrenje)

Root layout trenutno ne čita `fk_lang`: globalni shell se serverom inicijalno renderuje na bosanskom radi zajedničkog ISR HTML-a; nakon hidratacije `PublicLanguageProvider` čita Viteov `fk_lang` iz localStorage (prioritet), zatim cookie, i ažurira `html.lang`. Dinamičke rute i CMS sadržaj koji eksplicitno čitaju cookie mogu odabrati jezik serverom. To **nije** dokaz da cookie mijenja početni serverski shell, niti potpuno ispunjava raniju tvrdnju o prvom server renderu. Personalizovan root HTML prema cookieju i jedan zajednički, nevaryirani ISR HTML nisu istovremeno mogući; moguća alternativa su jezični URL-ovi/cache varijante ili dinamički shell, uz zasebnu odluku i dokaz sigurnog cachea. Ovdje se ne donosi nova vlasnička odluka niti se tvrdi da su jezični E2E testovi zeleni. Vidjeti `design/PARITY-GAPS.md`.
