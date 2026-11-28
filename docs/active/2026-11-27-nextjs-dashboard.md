# Aktivni plan — potpuna Next.js migracija i refaktor dashboarda

| Polje | Vrijednost |
|---|---|
| **Status** | **AKTIVAN — NIJE ZAVRŠENO** |
| **Pokrenuto** | 2026-11-27 |
| **Cilj** | Sav web na Next.js, bez Vite runtime/builda; profesionalni dashboardi za sve role |
| **Osnova** | Isključivo auditi `NEXT-*` i `DASH-*` od 2026-11-27; ne oslanjati se na audit zapise iz drugih datuma |
| **Vlasnički pregled** | [ACTIVE_WORK.md](../../ACTIVE_WORK.md) |

## Konačni kriteriji završetka

Ovaj posao se ne smije zatvoriti samo zato što su pojedinačni audit segmenti označeni kao `ZATVOREN`.

1. **Nema Vite web aplikacije u runtimeu ili produkcijskom procesu.** Svi korisnički i administrativni web tokovi rade na Next.js-u; nema produkcijskog Vite bundla/fallbacka, Vite dev/build workflowa ili duplih web aplikacija.
2. **Puna funkcionalna pokrivenost.** Migracija zadržava ponašanje, dozvole, podatke i tokove iz postojeće web aplikacije — uključujući prijavu, članstvo, ulaznice, Monri povrat, newsletter odjavu, live, CMS i CRUD/admin module. Statični CTA nije zamjena za postojeći funkcionalni tok.
3. **Dashboardi po rolama su cjeloviti i jednostavni za korištenje.** Svaka dozvoljena ruta/akcija je dostupna pravoj roli; nedozvoljena nije samo sakrivena u navigaciji nego je zaštićena i na UI/API granici. Sve vidljive stavke rade; nema linkova na nepostojeće stranice.
4. **Sistemski kvalitet.** Tipovi se provjeravaju bez `ignoreBuildErrors`; build, testovi, e2e, a11y i route/permission matrica prolaze; deployment, health-check, auth/cookie i API proxy su provjereni.
5. **Dokazano prebacivanje.** Produkcijski servis, CI, Docker/Coolify konfiguracija, domene i rollback plan koriste Next.js. Uklanjanje Vite koda/deps dolazi nakon potpune paritetne verifikacije, ne prije.

## Referentni audit od 27.11.2026.

- `NEXT-01`, `NEXT-02a`–`NEXT-02e`: Next.js osnova i javni web.
- `DASH-01`–`DASH-10`: admin osnova, role i dashboard moduli.
- Sažetak i segmenti su u [`../audits/README.md`](../audits/README.md) i [`../audits/segments/`](../audits/segments/).

**Važno:** audit zapisi ostaju neizmijenjeni kao istorijski izvještaji. Njihov `ZATVOREN` status označava završetak tada definisanog paketa, ne potvrdu da je ostvarena puna migracija/produkcijski cutover opisani u ovom aktivnom cilju.

## Početni kodni pregled — blokatori

Ovi nalazi su iz trenutnog koda naspram cilja iz 27.11; tretirati ih kao otvorene do popravke i provjere:

- Produkcijski `docker-compose.yml` i `frontend/Dockerfile` još buildaju/serviraju Vite; root `build` i dalje gradi `frontend`.
- `frontend-next` ima samo dio ruta. Vite router sadrži dodatne public tokove (`live/:id`, newsletter unsubscribe, Monri bridge) i brojne admin stranice/editore koje još nemaju Next rute. Nav `ADMIN_NAV_GROUPS` trenutno sadrži veze ka rutama koje nisu implementirane u `frontend-next/app`.
- `/clanstvo` i `/ulaznice` na Next-u su opisani kao CTA/landing, a ne puni postojeći checkout/prijavljeni tokovi.
- Next client kod pokušava čitati `fk_access_token` preko `document.cookie`, ali kolačić je `httpOnly`; potrebna je same-origin BFF/API proxy sa sigurnim token forwarding/refreshom. Auth/layout također treba čekati sesiju i zatvarati pristup bez validnog korisnika/dozvole.
- `frontend-next/next.config.mjs` je na početku imao `typescript.ignoreBuildErrors: true`; bypass je uklonjen i Next build sada izvršava TypeScript provjeru.
- `npm ci --legacy-peer-deps` je na početku padao zbog nesinhronizovanog root lockfile-a. Lockfile je regenerisan sa Node 24/npm 11 i čista instalacija je prošla.
- Potpuna route/feature matrica je u [`2026-11-27-route-parity.md`](2026-11-27-route-parity.md); ona bilježi stvarne rupe otkrivene poređenjem Next appa i postojećeg web routera.

