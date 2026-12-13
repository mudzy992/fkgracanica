# Završni izvještaj — djelimičan, nije odobrenje cutovera

Kodna referenca `f32b8fb9`. [PROGRESS.md](PROGRESS.md) sadrži starije izmjerene vizualne vrijednosti, ne mjerenje ovog vrha. Ručno pokrenut [vizual 49132523180](https://github.com/mudzy992/fkgracanica/actions/runs/49132523180) je bio u toku pri pisanju. Postojeći `compare.mjs` nema sve tražene rute niti po defaultu autentificirana stanja; ovaj run se ne smije nazvati punim. Nove vrijednosti nisu izmišljene. Artefakt, ako nastane, dostupan je na stranici runa; nije potvrđen.

## CI i E2E — tekstualne GitHub anotacije

CI 49101862618: `Next.js auth/BFF integracijski smoke test` pao; log pristup EOF, tačna asercija i uzrok nepoznati. Ne može se klasificirati kao nova regresija. Ostali poslovi uspješni. E2E 49101862615: 40 prošlo, djelimična tekstualna anotacija liste padova; 58 chunks izvještaja ne objavljuju se kao anotacije, puni log EOF. Zbog odsječenog sažetka broj palih/flaky i poređenje s baseline 58/5/0 nisu pouzdani. Anotacija izričito navodi sljedeće padove, ali ne njihove asercije; novi/poznat znači prepoznat test, ne potvrđen uzrok.

| Test | NOV/poznat | Uzrok |
|---|---|---|
| Membership Monri checkout, ticketing Monri checkout | nepoznato | tačna asercija nedostupna |
| showcase gate unresolved i shell flags desktop/mobile | poznat 49046269024 i raniji | nepoznat; bez asercije nije dokazano da ga je uveo ovaj rad |
| resource not found bs/en | nepoznato | nepoznat; lokalni mock 7 realnih 404 prolazio ranije |
| overflow 1280 desktop | prethodno overflow 375 48999419439, isto nije potvrđeno | nepoznat element i uzrok |
| axe desktop/mobile | poznat 49001257992 | tačan nalaz nedostupan |
| RBAC komentator i redar | nepoznato | nepoznat |
| language početni cookie i izbor desktop/mobile premium | nepoznato | nepoznat |
| hydration UTC/Sarajevo | poznat 49001257992; trenutni status nepoznat | detalji nedostupni, ne tvrdi se popravka |

Tekst je odsječen, pa ova lista nije dokaz da nema drugih padova. Bez teksta asercije ne može se odgovorno pripisati hydration/shell regresija ni ciljano popraviti; nije rađen naslijepo pokušaj. [PARITY-GAPS.md](PARITY-GAPS.md) dokumentuje otvorene rizike.

## Lokalni produkcijski HTTP inventar

`npm ci --legacy-peer-deps` i `npm run build --workspace frontend-next` uspješni; produkcijski standalone server uz **postojeći ograničeni HTTP mock**, ne puni stvarni seed (Docker nedostupan). Veličina je broj bajtova HTML odgovora uključujući Next Flight, ne dokaz nepraznog vidljivog sadržaja. Dinamički ID-jevi su mock fixture. `/vijesti` i `/muzej` vraćaju 500 s ovim nepotpunim mockom; nije dokazano kako se ponašaju sa stvarnim seedom. Račun 307 je očekivana zaštita gosta. Premium 404 je opažen s defaultnim flagovima, nije dokaz ispravnog uključenog stanja. Uslov „nijedna 404 ili prazna ljuska“ nije potvrđen.

| Ruta | HTTP | Bajtova | Location |
|---|---:|---:|---|
| `/` | 200 | 38690 | — |
| `/vijesti` | 500 | 12649 | — |
| `/vijesti/ok-vijest` | 200 | 47317 | — |
| `/utakmice/m-ok` | 200 | 46981 | — |
| `/live/m-ok` | 200 | 18081 | — |
| `/liga` | 200 | 40894 | — |
| `/tim` | 200 | 41002 | — |
| `/klub/fk-gracanica` | 200 | 45146 | — |
| `/igrac/p-ok` | 200 | 49543 | — |
| `/clanstvo` | 200 | 29847 | — |
| `/ulaznice` | 200 | 29879 | — |
| `/moj-racun` | 307 | 26 | /prijava?next=%2Fmoj-racun |
| `/galerija` | 200 | 47433 | — |
| `/galerija/ok-album` | 200 | 51004 | — |
| `/muzej` | 500 | 12205 | — |
| `/o-klubu` | 200 | 69106 | — |
| `/o-klubu/kuca-slavnih` | 200 | 53474 | — |
| `/sponzori` | 200 | 60138 | — |
| `/trofeji` | 200 | 58620 | — |
| `/kontakt` | 200 | 33158 | — |
| `/pretraga?q=test` | 200 | 51231 | — |
| `/aplikacija` | 200 | 40791 | — |
| `/prijava` | 200 | 15321 | — |
| `/placanje/monri` | 200 | 38421 | — |
| `/newsletter/unsubscribe` | 200 | 42060 | — |
| `/p/ok-stranica` | 200 | 37588 | — |
| `/platforma?showcase=1` | 200 | 41592 | — |
| `/premium` | 404 | 9 | — |
| `/premium/loyalty` | 404 | 9 | — |
| `/premium/shop` | 404 | 9 | — |
| `/premium/shop/cart` | 404 | 9 | — |
| `/premium/shop/checkout` | 404 | 9 | — |

## Sigurnost i granice testova

| Površina | Test / pokrivenost | Nije dokazano |
|---|---|---|
| Prijava | `test/security.test.mjs`: interni put, `//`, apsolutni URL, `javascript:`; `f0-bff-security.integration.mjs` BFF | realna browser sesija i server logovi |
| Monri | `monri-return-neutral.test.mjs`, `monri.test.mjs`, `f2-ticketing.integration.mjs`: neutralna stanja i potvrda backendom | sandbox transakcija; zamrznuti backend nema read-only status otkazano/neuspjelo; vidi [MONRI.md](MONRI.md) |
| Newsletter | `public-visit.test.mjs` ne šalje analitiku za rutu; `f3-not-found.integration.mjs` validan/nevalidan mock | Next Flight sadrži searchParams; upstream access-log redakcija neprovjerena |
| Pretraga | `f3-not-found.integration.mjs` mock/SSR, React tekst bez `dangerouslySetInnerHTML` | puni browser/axe i stvarni backend |
| CMS | `cms-renderer-http.mjs` i `f3-not-found.integration.mjs`: `script`, `javascript:`, `onerror`, pravi 404 | stvarni sadržaj i browser |
| QR | `ticket-qr-dialog.test.mjs`, `f2-ticketing.integration.mjs`: vlasnički rezultat, 403/404, bez URL/storage/log; mock | pravi backend, browser, kamera/skener i operativni IDOR |

## Staging / preview

`NEXT_PUBLIC_SITE_URL`: javni HTTPS origin; `NEXT_PUBLIC_REALTIME_URL`: javni HTTPS realtime origin; `NEXT_PUBLIC_SOCKET_IO_PATH=/backend/socket.io`; `INTERNAL_API_URL`: interna adresa API-ja sa `/api/v1`. Vrijednosti ovise o stvarnoj konfiguraciji i nisu provjerene. Bez tajni u javnim varijablama. Nisu provjereni kamera/QR skeniranje, Monri sandbox plaćanje, stvarni Coolify/proxy/logovi, staging, browser/axe/overflow za sve rute, realna sesija i puni vizual na 375/768/1280. Bez GO nema deploy/cutovera.

## Zaštićeni diff

`git diff d3f9013b -- package-lock.json backend/ mobile/` = 0 bajtova na `f32b8fb9`.

## Commitovi od baze faze do kodnog vrha

```text
c1f4dda docs: correct production rollback reference and cutover guard
ad6d5f3 ci: enforce frozen API and socket contracts
56b8ada WIP: preserve initial workspace removal attempt
f62fad7 chore: prepare pinned workspace lockfile candidate
84393f2 ci: compare clean lockfile installations
1c98eda ci: expose lockfile comparison in check annotations
b962a60 ci: consolidate installation evidence annotations
f2d893d chore: pin production dependencies for equivalence
9adc8fa chore: restore shared workspace lock and remove equivalence experiment
4f60fcb chore: decouple Next lint configuration from Vite source
cfb9948 test: preserve Vite parity inventories as static fixtures
554951a chore: remove Vite application while retaining workspace manifest
81876f9 chore: route root web scripts to Next workspace
f31b4a9 infra: route Next frontend through restricted gateway
918bde2 ci: replace Vite jobs with Next and image build gates
cbba9a5 chore: update active build and safety scripts for Next
f87a39e docs: record Next-only branch and production rollback
bb5f4d6 fix: restore checkout and Node setup in CI build job
2af9eeb docs: record Next-only full CI evidence [skip ci]
441a1bb ci: report Next dependency audit and validate compose config
ef7f698 chore: align deploy helpers with Next gateway
334ab63 docs: triage full E2E failures and enumerate CI gaps
067bc5b docs: specify Coolify gateway and staging verification
83a6d73 fix: validate Compose network membership without truthiness
caefcef docs: record latest full JSON and compose CI evidence [skip ci]
386c403 fix: route production ingress through Coolify backend prefix
a819597 fix: verify prefixed E2E handshake and align runbook routes
882de89 docs: record full ingress E2E results and open regression [skip ci]
d9f9df7 fix: use configured realtime transport in live desk
6cf4b43 docs: record realtime regression fix and full E2E evidence [skip ci]
14620e0 fix: avoid caching unavailable public data at build time
4e62814 fix: redirect legacy match listing to league
fd83ad1 fix: surface public server data failures safely
68e78fb fix: preserve missing club semantics and expose safe diagnostics
f91a1c3 fix: use standings contract and handle empty club response
1d936d7 fix: handle empty successful missing-club response
0e8bad6 fix: preserve missing player handling for empty responses
9c46311 docs: document public render diagnosis and E2E evidence [skip ci]
099f0c9 Restore admin command palette by default
c5b05ca Inventory public visual parity and block unproven CI promotion
ba0cc86 Correct Q2: default public theme to Vite dark
ca3443b Add report-only visual comparison against isolated Vite tag
744a5ca Verify both Q2 flag variants and their CSP hashes
35ce135 Expose visual measurements in CI annotations
69f8c5f Publish visual runner failure diagnostics and await Vite server
d9e7a52 Fix isolated Vite server root path and readiness check
fc2dca9 Mask dynamic clock and status labels and publish complete visual results
eb13375 Report visual geometry, landmarks and antialiased pixel metrics
ca1167f Make visual JSON readable in bounded CI annotations
a4d0b55 Port public layout header and footer from Vite
dd82033 Bound public layout fetches and diagnose visual navigation stalls
cafbdc9 Preserve Escape navigation and original footer CTA copy
97ae210 Match visual landmarks by semantic identity and scope layout
2afbfac Match public menu accessible name to Vite
1f3f1f0 Use Vite typefaces in the public shell only
286ce63 Preserve public shell behavior with absent Android release
014190c Preserve existing English footer links in public shell
0f9dfe4 Assert contact page heading without confusing footer heading
a2af7f6 Record unaccepted public visual measurements [skip ci]
fb3e4c0 docs: define public page order and shell contract [skip ci]
6fe0341 docs: record approved shell decisions and review gates [skip ci]
ce3feca fix: align initial shell navigation labels and favicon
4985c50 fix: begin Vite shell navigation and translation parity
d320085 fix: retain successful shell data on request failures
4354909 fix: improve public dialog focus and account translations
45697e6 test: cover public visit session and visitor identity
265b4f4 test: tighten visual repeatability capture controls
2af19a3 test: report E2E failures with browser diagnostics
ddaccb9 test: print three-run visual determinism metrics
153455a docs: define visual noise based review criteria
4b49f65 feat: apply public showcase gate before shell
c88c9db fix: preserve server rendered content while gate hydrates
ff5c7ac docs: prepare partial shell review and align translations
424ff1a test: add public shell interaction captures and gate checks
02d3d32 fix: preserve server output while showcase gate loads
1451ad9 docs: update shell review with latest captures [skip ci]
7b13e53 test: assert Vite CMS label persists across language change
e0ba5f3 fix: share shell module flags and avoid navigation refetch storms
59277f9 docs: classify package one E2E failures
d57492b fix: retain gated content tree and preserve Vite CMS labels
6a6a5d0 docs: record E2E rerun and updated shell screenshots [skip ci]
63b7ac9 test: detect duplicate public main landmarks across matrix
8255a9b Revert "test: detect duplicate public main landmarks across matrix"
4003441 test: guard public shell against nested main landmarks
48d0c9b fix: keep one main landmark in public shell
7de8b39 measure: count Vite and Next requests at backend boundary
0298f39 measure: run boundary counter in existing visual workflow
0db238b measure: report unavailable counts if setup fails
1c93cef test: measure browser API requests for Vite and Next
12e6556 test: reproduce shared server IP throttling on public pages
1789d58 fix: forward client IP for request-rendered public data
2676338 test: expose repeated public backend requests on page renders
0913769 fix: cache validated anonymous public responses with stale fallback
43d5a3f test: run public throttle integration after production build
6d85a88 fix: handle public live and showcase upstream throttling
ec34d79 fix: forward client IP for dynamic SEO requests
810c6c1 docs: establish continuous public parity work queue
ec15f5e fix: exclude live and unknown endpoints from public cache
ff399e4 test: assert shell main rather than nested page mains
ae2a794 assets: restore Vite static assets and document inventory
84a4498 port: add Vite CMS page section wrappers and dividers
e8dcb2f port: reproduce Vite hero background, crest and content
7b76faf port: add Vite hero upcoming match and last result dock
462afaf port: match Vite home news widget section and ordering
f8b3e29 docs: preserve public pages master prompt and next segment
f939285 port: omit deprecated Vite match widgets from CMS
c961435 test: add hero data endpoints to CMS SSR smoke fixture
c840e8b port: restore Vite club documentary CTA widget
625d663 port: restore Vite featured players widget
c44cb3c port: restore Vite league table home widget
176b73f port: restore Vite gallery home widget layout
6fc2e47 port: restore Vite home sponsors widget
8da1db6 port: restore Vite shared club actions widget
300d6e1 port: restore Vite home trophies showcase
9a9a118 port: restore Vite rich and custom HTML widgets safely
c452039 port: restore Vite CMS call to action band
f436ac0 port: restore Vite museum cinematic hero
1fe2aa3 port: restore museum exhibit filters and cards
cf14396 port: restore Vite contact cinematic hero
eb43057 port: restore Vite contact details and form
7a002d1 port: restore Vite hall of fame cinematic hero
a6b0101 port: restore hall of fame cards and legend dialog
dbdf7b9 port: restore Vite news feed card presentation
877b0e7 port: align home news category and hero date behavior
469c061 Port news list hero and document Vite contract
b522089 Align news list filtering layout and states
c757ce2 Port news article hero and content
21b2b18 Port article gallery and related content
51fc9c6 Port article comments and fixed timezone dates
696e895 Port match score hero and document match contract
ad437e9 Align match center toolbar with Vite
f73439f Align match lineups statistics and events
9f88979 Align match highlights related news and report approval
84b59c0 Port live prematch hero and countdown
1172d68 Port prematch sponsor marquees
1610736 Align prematch formation pitch and squad loading
b50b4b3 Align prematch audio unavailable state
e59685f Align live broadcast and halftime branch
c3f8119 Recover unpushed live and league migration segments
b05a6a8 Port league player leaders and rank movements
5ee593d Port first team cinematic hero
bbc9869 Port team season selection and statistics
cc11281 Port first team formation pitch
89f9a20 Port team roster and scorers spotlight
f100914 Port club cinematic hero
6c9c7f1 Port club stadium squad and season stats
05df2dd Fix league recovery fixture and stabilize match metadata time
6526957 Avoid render-time clock in league match selection
22e0239 Port club competition rounds and standings
c5f599c Port player public cinematic hero
b2c2ced Port player biography statistics and match history
ad06925 Port membership guest hero
ca33ff3 Port membership account and guest form layout
336bce1 Harden membership and ticket session return handling
07c2471 Port account profile and live notification controls
3969fa0 Port member account overview strip
b5cc0eb Add account ticket tab through existing BFF
27826d6 Port membership digital card and offline export
f2e0ff9 Load ticket QR in ephemeral owner-checked dialog
1a01bc5 Include ported routes in visual parity measurement
a0b0088 Measure remaining routes before unstable club profile
bf8ef8b Align measured public pages with Vite [skip ci]
95db8ed Record targeted visual parity verification [skip ci]
fd06e7e Seed visual fixtures and configure member comparisons [skip ci]
090dc49 Port gallery list hero and bento
fdc6785 Port gallery detail hero and photo bento
3d75d6a Port gallery album lightbox interactions
8a4767a Port club story cold open
327a165 Port club story chapters and era navigation
5c8ce2f Fix story SSR sanitization assertion for flight data
ab2013a Port club story coda and heritage links
b23f085 Port sponsors cinematic hero
62fd44f Port sponsor tier cards and layouts
9c50bc1 Port trophies cinematic hero
6e7fa5b Port featured trophy and trophy collection
53b36df Port search page hero and query form
95abba7 Port search facets results and pagination
fea78af Port android download hero and release
682ab95 Record app release verification and next segment
793c492 Port Android installation guide illustrations
79370de Port standalone login layout and secure redirect
2aba0b8 Port Monri bridge and avoid unverified cancellation claims
7a39085 Port newsletter unsubscribe and suppress token analytics
d20ab37 Align CMS page renderer and verify safe HTML
6efb146 Preserve hidden SSR content in showcase gate
e3043b8 Align showcase chrome navigation and favicon
243592c Port showcase hero and device previews
8efb1b0 Port showcase surfaces and fan journey
b398b46 Port showcase catalog mobile and roles
f32b8fb Align showcase contact and newsletter section
```
