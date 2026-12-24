# AGENT.md — FK Gračanica Arena (izvor istine za AI agente)

**Ažurirano:** 2026-11-29 | **Status:** [`docs/migration/STATUS.md`](docs/migration/STATUS.md) | **Plan:** [`docs/migration/02-IMPLEMENTATION-PLAN.md`](docs/migration/02-IMPLEMENTATION-PLAN.md)

---

## 1. Misija i status inicijative

Jedina aktivna inicijativa u repozitoriju:
1. Potpuna migracija weba sa nekadašnjeg Vite frontenda (kod uklonjen s ove grane) na Next.js 16 (`frontend-next/` — App Router, RSC, caching/ISR, metadata/SEO, `next/image`, `next/font`, loading/error/not-found granice, security headeri, performanse, a11y, produkcijski deployment).
2. Refaktor svih **6 dashboarda po ulogama** (`Administrator`, `Moderator`, `Writer`, `Komentator`, `Redar`, `Član`) uz čist RBAC.
3. Unapređenje weba isključivo unutar ciljeva (1) i (2).

Trenutna faza, zadnji završeni zadatak, sljedeći zadatak i blokeri uvijek žive u [`docs/migration/STATUS.md`](docs/migration/STATUS.md).

## 2. Scope IN / OUT (stroga zabrana širenja)

- **IN:** Vite → Next.js funkcionalni i SEO paritet, BFF sigurnost, 6 role dashboarda, testovi/E2E, Docker/CI/cutover.
- **OUT (ZABRANJENO):** širenje lokalizacije/prevoda, nove funkcionalnosti kojih nema u Vite-u (npr. širenje `/premium` shopa ili loyaltyja), **bilo kakve izmjene u `mobile/`**, refaktor `backend/` mimo §3 ispod, brisanje preostalog `frontend/package.json` prije mobile follow-upa, deploy/push bez naloga, ispisivanje tajni (`.env`, `google-services.json`, `rotate-secrets.sh`).
- **Dvosmislena uputa:** uvijek izaberi najuže tumačenje unutar ciljeva 1–3, a dvosmislenost zapiši u `08-DECISIONS-AND-OPEN-QUESTIONS.md`. Sve ideje van scopea upiši u `09-BACKLOG-OUT-OF-SCOPE.md` i vrati se planu.

## 3. Zamrznuti API ugovor — CRVENA LINIJA (produkcijska mobilna aplikacija)

Produkcijska `mobile/` aplikacija mora nastaviti raditi **bez novog builda**. U `backend/` su **ZAMRZNUTI**:
- prefiks `/api/v1`, sve postojeće rute (posebno **33 `MOBILE-CRITICAL` domena** iz `docs/migration/05-API-CONTRACT-INVENTORY.md`), HTTP metode, request/response polja i tipovi, statusni kodovi, format grešaka, JWT/refresh auth mehanizam;
- upload putanje `/api/v1/uploads/files/*` i Socket.IO `/realtime` (svih 7 mobilnih događaja);
- Prisma šema (bez destruktivnih ili response-mijenjajućih migracija).

**Obavezna procedura:** *Ako ti treba promjena API ugovora ili Prisma šeme → **ZAUSTAVI SE**, ne mijenjaj API, upiši prijedlog u [`docs/migration/06-MOBILE-IMPACT-AND-FOLLOWUP.md`](docs/migration/06-MOBILE-IMPACT-AND-FOLLOWUP.md) i nastavi s drugim zadatkom iz plana.* Aditivna backend izmjena je dopuštena samo ako je nužna, 100% unazad kompatibilna i pojedinačno odobrena.

## Produkcijske domene i realtime

Coolify: frontend `https://fkgracanica.ba101.top`, backend `https://api.fkgracanica.ba101.top`; produkcijski ingress `/backend` ne postoji. Next BUILD koristi `NEXT_PUBLIC_SITE_URL=https://fkgracanica.ba101.top`, `NEXT_PUBLIC_REALTIME_URL=https://api.fkgracanica.ba101.top/realtime`, `NEXT_PUBLIC_SOCKET_IO_PATH=/socket.io`; server koristi `INTERNAL_API_URL=http://backend:3000/api/v1`. Backend `CORS_ORIGINS` mora sadržavati frontend origin. Mobile API koristi `https://api.fkgracanica.ba101.top/api/v1` i isti backend realtime. `/api/backend/*` je zaseban Next BFF, a `/backend/socket.io` samo izolovani E2E proxy. Bez novih Traefik labela; stvarni staging/prod smoke tek treba dokazati.