## Redoslijed rada

### A. Sigurna osnova Next.js-a

- [x] Implementiran same-origin backend proxy: server-side `httpOnly` token, refresh rotacije, logout i bez tokena u JSON/localStorage. Auth/BFF smoke integration prolazi; **puna browser/produkcijska verifikacija je otvorena.**
- [x] AuthProvider/AdminLayout: loading, unauthenticated redirect, dozvolama filtrirana navigacija i client fail-closed guard. **Permission matrix/API i E2E verifikacija još otvorena.**
- [x] Uklonjen `typescript.ignoreBuildErrors`; Next `typecheck` i build prolaze.
- [x] Lockfile sinhronizovan i `npm ci --legacy-peer-deps` prolazi na Node 24/npm 11.

### B. Funkcionalni paritet web ruta

- [x] Sastavljena route/feature matrica iz postojećeg web routera i NEXT audita od 27.11. — vidi [`2026-11-27-route-parity.md`](2026-11-27-route-parity.md).
- [x] Dodan zajednički Next javni shell: responsive navigacija/footer, active route, tastaturni skip-link; admin i prijava zadržavaju odvojene shellove.
- [x] Newsletter odjava: tokenizirani noindex route na Next-u, idempotentan backend endpoint, bez cacheiranja.
- [x] Monri bridge: auth-aware BFF, noindex, stroga allowlista Monri POST cilja i povrat na ispravan tok; browser/E2E plaćanja ostaje otvoren.
- [ ] Migrirati sve preostale javne stranice/tokove, ne samo URL landing/CTA: live centar, newsletter odjava, Monri bridge, prijava/plaćanje, članstvo, ticketing, CMS dinamički widgets, showcase i ostale postojeće rute.
- [x] Migriran admin Notifications modul (lista, paginacija, mark-one/all, loading/error/empty, internal deep link) preko cookie-aware BFF; authenticated API smoke pokriven testom.
- [x] Migriran `/admin/postavke`: scope javno/privatno, moduli i zavisnosti, grupisana polja, readonly/update permission, privatna potvrda i YouTube validacija; Next route guard i BFF read/update testovi dodani. Grb se bira iz media biblioteke (uz pretragu, preview i ručno uređivanje putanje).
- [x] Migriran `/admin/korisnici` (Korisnici i uloge): permission-filtered tabs, paginacija/pretraga, users CRUD, role create/delete i RBAC permission edit; sistemske role zaštićene. Dodani route guard, tab/model test i mock-backend BFF CRUD integration.
- [x] Migriran `/admin/mediji`: folder tree/CRUD, pretraga/paginacija, multipart multi-upload s progress/partial retry, media metadata edit, replace/delete i bulk move/delete; permission-gated po `media.read/upload/manage` i mock BFF integracija.
- [x] Migriran `/admin/vijesti`: lista/red za pregled, category CRUD, editor i povezani mečevi/igrači, metadata/media/video/scheduling, permission-gated kreiranje/izmjene/predaja/odobrenje/arhiva/brisanje; model i authenticated BFF testovi.
- [ ] Browser E2E i role/permission matrix za vijesti; provjeriti rich-text i media picker u browseru uz stvarni backend.
- [x] Migriran `/admin/galerija`: list/filter, create/edit, media picker/ručni path/dodavanje mape, dedupe fotografija, reorder/remove i approval publish; model i authenticated BFF workflow testovi.
- [ ] Browser E2E i role/permission matrix za galeriju uz stvarni backend/media library.
- [x] Migriran `/admin/sponzori`: CRUD, kategorije, logo media picker/manual path, URL validation i redoslijed; mock BFF pokriva autentifikovani CRUD/reorder.
- [ ] Browser E2E/permission matrix za sponzore uz stvarni backend.
- [x] Migriran `/admin/trofeji`: award CRUD, slika/media picker, validacija godine i oznaka za jedinstveni istaknuti trofej; model i authenticated BFF testovi.
- [ ] Browser E2E/permission matrix za trofeje uz stvarni backend.
- [x] Migriran `/admin/timeline`: historijski događaji, year validation, opis/slika, media picker/manual path, hronološki prikaz i reorder unutar iste godine; model i authenticated BFF workflow testovi.
- [ ] Browser E2E/permission matrix za timeline uz stvarni backend.
- [x] Migriran `/admin/klub` i `/admin/klub/[id]`: klub lista/kreiranje/brisanje, osnovni podaci i naš klub, stadion, igrači CRUD, formacija i dodjela sastava/klupe, statistike te media picker za grb/fotografije; klub akcije su `clubs.manage`, player CRUD je `players.manage`. Model tests, nav allowlist/page checks, lint i typecheck prolaze.
- [x] Migriran `/admin/takmicenja`, `/admin/sezone/[id]` i `/admin/sezone/[id]/takmicenja/[editionId]`: katalog i sezonski kalendar CRUD, dodavanje izdanja/učesnika, kola i kaskadno brisanje uz impact potvrdu, te osnovni fixture CRUD/status/rezultat. Model testovi 4/4, nav 2/2, authenticated BFF integration, lint/typecheck/build prolaze. Postave, live/report workflow i stvarni browser/backend role matrix ostaju otvoreni.
- [x] Proširen `/admin/live` redom izvještaja i odobravanjem; `/admin/live/[id]` sada ima fazne kontrole sata/nadoknade, live događaje/komentare/stream, penalty scoreboard i editor postave/klupe po `matches.manage`; dodan `/admin/matches/[id]/report` s događajima, komentarima, brisanjem i slanjem izvještaja. Live model 2/2, authenticated BFF workflows, nav, lint/typecheck/build prolaze. Socket.IO i stvarni browser/backend role matrix ostaju otvoreni.
- [ ] Migrirati preostale admin CRUD/edit/create/detail tokove; ne ostavljati dead nav links.
- [ ] Sačuvati API ugovore, RBAC, form validaciju, upload/media, realtime ponašanje, SEO i mobilni/responsive UX.

