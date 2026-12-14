# Javni API ugovori — pregled izvora

Backend ostaje nepromijenjen. **DA** označava samo konkretni vanjski oblik naveden u redu, ne vizualnu ili punu runtime potvrdu. **NEPROVJERENO** znači da nisu dokazana sva polja, stanja ili ugniježđene relacije; ne znači da je nađeno nepodudaranje. Rute za članstvo/plaćanje koriste BFF; autentifikovani dio je izvan dokaza javnog SSR-a. Parametri i detalji grešaka ne prikazuju se s tajnama.

| Ruta | Endpoint (backend) | Oblik iz `backend/src` | Next očekuje | Podudara se |
|---|---|---|---|---|
| `/` | `/cms/pages/home`, widgeti: `/news/published`, `/gallery`, `/sponsors`, `/seasons`, `/statistics/standings`, `/players`, `/clubs/own` itd. | CMS page s `sections`; liste prema widget servisu; own club/null | page id/slug/title, sekcije i zasebne liste | NEPROVJERENO — svi widget/nullable scenariji nisu dokazani |
| `/klub/[slug]` | `/clubs/public/:slug` | `ClubPublicService.getBySlug`: `{club,stadium,squad,seasonStats,participations,players}`, 404 | isti envelope; validacija club id/name/slug; renderer koristi ugniježđeno | NEPROVJERENO — seeded stranica 500, čekati serverski log; ne pogađati uzrok |
| `/igrac/[id]` | `/players/:id/public`, `/players/:id`, fallback `/clubs/players/:id`, `/players/:id/matches` | profil objekat ili null/prazan 200; historija lista; fallback može 404 | profil id/firstName/lastName ili odsustvo; historija lista | NEPROVJERENO za sva profilna polja; prazan odgovor za odsutnog igrača testiran |
| `/utakmice/[id]` | `/matches/:id`, `/statistics/matches/:id/overview`, `/news/published` | `findOne`: match s relations i lineup, 404; overview objekat; news lista | id/status/klubovi, overview, news lista | NEPROVJERENO za sve relacije |
| `/live/[id]` | `/matches/:id`, realtime Socket.IO | match s relations/lineup, 404; realtime događaji | match id/status/klubovi, opcione live relacije | NEPROVJERENO za realtime payload i sva stanja |
| `/vijesti`, `/vijesti/[slug]` | `/news/published`, `/news-categories`, `/news/slug/:slug` | liste; news objekt sa `newsInclude` ili 404 | liste; id/title/slug/content za detalj | NEPROVJERENO za sve povezane entitete |
| `/liga` | `/seasons`, `/statistics/standings`, `/rounds`, `/matches` | liste sezona/edicija, tabela, kola i mečeva | liste; sezona s edicijama | NEPROVJERENO za sva polja i stanje odabranog takmičenja |
| `/galerija`, `/galerija/[slug]` | `/gallery?status=PUBLISHED`, `/gallery/slug/:slug` | `GalleryService`: lista s photos; objavljeni album s photos ili 404 | lista; id/title/slug, photos | DA za navedeni oblik; browser/runtime nije pun dokaz |
| `/tim` | `/clubs/own`, `/clubs/:id/squad`, `/clubs/:id/stats`, `/clubs/:id/participations` | club objekt ili null/prazan 200; `{formation,slots}`; stats; participations lista | club id/name ili odsustvo; slots; stats; lista | DA za odsutni own club nakon ispravke; NEPROVJERENO za ostatak |
| `/sponzori` | `/sponsors` | `SponsorService.findAll`: lista | lista | DA za vanjski oblik |
| `/trofeji` | `/trophies` | `TrophyService.findAll`: lista | lista | DA za vanjski oblik |
| `/muzej` | `/museum` | `MuseumService.findAll`: lista | lista | DA za vanjski oblik |
| `/o-klubu` | `/club-timeline`, `/clubs/own`, `/hall-of-fame` | timeline i hall liste; club objekt ili null/prazan 200 | liste i club id/name ili odsustvo | DA za navedeni vanjski oblik nakon ispravke; dubinska polja NEPROVJERENO |
| `/o-klubu/kuca-slavnih` | `/hall-of-fame` | `HallOfFameService.findAll`: lista | lista | DA za vanjski oblik |
| `/p/[slug]` | `/cms/pages/:slug` | page s filtriranim `sections` ili 404 | id/title/slug, `sections` | NEPROVJERENO za konfiguraciju svih widgeta |
| `/pretraga` | `/search?q=…&type=…&page=…` | `SearchService.globalSearch`: `{facets,...preview}` ili `{facets,type,[type],meta}` | objekat, prisutni facet ključevi su liste, opciono facets/meta | DA za vanjski oblik; pojedinačni redovi NEPROVJERENO |
| `/aplikacija` | `/public/app-releases/android/latest`, `/download` | release `{version,versionCode,apkSizeBytes,...}` ili 404; download stream | version string i apkSizeBytes number ili 404; download preko BFF | DA za opisani oblik; preuzimanje NEPROVJERENO |
| `/platforma` | `/public/showcase`, `/settings/module-flags` | showcase payload i flag map | objekt s club, modules lista; flag map | NEPROVJERENO za kompletne sections/roles i sva flag stanja |
| `/kontakt` | `/settings/public`, `POST /contact` | javni settings objekt; kontakt servis obrađuje formu | map settings; POST provjerava HTTP status | NEPROVJERENO za puni DTO i stvarno slanje |
| `/newsletter/unsubscribe` | `GET /newsletter/unsubscribe?token=…` | `unsubscribeByToken` obrađuje token; greška za nevažeći | HTTP uspjeh/neuspjeh, ne parsira body | NEPROVJERENO za stvarni tok i upstream logove |
| `/prijava` | `/auth/login`, `/auth/me` kroz BFF | JWT/session backend odgovor; BFF postavlja HttpOnly cookies | BFF session/user, bez čitanja JWT-a u browseru | NEPROVJERENO u ovom pregledu, raniji E2E postoji |
| `/clanstvo`, `/moj-racun` | `/ticketing/config`, `/membership/me`, `/auth/me`, `/payments/checkout/membership`, ticketing i account endpoints kroz BFF | config/membership i checkout objekti; autorizacija i potvrda na backendu | user/config/member; checkout/form i backend-confirmed status | NEPROVJERENO za stvarne sesije/plaćanje; vidjeti MONRI.md |
| `/ulaznice` | `/ticketing/config`, `/ticketing/orders`, `/ticketing/matches/:id/availability`, `/payments/checkout/tickets` i confirm kroz BFF | config, vlasničke narudžbe/raspoloživost, checkout i potvrda | odgovarajuće objekte; QR samo iz vlasničkog odgovora | NEPROVJERENO za stvarni payment/QR runtime |
| `/placanje/monri` | `/payments/monri/form` kroz BFF | autorizovani form payload | validiran `{action,fields}`, 401/403 traži prijavu | NEPROVJERENO — realni Monri nije testiran |
| Zajednička javna navigacija | `/settings/public`, `/settings/module-flags`, `/cms/menus/main`, `/cms/pages/site`, `/public/app-releases/android/latest` | settings/flags objekt, CMS menu/page, release ili 404 | objekt/menu/page/release | NEPROVJERENO za sve opcione konfiguracije |

Own-club ispravka: prije RED — prazan 200 uzrokovao `invalid-json`/SSR digest; poslije GREEN — `/tim` i `/o-klubu` prikazuju odsustvo za prazan body i JSON `null`, dok 429 ostaje greška. `test/own-club-empty.integration.mjs` testira produkcijski standalone s HTTP stubom; stvarni prazan backend seed nije izvršen. Prazni rezultat nije keširan; zadnji uspjeh i dalje važi prema stale-if-error politici.
