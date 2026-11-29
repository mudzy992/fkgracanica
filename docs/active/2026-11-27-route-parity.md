# Route/feature paritet — Next.js migracija

**Status:** AKTIVAN · **Obuhvat:** web rute iz trenutnog React Router stabla, sa NEXT/DASH auditima od 27.11.2026. kao kriterijem.
**Ne koristiti:** planove/audite iz drugih datuma za zatvaranje ovog posla.

Ovo je matrica izlaznih ruta, ne tvrdnja da su one već migrirane. Legacy putanje su iz `frontend/src/router/app-routes.tsx` i `public-layout-routes.tsx`; Next putanje iz `frontend-next/app/`.

## Javne i checkout rute

| Legacy putanja/tok | Next cilj | Status na početku rada |
|---|---|---|
| `/` | `/` | Next postoji; provjeriti potpuni home parity |
| `/platforma` (showcase) | `/platforma` | Implementirano kao Next server route preko javnog `/public/showcase` API-ja: club branding/progress, surfaces, fan journey, kataloške cjeline/modul statusi, uloge, roadmap i kontakt/newsletter forme kroz same-origin BFF. Preview-data integration potvrđuje SSR sadržaj i oba form POST toka; vizualni browser E2E ostaje otvoren. |
| `/o-klubu` | `/o-klubu` | Next postoji |
| `/vijesti`, `/vijesti/:slug` | `/vijesti`, `/vijesti/[slug]` | Next postoji; testirati pagination/comments/SEO paritet |
| `/galerija`, `/galerija/:slug` | `/galerija`, `/galerija/[slug]` | Next postoji; provjeriti filtere, galerijski viewer i pagination |
| `/sponzori`, `/trofeji` | iste putanje | Next postoji; provjeriti sve prikaze i linkove |
| `/tim`, `/klub/:slug`, `/igrac/:id` | iste putanje | Next postoji; provjeriti interakcije i podatke |
| `/liga`, `/utakmice/:id` | iste putanje | Next postoji; live/competition interakcije još moraju biti provjerene |
| `/live/:id` | `/live/[id]` | Next funkcionalni route parity implementiran za zakazanu, LIVE, halftime, penalties i završenu utakmicu: prematch countdown, klupski teren i automatski mijenjajuće postave, audio player uz korisnički start, sponzori i ticket CTA samo kad su moduli/sales mode aktivni; Socket.IO public room + BFF polling fallback; live clock/stoppage/penalty scoreboard, YouTube broadcast player, periodični live-stat overlay, kritični event toastovi i hronologija; halftime statistika/partneri/audio i poruke za produžetke/penale; greška/not-found, detalji i liga linkovi. Frontend live testovi 12/12, backend gateway testovi 7/7, Next lint/typecheck/build i mock-backend SSR+BFF smoke prolaze. **Stvarni browser↔backend Socket.IO/audio/video E2E i produkcijski preview još nisu izvršeni**; ti su potvrđujući gateovi otvoreni, ne nedostajuće route implementacije. |
| `/kontakt` | `/kontakt` | Next postoji; provjeriti validaciju, anti-spam i uspješan submit |
| `/pretraga` | `/pretraga` | Next postoji; provjeriti tipove, paginaciju i URL stanje |
| `/aplikacija` | `/aplikacija` | Next postoji; provjeriti download/SHA/empty state |
| `/o-klubu/kuca-slavnih`, `/muzej` | iste putanje | Next postoji; audit navodi pojednostavljen prikaz, provjeriti punu funkcionalnu vjernost |
| `/newsletter/unsubscribe` | ista putanja | Implementirano kao noindex server page sa tokenom; treba završni browser smoke |
| `/placanje/monri` | ista putanja | Implementiran auth-aware BFF bridge, noindex i Monri endpoint allowlist; integration/role browser test još otvoren |
| `/clanstvo` | `/clanstvo` | Next landing postoji; **puni auth, checkout, return i membership status nisu migrirani** |
| `/ulaznice` | `/ulaznice` | Next landing postoji; **pregled/rezervacija/order/QR tok nije migriran** |
| `/p/:slug` | `/p/[slug]` | Next postoji; audit navodi nepotpunu CMS widget/render parity |
| `/prijava` | `/prijava` | Next postoji; provjeriti session return, refresh i pristup po ulozi |
| `hall-of-fame` alias | redirect na canonical Next rutu | Dodati/validirati redirect |

## Administratorske rute i uloge