### C. Dashboard po rolama

- [ ] Napraviti kompletnu tabelu `role × ruta × dozvola × akcija` za sve role.
- [ ] Admin/Moderator/Writer/Komentator/Redar/Član i sve dodatne role dobijaju njihove pune, smislene home/dashboard tokove.
- [ ] Svaka vidljiva ruta ima stvarnu Next implementaciju; svaka mutacija ima permission check, pending/error/success feedback i zaštitu od duplog slanja.
- [ ] Ujednačiti IA, nazivlje, navigaciju, responsive layout, loading/empty/error stanja, tastaturu/fokus i a11y.
- [ ] Playwright testovi za role matrix, redirecte, zabrane, ključne CRUD i plaćanje tokove.

### D. Produkcijski prelazak bez Vite-a

- [ ] Next standalone Docker image, health-check, runtime API URL/realtime/media i non-root deployment.
- [ ] CI build/test/e2e za Next; compose/Coolify, preview/prod domena i rollback procedura provjereni.
- [ ] Nakon parity gate-a prebaciti produkcijski web na Next i verificirati smoke testove.
- [ ] Tek nakon potvrđenog cutovera ukloniti Vite web workspace, config, npm dependency i stare build/deploy reference.

### E. Konačni gate i zatvaranje

- [ ] `npm ci` reproducibilan, typecheck, lint, `check:all`, unit/integration, E2E i accessibility prolaze.
- [ ] Route crawler potvrđuje nula nedostajućih/duplih/ugašenih ruta; permission test potvrđuje nula escalationa.
- [ ] Produkcijski smoke kroz anon/auth role, desktop/mobile, API outage/fallback, checkout/realtime i log out.
- [ ] Sačuvati rollback, ažurirati ovaj plan i tek onda označiti inicijativu zatvorenom.

