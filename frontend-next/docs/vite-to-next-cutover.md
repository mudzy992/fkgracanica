# Vite → Next.js potpuni cutover: živ plan i gateovi

**Status: NIJE spremno za uklanjanje Vitea.** Ovo je aktivan, fazni cutover plan; `frontend/`, Vite, njegov server i produkcijski deploy ostaju aktivni dok svi gateovi ispod ne budu dokazano završeni. Migracija admin modula sama po sebi nije zamjena cijelog Vite frontenda.

## Dokazano trenutno stanje

- Root npm workspace još sadrži `frontend` i `frontend-next`; root `build` još gradi `frontend`, a `dev:frontend` pokreće Vite.
- `frontend/Dockerfile` proizvodi `frontend/dist`, zatim pokreće `frontend/server/og-server.mjs`; `docker-compose.yml` i dalje deploya taj image.
- CI još izvršava Vite coverage/browser testove; Next build i integracijski testovi postoje paralelno.
- `frontend-next` ima Next App Router rute, ali prisustvo rute nije dokaz potpune UX, SEO, pristupačnosti ili backend-feature paritete.
- Vite server radi crawler-specific SEO injection preko `/seo/share`; Next CMS home i `/p/[slug]` imaju dinamičke metadata i SSR, ali ponašanje svih dijeljenih ruta još nije ekvivalentno dokazano.
- Next prenosi manifest, service worker i offline shell; testirana je politika network-only navigacije i bez cacheiranja privatnog/API sadržaja. Stvarni offline/update parity još traži Playwright provjeru.
- Next `PublicShell` koristi CMS-driven navigaciju, javne postavke/logo, dinamički favicon, module flags, visit tracking, footer i auth CTA/account meni. Persistirani BS/EN izbor (`fk_lang`) i usklađivanje `<html lang>` su preneseni; SSR početni jezik se čita iz cookieja kako bi shell i `<PublicText>` imali isti jezik prije hidratacije. HTTP smoke potvrđuje CMS home/page SEO i preveden SSR sadržaj; potpuna lokalizacija sadržaja i browser provjera još nisu završeni.
- Next home i `/p/[slug]` SSR-uju deklarisane CMS widgete po registry/configu. News `featured` i galerija `single`/lightbox su pokriveni SSR HTTP fixture-om; kompletan browser/UI i svih konfiguracija parity ostaje otvoren.

## Route inventar / kompatibilnost

`test/route-parity.test.mjs` je ručno revidiran inventar sadašnjih React Router putanja: **27 javnih + 43 admin route-patterna**. Test zahtijeva da svaki pattern postoji direktno u Nextu ili ima kompatibilni redirect, i da svako odredište postoji. Redirecti su privremeni HTTP 307 (`permanent: false`) tokom migracije.

Lista izvora i odredišta je u `lib/legacy-route-redirects.mjs`; Next ih instalira iz `next.config.mjs`. Tab-query aliasi (`contact`, `newsletter`, Hall of Fame, muzej, roles) moraju otvoriti odgovarajući tab, ne samo zajedničku stranicu.

**Ograničenje inventara:** broj pokriva definicije iz trenutna dva React Router route fajla; ne obuhvata linkove konstruisane runtime-om, CMS linkove, vanjske deep-linkove, query-state ugovore ni ponašanja pojedinačnih stranica. To se mora dodatno auditirati prije cutovera.

## Faze i gateovi

### 0. Inventar i kompatibilnost ruta — u toku
- [x] Popisati statičke javne i admin route pattern-e.
- [x] Dodati redirecte za engleske legacy admin putanje i root `/hall-of-fame`.
- [x] Automatski provjeriti da svaki popisani pattern ima Next page ili postojeći cilj redirecta.
- [x] HTTP smoke nad standalone Next runtimeom potvrđuje privremeni 307 i destinaciju za svih 34 compatibility redirecta, uključujući generisane tab-query destinacije; provjera aplikacijskog otvaranja konkretnog taba ostaje u query-state gateu ispod.
- [ ] Browser E2E nad prijavljenim korisnicima još treba potvrditi da query/tab aliasi za role, kontakt/newsletter i Hall of Fame/muzej otvaraju odgovarajući dozvoljeni tab; source-contract test trenutno provjerava vezu između redirecta i query-potrošača. Očuvanje relevantnih ulaznih query parametara ostaje otvoreno.
- [ ] Pretražiti `frontend/src` za runtime `navigate`, `Link`, CMS/DB putanje i deep-linkove koji nisu u route deklaracijama.
- [ ] Revidirati 404, trailing slash, URL encoding, query string, hash i browser back/forward ponašanje.