## 4. Mapa repozitorija i izvor istine

- **`frontend-next/`** — ciljna Next.js 16.4.6 aplikacija (App Router, React 19, Tailwind 4, `proxy.ts`, BFF `/api/auth/*` + `/api/backend/[...path]`).
- **`frontend/`** — Vite aplikacijski kod uklonjen s ove grane; neizmijenjeni manifest ostaje radi root lockfilea i backend/mobile stabilnosti (MOB-09). Produkcijski rollback koristi `vite-prod-2026-12`.
- **`backend/`** — NestJS 11 + Prisma 7 (PostgreSQL 62 modela) + Socket.IO (`/realtime`) + BullMQ/Redis.
- **`mobile/`** — Expo 57 / React Native 0.86 (**STROGO READ-ONLY** — čitaj samo radi provjere ugovora).
- **`docs/migration/`** — **JEDINI IZVOR ISTINE** za migraciju (`STATUS.md`, `00`–`09`).
- **`AUDIT/` (`docs/audits/`), `docs/active/`, `docs/archive/`, `frontend-next/docs/`** — **ISTORIJSKI** izvori (ne vjerovati njihovim statusima; indeks u `docs/migration/09-LEGACY-DOCS-INDEX.md`).
- **`scripts/`** — standardi (`scripts/standards/*`), deploy i pomoćne skripte.

## 5. Verifikovane komande (provjereno 2026-11-29, Node v22.22.3)

```bash
# Instalacija zavisnosti (root)
npm ci --legacy-peer-deps --no-audit --no-fund

# frontend-next (sve prolazi lokalno; Playwright E2E zahtijeva instaliran Chromium)
npm --prefix frontend-next run lint
npm --prefix frontend-next run typecheck
npm --prefix frontend-next run build
npm --prefix frontend-next run test

# Next unit testovi
npm run test

# backend (61/84 Jest suita prolaze bez DB/Prisma binarnog enginea; puni e2e traži Postgres+Redis)
npm --prefix backend test -- --ci --runInBand

# Repo standardi (baseline: 6/10 prolazi, 4 zatečena pada opisana u 00-WORKSPACE-SETUP.md)
npm run check:all
```

## 6. Protokol rada (za sve „GO“ faze)

Radi samostalno unutar odobrene faze (`GO + ID faze`, npr. `GO F0`). Ne počinji implementaciju bez komande `GO`.
**Petlja izvršavanja:**
1. Pročitaj `AGENT.md` + `docs/migration/STATUS.md`.
2. Uzmi **SLJEDEĆI** zadatak iz `02-IMPLEMENTATION-PLAN.md` (samo jedan zadatak odjednom, bez preskakanja).
3. Implementiraj najmanju cjelovitu izmjenu.
4. Pokreni `lint` + `typecheck` + relevantne testove + `build`.
5. Uradi **mobile-safety provjeru** (`git diff --stat backend/ mobile/` i ugovorna provjera).
6. Ažuriraj matrice (`03`/`04`/`05`), plan (`02`) i `STATUS.md`.
7. Napravi lokalni commit (**1 zadatak = 1 commit**, jasna poruka s ID-em zadatka, bez push-a) → pređi na sljedeći zadatak.

## 7. Definicija „gotovo“ za zadatak

Zadatak je gotov **samo ako**: kriterij prihvatanja je ispunjen **s dokazom**, testovi su pokrenuti i prošli (ili je razlog nemogućnosti dokumentovan), API ugovor i `mobile/` su netaknuti, matrice i `STATUS.md` su ažurirani, a lokalni commit je napravljen. U suprotnom je `IMPLEMENTIRANO (neverifikovano)`.

## 8. Pravila istinitosti i status vokabular