## Dnevnik

- **2026-11-27** — NEXT/DASH audit segmenti završeni prema tadašnjem scopeu; ova krovna inicijativa ostaje aktivna radi punog web pariteta, role dashboarda i produkcijskog uklanjanja Vite-a.
- **Aktivni rad** — Kodni pregled je potvrdio produkcijski Vite build, nedostajuće Next stranice/meni veze, httpOnly/API proxy problem, tipcheck bypass i lockfile drift. Dodana je route/feature matrica i zajednički responsive Next javni shell. Implementiran same-origin cookie-aware BFF/auth guard i role-based landing, uklonjen TypeScript build bypass, sinhronizovan lockfile; `npm ci`, Next lint/typecheck/production build, 5 role-home testova, 2 admin-nav testa i standalone auth/BFF integration (login, httpOnly, refresh, CSRF, logout) su prošli. Dodana je prva admin funkcija u matrici — Obavještenja sa listom, paginacijom, mark-read/mark-all i stanjima učitavanja/greške/prazno; BFF test sada potvrđuje authenticated list/mutation pozive. CI je proširen za Next provjere. Puni browser E2E, preostali route/role paritet i produkcijski cutover ostaju otvoreni. Nakon instalacije lockfile zavisnosti na Node 24/npm 11, najnoviji `frontend-next` lint, typecheck, production build, Monri testovi (2/2) i auth/BFF integracija (login/session, notifications, newsletter unsubscribe, authenticated Monri bridge, refresh, CSRF rejection, logout) svi prolaze. `git diff --check` također prolazi. Ovaj prolaz ne zatvara preostali funkcionalni paritet ni browser/produkcijski gate. Implementiran je i prvi javni `/live/[id]` Next tok: serverski podaci/metadata, rezultat/status, događaji, validirani YouTube embed i osvježavanje preko BFF-a. Novi live-match testovi (3/3), Next lint, typecheck i production build prolaze. Socket.IO public match room je sada spojen za score/status/clock/event push, uz polling fallback i konfiguraciju endpointa; novi live/realtime unit testovi (6/6), lint i typecheck prolaze. To je i dalje osnovni route slice, ne puni live parity: `/live/[id]` je sada funkcionalno kompletiran kroz raspoređenu, LIVE, pauzu, penale i završenu utakmicu: prematch odbrojavanje/formacijski teren/izmjenjiva postava/audio uz korisnički start/sponzori i ticket CTA iza feature-config provjere; Socket.IO score/status/clock/eventi uz BFF polling fallback; clock sa stoppage vremenom i penal-scoreboard; YouTube broadcast, periodične statističke kartice, kritični event toastovi i timeline; halftime statistika, audio/partneri i posebne poruke za produžetke/penale; not-found, metadata i navigacijski izlazi. Live testovi su sada 12/12; backend RealtimeGateway testovi 7/7; Next lint/typecheck/build i mock-backend integracija za SSR rutu + javne BFF pozive prolaze. **Stvarni browser prema backend Socket.IO, YouTube playback/audio i produkcijski preview nisu E2E potvrđeni** — to je verification gate, dok je migracija rute/funkcionalnog UI-ja završena. Kao sljedeći modul migriran je `/platforma`: server-render javnog showcase payload-a, dinamički moduli/uloge/progress, mobilna navigacija i kontakt/newsletter forme preko BFF-a. Next lint/typecheck/build i prošireni mock-backend SSR+BFF integracijski test za showcase sadržaj i oba POST toka prolaze. Ostatak web pariteta i produkcijski Vite cutover ostaju aktivni.