### 1. Zajednički shell i platforma — djelimično završeno
- [x] CMS-driven navigacija sa fallback stavkama i filtriranjem po module flags; detalji i unit testovi u `lib/public-site.ts`.
- [x] Javne postavke kluba za ime, crest/logo, dinamički favicon i tagline; CMS footer-about tekst i modulno filtrirane footer poveznice.
- [x] Public visit tracking sa legacy visitor/session ključeva.
- [x] Javni sign-in CTA i signed-in korisnički meni sa računom, staff/admin ulazom i logoutom kroz httpOnly BFF sesiju.
- [x] Prenijeti BS/EN izbor uz legacy `fk_lang` preference; izbor ažurira `<html lang>` i sinhronizira promjene iz drugih tabova.
- [ ] Dovršiti lokalizaciju javnih stranica i preostalog dinamičkog sadržaja. Fiksni UI/fallback copy je lokalizovan na `/`, `/o-klubu`, `/kontakt`, `/vijesti`, `/galerija`, `/o-klubu/kuca-slavnih`, `/tim`, `/klub/[slug]`, `/igrac/[id]`, `/liga`, `/utakmice/[id]`, `/live/[id]`, `/aplikacija`, `/clanstvo`, `/muzej`, `/sponzori`, `/trofeji`, `/ulaznice`, `/pretraga`, `/prijava`, `not-found`, `/placanje/monri`, `/newsletter/unsubscribe` i premium shop/korpa/plaćanje. CMS stranice, navigacija/footer config, showcase payload i route-level static titles/descriptions sada biraju BS/EN prema `fk_lang` cookieju; schema i fallback konvencija su u `docs/cms-bilingual-content.md`. Rute s lokalizovanim metadata su per-request SSR (uklonjen `force-static` gdje je sprječavao cookie selekciju). HTTP smoke potvrđuje da standalone Next SSR odgovori s cookie-based jezikom imaju `private, no-cache, no-store` cache-control; stvarna CDN/proxy konfiguracija još nije provjerena. Otvoreno je popunjavanje EN vrijednosti u CMS-u i API entitetima, browser validacija SSR/hydrationa, završna provjera OG/canonical vrijednosti i hreflang/locale URL SEO te staging provjera proxy cache ponašanja. PWA install banner i shop demo nazivi sada prate jezik, uključujući prikaz već sačuvanih stavki korpe. `/platforma` payload koristi istu selekciju uz fallback na postojeće vrijednosti.
- [ ] Izvršiti desktop/mobile Playwright smoke za perzistenciju, promjenu `<html lang>` i hydration ponašanje (spec je dodan u `frontend-next/e2e/language.spec.ts`; čeka Chromium/CI izvršavanje).
- [ ] Uskladiti theme/settings ponašanje, query defaults, globalne poruke/greške, toast i unsaved-navigation zaštitu.
- [ ] Provjeriti skip links, focus management, mobilni meni, reduced motion, keyboard i responsive parity kroz browser testove.

### 2. Javni sadržaj i commerce — djelimično završeno
- [x] Home i `/p/[slug]` koriste SSR CMS section renderer po redoslijedu/configu; renderer pokriva sve deklarisane tipove, filtrira neobjavljene/ugašene module i koristi safe allow-list parser za rich/custom HTML.
- [x] Home i CMS stranice izvode SEO title/description/canonical iz CMS podataka; HTTP smoke test pokriva stvarni hero/news render, module filter i XSS payload.
- [ ] Browser/UI paritet za sve widget varijante i layout configs; SSR smoke pokriva news `featured` i gallery `single`/lightbox, ali ne zamjenjuje browser provjeru. CMS rich-content slike/embeds i newsletter subscribe forma još nisu preneseni.
- [ ] CMS preview/draft ponašanje i admin `Preview` integracija.
- [ ] Vijesti: filteri, kategorije, paginacija, search, share metadata i pun sadržaj članka.
- [ ] Galerije: CMS `single` foto-grid/lightbox postoji i SSR je smoke-testiran; browser dostupnost, listing/detail parity i paginacija su i dalje otvoreni.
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

### 4. SEO, PWA i asseti — djelimično; detalji u `docs/pwa-parity.md`
- [x] Prenijeti manifest, instalacijske ikone, favicon/touch icon, service worker, offline shell i install/dismiss banner u Next.
- [x] Definisati i testirati cache politiku: samo javni immutable `/_next/static/` asseti; API/auth/admin/payment i navigacijski HTML se ne cacheiraju.
- [ ] Dokazati SW update lifecycle, instalaciju i stvarni offline režim Playwright testovima na desktopu i telefonu.
- [ ] Uključiti `public/` i `.next/static/` kopiranje u finalni standalone Docker image i provjeriti stvarni Compose deployment.
- [ ] Zamijeniti crawler meta server dokazanim Next `generateMetadata`/SSR za sve dijeljene javne stranice.
- [ ] Prenijeti robots/noindex, canonical, OG/Twitter image, locale, sitemap, robots.txt i status code ponašanje.
- [ ] Potvrditi theme-color, lokalne fontove/slike/static fajlove i iOS/Android instalacijsko ponašanje.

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
