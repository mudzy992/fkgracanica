# Vite → Next.js potpuni cutover: živ plan i gateovi

**Status: NIJE spremno za uklanjanje Vitea.** Ovo je aktivan, fazni cutover plan; `frontend/`, Vite, njegov server i produkcijski deploy ostaju aktivni dok svi gateovi ispod ne budu dokazano završeni. Migracija admin modula sama po sebi nije zamjena cijelog Vite frontenda.

## Dokazano trenutno stanje

- Root npm workspace još sadrži `frontend` i `frontend-next`; root `build` još gradi `frontend`, a `dev:frontend` pokreće Vite.
- `frontend/Dockerfile` proizvodi `frontend/dist`, zatim pokreće `frontend/server/og-server.mjs`; `docker-compose.yml` i dalje deploya taj image.
- CI još izvršava Vite coverage/browser testove; Next build i integracijski testovi postoje paralelno.
- `frontend-next` ima Next App Router rute, ali prisustvo rute nije dokaz potpune UX, SEO, pristupačnosti ili backend-feature paritete.
- Vite server radi crawler-specific SEO injection preko `/seo/share`; to ponašanje još nije dokazano ekvivalentno Next metadata/SSR-u.
- Vite uključuje PWA manifest, `sw.js`, offline stranicu i instalacijski banner. Next trenutno nema `public/` PWA assete niti dokazanu service-worker/offline paritetu.
- Vite `PublicLayout` koristi CMS meni, javne postavke/logotip, dinamički favicon, module flags, public-visit tracking, auth CTA, BS/EN switcher i footer. Next `PublicShell` je pojednostavljena fiksna navigacija; paritet ovih integracija još nije završen.
- Vite home i CMS koriste stvarne widget renderere. Next home/dinamička CMS stranica trenutno imaju pojednostavljeni prikaz, a ne punu Vite widget render logiku.

## Route inventar / kompatibilnost

`test/route-parity.test.mjs` je ručno revidiran inventar sadašnjih React Router putanja: **27 javnih + 43 admin route-patterna**. Test zahtijeva da svaki pattern postoji direktno u Nextu ili ima kompatibilni redirect, i da svako odredište postoji. Redirecti su privremeni HTTP 307 (`permanent: false`) tokom migracije.

Lista izvora i odredišta je u `lib/legacy-route-redirects.mjs`; Next ih instalira iz `next.config.mjs`. Tab-query aliasi (`contact`, `newsletter`, Hall of Fame, muzej, roles) moraju otvoriti odgovarajući tab, ne samo zajedničku stranicu.

**Ograničenje inventara:** broj pokriva definicije iz trenutna dva React Router route fajla; ne obuhvata linkove konstruisane runtime-om, CMS linkove, vanjske deep-linkove, query-state ugovore ni ponašanja pojedinačnih stranica. To se mora dodatno auditirati prije cutovera.

## Faze i gateovi

### 0. Inventar i kompatibilnost ruta — u toku
- [x] Popisati statičke javne i admin route pattern-e.
- [x] Dodati redirecte za engleske legacy admin putanje i root `/hall-of-fame`.
- [x] Automatski provjeriti da svaki popisani pattern ima Next page ili postojeći cilj redirecta.
- [ ] Provjeriti redirecte i query/tab state kroz stvarni Next HTTP server, ne samo konfiguracijski unit test.
- [ ] Pretražiti `frontend/src` za runtime `navigate`, `Link`, CMS/DB putanje i deep-linkove koji nisu u route deklaracijama.
- [ ] Revidirati 404, trailing slash, URL encoding, query string, hash i browser back/forward ponašanje.

### 1. Zajednički shell i platforma — nije završeno
- [ ] Prenijeti CMS-driven navigaciju, fallback navigaciju i module-flag filtriranje.
- [ ] Prenijeti javne postavke kluba, crest/logo, dinamički favicon, tagline i footer.
- [ ] Prenijeti public visit analytics/tracking i javni auth/account CTA.
- [ ] Prenijeti BS/EN lokalizaciju, izbor jezika i odgovarajući `<html lang>`.
- [ ] Uskladiti theme/settings ponašanje, query defaults, globalne poruke/greške, toast i unsaved-navigation zaštitu.
- [ ] Provjeriti skip links, focus management, mobilni meni, reduced motion, keyboard i responsive parity.