| Legacy funkcionalnost | Next cilj | Status na početku rada |
|---|---|---|
| Dashboard/home + PlatformStatus | `/admin`, `/admin/stanje` | Next postoji; provjeriti role-specific home data/action i guard |
| Analytics | `/admin/analitika` | Next postoji; provjeriti sve panele/filters |
| Settings | `/admin/postavke` | Migrirano u Next: javne/privatne scope, module flagovi i zavisnosti, grupisana polja, read-only bez `settings.update`, privatna potvrda, YouTube URL validacija i greška/success/save stanja. `settings.read` guard na ruti; javni/privatni GET/PUT preko cookie-aware BFF-a. Unit, navigacijski i mock BFF integracijski testovi dodani. Grb ima media biblioteka picker, pretragu, preview i ručno uređivanje putanje; browser role/E2E i produkcijski cutover ostaju otvoreni. |
| App release/Android publishing | `/admin/app-releases` | Nedostaje |
| Notifications (list, page, mark read/all) | `/admin/notifications` | Implementirano kroz Next BFF; lint/typecheck/build i authenticated API integration test prolaze |
| Users/roles | `/admin/korisnici` (+ roles tab) | Migrirano u Next: tabovi se filtriraju zasebno po `users.read`/`rbac.read`; paginirana/pretraživa korisnička lista i create/update/soft-delete sa `users.create/update/delete`; uloge, permission katalog, kreiranje/brisanje custom uloga i uređivanje dozvola sa `rbac.update`. Sistemske uloge se štite od brisanja, Administrator dozvole su zaključane; same-origin BFF auth integration pokriva CRUD/RBAC requeste. Browser role matrix i produkcijski cutover ostaju otvoreni. |
| CMS hub/page builder/menu/widget editing | `/admin/cms`, `/admin/cms/pages/[id]` | Nedostaje |
| Media library/folders/upload/manage | `/admin/mediji` | Migrirano u Next: folder tree i CRUD, paginated/global search, multi-image multipart upload u odabranu mapu, upload progress i partial-failure retry, media preview/URL copy, metadata/tag/folder edit, replace, delete i bulk move/delete. Akcije su razdvojene po `media.read`, `media.upload`, `media.manage`; same-origin BFF integration pokriva folder/media GET/CRUD i multipart upload/replace. Browser permission matrix i produkcijski upload preview ostaju otvoreni. |
| News list + create/edit + relations/editor | `/admin/vijesti`, `/admin/vijesti/novo`, `/admin/vijesti/[id]/uredi` | Migrirano u Next: status/category filters, category CRUD, create/edit form (rich text basics, cover media picker/manual path, SEO, tags, video validation, gallery/schedule, related matches/players), submit/review/publish/archive/delete actions. Authenticated BFF mock covers create/list/submit/publish/category; browser permission matrix remains open. |
| Gallery list + create/edit + photos/reorder | `/admin/galerija`, `/admin/galerija/novo`, `/admin/galerija/[id]/uredi` | Migrirano u Next: album list/status filters, create/edit metadata, multi-photo add (media picker or manual path), add-all-from-folder, dedupe, reorder/remove, and approval publish action. Authenticated BFF mock covers album/photo CRUD, reorder, and publish; browser permission matrix remains open. |
| Sponsors, trophies, timeline CRUD | `/admin/sponzori`, `/admin/trofeji`, `/admin/timeline` | Migrated: permission-gated sponsor CRUD/tier/logo/reorder, trophy CRUD/year/competition/description/image/single featured selection, and timeline CRUD/year/description/image/reorder. Mock BFF covers authenticated operations; browser role matrix remains open. |
| Clubs/players/formation hub | `/admin/klub`, `/admin/klub/[id]` | Migrirano u Next: permission-aware klub lista/kreiranje/brisanje; osnovni podaci i naš klub, stadion, igrači CRUD, sastav/formacija/klupa, statistike, grb/fotografije i media picker. Klub CRUD/squad/stadium/formation traže `clubs.manage`, player CRUD `players.manage`; model testovi dodani. Stvarni backend/browser role matrix ostaje otvoren. |
| Competitions, seasons, rounds, matches | `/admin/takmicenja`, `/admin/sezone/[id]`, `/admin/sezone/[id]/takmicenja/[editionId]` | Migrirano u Next: katalog takmičenja i kalendarske sezone CRUD, sezonska izdanja/učesnici, kola CRUD uključujući impact potvrdu za kaskadno brisanje, te utakmice CRUD/status/rezultat po kolu. Uloge `competitions.manage` i `matches.manage` su razdvojene; stvarni backend/browser role matrix, postave i live/izvještaj tokovi ostaju otvoreni. |
| Live pending, commentator clock/events/stream/report | `/admin/live`, `/admin/live/[id]`, `/admin/matches/[id]/report` | `/admin/live` prikazuje utakmice i red čekanja/odobravanje po `live.approve`; komentatorski pult uključuje fazni sat, nadoknadu, live događaje, komentare i stream; penalty tabla bilježi pokušaje i rezultat izvođenja. `matches.manage` dobija uređivanje postave/klupe. Završeni meč ima report editor (događaji, komentari, brisanje, submit i lock nakon odobrenja). Osvježavanje je polling; Socket.IO i stvarni browser/backend role matrix ostaju otvoreni. |
| Membership management | `/admin/clanstvo-admin` | Nedostaje |
| Ticketing config/orders/refunds | `/admin/ulaznice-admin` | Nedostaje |
| Finance, audit | `/admin/finance`, `/admin/audit` | Next postoji; provjeriti exports/filters and access |
| Heritage HOF + museum CRUD | `/admin/naslijede` | Nedostaje |
| Contact/newsletter communications | `/admin/komunikacije` | Nedostaje |
| Scan QR | `/admin/scan` | Next postoji; provjeriti real camera/manual scan and validation states |
| Shop/loyalty | `/admin/shop`, `/admin/loyalty` | Shop page exists; loyalty page absent |
| Profile | `/admin/profil` | Next exists; test all role states |

## Uslovi za zatvaranje matrice

- [ ] Svaka legacy route/tok ima kanonsku Next rutu ili namjerni, testiran redirect.
- [ ] Svaki form, mutacija, upload, realtime prikaz, payment/return i error state radi — landing/placeholder nije paritet.
- [ ] Svaka admin stavka u navigaciji vodi na postojeću stranicu; nula dead links.
- [ ] Svi dashboardi imaju role home, dozvole na UI i backend API, bez role escalationa.
- [ ] Playwright testovi pokrivaju anonymous, sve role, denied routes, CRUD, checkout/Monri, ticket validation i live.
- [ ] Slijedi prod Next cutover gate iz [glavnog plana](2026-11-27-nextjs-dashboard.md).