- Nikad ne vjeruj starim dokumentima bez provjere koda. Svaka tvrdnja zahtijeva dokaz (putanja fajla/linija, izlaz komande ili test).
- Zabranjeno pogađanje procenta „iz glave“ — procenat se računa isključivo formulom iz `docs/migration/03-ROUTE-PARITY-MATRIX.md`.
- **Jedini dozvoljeni statusi:** `NIJE POČETO` | `U TOKU` | `IMPLEMENTIRANO (neverifikovano)` | `VERIFIKOVANO (mock)` | `VERIFIKOVANO (staging/E2E)`.
- **Strogi %** računa **ISKLJUČIVO** `VERIFIKOVANO (staging/E2E) / ukupno` (vidi `ADR-07` u `docs/migration/08-DECISIONS-AND-OPEN-QUESTIONS.md`). `VERIFIKOVANO (mock)` se prati odvojeno i transparentno.
- „Prolazi lint/typecheck/build“ **NIJE** verifikacija funkcionalnog pariteta.

## 9. Stop-uslovi (kada SMIJEŠ pitati korisnika)

Smiješ zastati i pitati korisnika **SAMO** ako:
(a) rješenje zahtijeva promjenu API ugovora ili Prisma šeme,
(b) radnja je destruktivna, nepovratna ili dotiče produkciju,
(c) trebaju tajne/pristup koje nemaš,
(d) postoje dvije arhitektonski različite opcije bez jasnog pobjednika koje bitno utiču na ostatak plana.
Formuliši kratko pitanje s preporukom u `08-DECISIONS-AND-OPEN-QUESTIONS.md` i **nastavi s drugim nezavisnim zadatkom**. Sve ostalo odlučuješ sam i zapisuješ u `08-DECISIONS-AND-OPEN-QUESTIONS.md`.

## 10. Početak i kraj svake sesije

- **Početak:** pročitaj `AGENT.md` → `docs/migration/STATUS.md` → sljedeći zadatak u `docs/migration/02-IMPLEMENTATION-PLAN.md`.
- **Kraj:** ažuriraj `docs/migration/STATUS.md` (datum, zadnji završeni zadatak, sljedeći zadatak, blokeri, matrice).

## 11. Konvencije za Next.js kod (uključujući responsive pravila)

- **Čitljivost:** cilj ≤200–300 linija po fajlu (konfig/tabele ≤400) kao **smjernica** — **strogo zabranjen code-golfing** (sabijanje koda u ultra-duge linije) i nikad ne zaustavljaj rad niti radi refaktor van scopea zbog broja linija.
- **Responzivnost (testirati 375 / 768 / 1280 px):** 0 horizontalnog overflowa (`scrollWidth <= innerWidth` osim eksplicitnih `overflow-x-auto` tabela), touch targeti ≥44×44px (≥48px za Komentator/Redar), `min-w-0` + `truncate`/`line-clamp-2`, bez bijelog kvadrata iza PNG grbova (`object-contain`), teren/formacija čuva proporcije (`aspect-[3/4]` mobile, `aspect-[4/3]` desktop), nikakvi dev artefakti (`P-DASH-*`, `JSON.stringify`, sirova imena dozvola) u UI-ju.
- **Next 16 & BFF obrasci:** Next 16 koristi `proxy.ts` (ne `middleware.ts`); tokeni isključivo u `httpOnly` kolačićima (`fk_access_token` + `fk_refresh_token`); BFF mora prosljeđivati `X-Forwarded-For`, baferovati body za 401 refresh retry, blokirati raw `/auth/login|refresh` u generičkom proxyju, keširati `/uploads/files/*` i nikad ne izlagati `INTERNAL_API_URL` (`http://backend:3000`) u browseru; javne rute ne smiju zvati root `cookies()` koji gasi ISR; obavezni `notFound()`, `loading.tsx`, `error.tsx`, `next/image`, `next/font` i strogi sanitizer za CMS HTML/YouTube `iframe`.
- **Dokumenti u `docs/migration/`:** `STATUS.md`, `00-WORKSPACE-SETUP.md`, `01-FINDINGS.md`, `02-IMPLEMENTATION-PLAN.md`, `03-ROUTE-PARITY-MATRIX.md`, `04-ROLE-PERMISSION-MATRIX.md`, `05-API-CONTRACT-INVENTORY.md`, `06-MOBILE-IMPACT-AND-FOLLOWUP.md`, `07-CUTOVER-AND-ROLLBACK.md`, `08-DECISIONS-AND-OPEN-QUESTIONS.md`, `09-BACKLOG-OUT-OF-SCOPE.md`, `09-LEGACY-DOCS-INDEX.md`.

Za javne stranice slijedi docs/migration/design/MASTER-PROMPT.md i docs/migration/design/PROGRESS.md.