### 2. Javni sadržaj i commerce — nije završeno
- [ ] Home page stvarni CMS widget renderer, widget redoslijed/config/feature flags i mobile/desktop varijante.
- [ ] CMS dinamičke stranice: stvarni renderer, SEO meta, preview i menu/hijerarhija.
- [ ] Vijesti: filteri, kategorije, paginacija, search, share metadata i pun sadržaj članka.
- [ ] Galerije: listing/detail, slike, paginacija, lightbox i dostupnost.
- [ ] Klub/tim/igrači: roster, profili, statistike, forma, slike i historija.
- [ ] Liga/takmičenja/match center/live: tabele, sezone, detalji, događaji, websocket/realtime, reconnect i error states.
- [ ] Sponzori/trofeji/historija/Hall of Fame/muzej: sadržaj, filteri, linkovi i module flags.
- [ ] Kontakt, newsletter, search, app-download i sve forme: validacije, uspjeh/neuspjeh i anti-spam.
- [ ] Članstvo/account, ulaznice, shop/loyalty/cart/checkout, payment return i Monri bridge — svaki autorizacijski, payment i idempotency tok.

### 3. Admin feature parity — djelimično migrirano, audit otvoren
- [x] Postoje Next implementacije za većinu trenutno prikazanih admin linkova; module migracije/testovi su u njihovim migration dokumentima.
- [ ] Za svaku legacy admin stranicu uporediti sva polja, akcije, status transitions, error/loading/empty states, dozvole i API pozive.
- [ ] Migrirati ili ukloniti svjesno svaki legacy route/feature koji nema ekvivalent; posebno email log, media upload variants, CMS live preview/widget forms, role-specific dashboards i edge actions.
- [ ] Potvrditi da `app-releases.manage`, RBAC, upload, contact/newsletter, membership/ticketing/finance/live i audit imaju end-to-end parity.
- [ ] Ostaviti neimplementirane admin linkove sakrivene; ne izmišljati backend operacije (npr. Loyalty nema odgovarajući admin CRUD API u trenutnom legacy routeru).

### 4. SEO, PWA i asseti — nije završeno
- [ ] Prenijeti `manifest.json`, ikone, `sw.js`, offline shell, update flow i PWA install/dismiss ponašanje.
- [ ] Provjeriti cache strategije da admin, auth, personalized i payment odgovori nikad ne budu cacheirani u SW-u.
- [ ] Zamijeniti crawler meta server dokazanim Next `generateMetadata`/SSR za sve dijeljene javne stranice.
- [ ] Prenijeti robots/noindex, canonical, OG/Twitter image, locale, sitemap, robots.txt i status code ponašanje.
- [ ] Provjeriti favicon/theme-color i sve lokalne fontove/slike/static fajlove.

### 5. Deployment/CI cutover — nije započeto
- [ ] Napraviti `frontend-next/Dockerfile` sa Next standalone output, non-root, healthcheck, signal handling i backend proxy env-ima.
- [ ] Prebaciti Compose/Coolify frontend service, healthcheck, ingress/origin settings, realtime proxy, upload limits i env vars na Next runtime.
- [ ] Prebaciti root `dev`, `build`, `start`, CI lint/typecheck/build, tests, browser/fullstack projects, coverage i release artifacte na Next.
- [ ] Revidirati frontend-only deployment docs, rollback plan, cache/CDN/headers, observability i backup behavior.
- [ ] Izvesti staging smoke + desktop/mobile fullstack Playwright i security/permission checks prije promjene produkcijskog targeta.
- [ ] Uvesti mjerljiv rollback na prethodni Vite image i zadržati ga do perioda stabilnosti.

### 6. Uklanjanje Vitea — blokirano dok faze 0–5 nisu potpisane
- [ ] Ukloniti `frontend` iz npm workspaces tek nakon što nema production/dev/CI/deploy potrošača.
- [ ] Ukloniti Vite/plugin/deps, `VITE_*` vars, legacy Dockerfile/server/config, React Router entry i samo one frontend fajlove koji su dokazano preneseni.
- [ ] Regenerisati root lockfile i uraditi čist install u CI/containeru; skenirati repozitorij za `vite`, `VITE_`, `frontend/dist`, `og-server`, React Router i stare image reference.
- [ ] Zadnji gate: `npm ci`, kompletan check/test matrix, production Docker build/start/smoke, SEO/PWA/payment/upload/security suite i potvrda da deploy ne treba legacy artefakte.

## Pravilo za brisanje

Ni jedan Vite dependency, workspace, Docker servis, server, public asset ili feature se ne briše samo zato što postoji Next ruta. Brisanje počinje tek uz dokaz paritete i nakon prebacivanja stvarnog build/deploy/CI toka.
