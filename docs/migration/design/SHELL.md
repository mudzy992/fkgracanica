# Ugovor: zajednički javni shell

**Status: ZA ODOBRENJE — nije prihvaćeno.** Referenca je `vite-final` (`0f799ff22aedd25f055cd94475fbcc2dc10052ae`). Ovo opisuje Vite ponašanje, ne tvrdnju da je Next već jednak. Korisnik najprije odobrava ovaj dokument; tek onda slijede segmentni commitovi, testovi i paket za pregled. `PRIHVAĆEN` tek nakon `ZELENO: shell`.

## A. Svrha, rute i pristup

- `frontend/src/router/root-shell.tsx`: `ScrollRestoration` i `UnsavedNavigationProvider` obavijaju `Outlet`, a `PwaInstallBanner` je nakon `Outlet` u istom provideru. Root je roditelj svih ruta u `app-routes.tsx`; banner sam sakriva `/admin*`.
- `components/layout/PublicLayout.tsx` je zajednički okvir javnih ruta iz `router/public-layout-routes.tsx`, bez zahtjeva za prijavom. Pojedini sadržaji imaju vlastiti `ModuleRoute`: samo vrijednost zastavice `'false'` isključuje modul i preusmjerava na `/`; dok se flags učitavaju gate prikazuje `null`.
- `ShowcaseGate` obavija ove rute i `/live/:id`: dok se flags učitavaju i nema `?showcase=1`, prikazuje `null`; `feature.showcaseMode` ili `?showcase=1` može umjesto rute prikazati `ShowcasePage`. `/platforma` i `/prijava` su izvan tog gatea i `PublicLayout`; `/live/:id` je unutar gatea, ali izvan `PublicLayout`. Ugovor ne proširuje shell na te rute. PWA je na nivou RootShell i može se pojaviti i na njima.
- Admin ima zaseban layout i nije predmet ovog rada. `AdminShowcaseBanner`, iako testiran u istom fajlu kao footer, admin je komponenta i nije dio javnog shella.

## B. Hijerarhija i datoteke

1. Root: `router/root-shell.tsx` → scroll restoration → `UnsavedNavigationProvider` → route outlet → `components/pwa/PwaInstallBanner.tsx`.
2. `PublicLayout.tsx`: `div.flex.min-h-dvh.flex-col.bg-background` → fiksni `header` → njegov unutrašnji red: `PublicSiteLogo`, desktop `nav`/`PublicNavItems`, `LanguageSwitcher`, `PublicAuthButton`, pretraga (`Search`), dugme `Menu`.
3. Izvan headera `components/ui/sheet.tsx` desno: naslov/dugme zatvaranja; unutra logo i slogan, mobilni `nav`/`PublicNavItems`, `LanguageSwitcher`, mobilni `PublicAuthButton`.
4. `main.flex-1.pt-16` → React Router `Outlet` stranice. `PublicFooter.tsx`: gornja linija gradijenta → kolone logo/slogan/tekst; brzi linkovi; kontakt → opcionalni `FooterAppDownloadCta.tsx` → copyright i opcionalni admin link.
5. `PublicAuthButton.tsx` delegira prijavljenog korisnika `PublicUserMenu.tsx`. Ikone i stil dugmeta: `lucide-react`, `components/ui/button.tsx`, `button-variants.ts`; modalni fokus/scroll: `components/ui/modal-effects.ts`. `components/layout/LanguageSwitcher.tsx` je postojeći prekidač jezika; ova faza ne dodaje lokalizaciju.

## C. Podaci i računanje

Svi endpointi ispod su relativni prema Vite `VITE_API_URL` (`frontend/src/lib/api.ts`); Next ih treba prilagoditi postojećem BFF/rutingu bez izmjene backend ugovora.

| Izvor | Polja i ponašanje shella |
|---|---|
| `GET /settings/public` (`hooks/index.ts`, `usePublicSettings`) | `club.crestUrl`, `club.name` (fallback `FK Gračanica` samo za null/undefined), `club.tagline`, `contact.email`, `contact.phone`, `contact.address`; isti grb ide u `mediaUrl(..., 'thumb')` i dinamični favicon. |
| `GET /settings/module-flags` (`useModuleFlags`) | filtriranje navigacije preko `lib/route-module-map.ts` i `isModuleEnabled`; `'false'` znači isključeno, nedostajući ključ/flags znači uključeno. Važna napomena: Vite koristi prvi odgovarajući prefiks iz liste, uključujući redoslijed `/o-klubu` prije `/o-klubu/kuca-slavnih`; ne pretpostavljati drugačiji algoritam. `http` destinacije se pri filtriranju zadržavaju. |
| `GET /cms/menus/main` (`hooks/use-cms-pages.ts`) | `items[]`: `enabled`, `label`, `externalUrl`, `path`, `page.slug`; izbor URL-a redom externalUrl → path → slug `home` = `/`, drugi slug = `/p/<slug>` → `/`. Ako postoji barem jedna CMS stavka, koriste se uključene stavke, čak i kada su nakon filtriranja sve uklonjene; prazan/nedostajući niz koristi fallback. |
| `GET /cms/pages/site` | prva sekcija `widgetType === 'footer-about'`, `String(config.text ?? '')`; ako nema sekcije, tekst `''`. Ostale sekcije se za footer ignorišu. |
| `GET /public/app-releases/android/latest` (`hooks/use-latest-android-release.ts`) | prikazuje se samo `version`; DTO sadrži i `versionCode`, `apkUrl`, `apkSizeBytes`, `releaseNotes`, `publishedAt`. HTTP 404 → `null`, bez CTA; ostale greške nisu uspješan prazan rezultat u Vite hooku. CTA vodi na `/aplikacija`, ne direktno na APK. |
| `GET /auth/me`, `POST /auth/logout` (`lib/auth.tsx`) | `isLoading`, `isAuthenticated`, `user.firstName`, `lastName`, `email`, `permissions`; inicijali preko `lib/user-initials.ts`; `hasStaffAccess` određuje administracijski link. Vite logout koristi refresh token; Next mora koristiti postojeći sigurni auth/BFF, ne kopirati skladištenje tokena. |
| `POST /public-analytics/visit` (`use-track-public-visit.ts`) | `{ platform: 'web', visitorId }`; `visitor-identity.ts`: 16 random bajtova u hex, `fk_visitor_id` u localStorage, `fk_visit_sent` u sessionStorage. Ako je već poslano u sesiji nema POST-a; greška POST-a se ignoriše; storage izuzeci imaju fallback. |

Fallback redoslijed (`PublicNavItems.tsx`): `/`, `/o-klubu`, `/vijesti`, `/galerija`, `/tim`, `/liga`, `/sponzori`, `/trofeji`, `/kontakt`; labeli su postojeći i18n ključevi. Footer uzima prvih najviše šest **internih** stavki nakon filtriranja, ne posebnu listu.

## D. Stanja i fallbackovi

- Settings/menu/site page u učitavanju ili bez podataka: `PublicLayout` ne prikazuje zaseban spinner ni error panel; naziv ima navedeni fallback, grb/slogan i kontakt izostaju, meni ide na fallback, footer opis je prazan. Ovo nije tvrdnja da su sve mrežne greške dokazano ekvivalentne; provjeriti hook rezultate u testovima.
- `PublicSiteLogo`: s grbom `<img alt={clubName}>`, tekst uz grb skriven ispod `sm`; bez grba samo tekstualni link. `useDynamicFavicon` ne mijenja favicon bez grba; s grbom nađe/kreira `link[rel=icon]`, postavi thumb URL i `type=image/png`.
- Auth `isLoading` → ne renderuje auth dugme. Neprijavljen → jedan link `/prijava`, bez ugniježđenog dugmeta. Prijavljen → korisnički meni; bez korisnika `PublicUserMenu` ne renderuje ništa. Prazne dozvole ne pokazuju admin link; dostupne dozvole prema `hasStaffAccess` ga pokazuju. Bez imena se koristi email, inicijali prema Vite helperu.
- Android release 404/nema podataka → CTA nije prikazan; postoji release → verzija i link. Kontakt pojedinačno izostaje kad polje nije prisutno. Duga imena/email u mobilnom user profilu imaju `truncate`; navigacija mobilno `whitespace-normal`.
- Stranice same posjeduju svoje loading/empty/error/404 prikaze; shell ne smije zamijeniti njihove ugovore. PWA nema vlastiti error/fallback UI ako browser nema install prompt.

## E. Interakcije, fokus i animacije

- Scroll listener odmah računa `scrollY > 48`, registruje `{ passive: true }` i uklanja se pri unmountu. Na vrhu header proziran; nakon praga border, `bg-background/95`, shadow i blur. `transition-all duration-500`.
- Klik logo → `/`; pretraga → `/pretraga`; desktop interni `NavLink` koristi aktivno stanje (`end` samo za `/`); eksterni `<a target="_blank" rel="noreferrer">`, klik poziva `onNavigate` ako je zadat.
- Mobilni `Menu` otvara desni nativni `<dialog>`; X, overlay, `onCancel`/Escape i mobilni nav/auth link zatvaraju; pri otvaranju `showModal()`, inicijalni fokus na X, zaključava se body scroll s referentnim brojačem; Tab/Shift+Tab se zadržava unutar vidljivih fokusabilnih elemenata; pri zatvaranju/unmountu scroll se vraća i fokus se vraća prethodnom povezanom elementu bez scrollanja. Vidi `sheet.tsx` i `modal-effects.ts`.
- Jezik: postojeći `LanguageSwitcher` prikazuje cilj `EN` ili `BS`, accessible name `actions.language: EN/BS`; klik `i18n.changeLanguage` i `persistLanguage` u localStorage `fk_lang`. Ne uvoditi nove prevode.
- Desktop user meni: dugme sa inicijalima (`aria-expanded`, `aria-haspopup=menu`, label s inicijalima) otvara/zatvara; klik izvan i Escape zatvaraju; drugi taster ne zatvara. Mobilna varijanta prikazuje profil i stavke direktno. Meni: `/clanstvo`, uslovno `/admin`, logout; nakon uspješne odjave zatvara i zove callback. Klik stavke zove callback.
- `PwaInstallBanner`: `beforeinstallprompt` poziva `preventDefault`, čuva event; nema eventa ili `fk_pwa_install_dismissed=1` → nema banera; sakriven na `/admin*`. `Ne sada` postavlja `1` i sakriva. `Instaliraj` poziva `prompt()`, čeka `userChoice`; accepted pamti odbijanje daljnjeg prikaza (`1`), dismissed ne pamti; u oba slučaja briše event. Listener se uklanja pri unmountu.

## F. Izgled i responsive

- Tema Vite je samo tamna (`lib/theme.tsx`: dodaje `.dark`, uklanja `.light`, `fk-theme=dark`). Prethodno odobrena Q2 ispravka: Next javno zadano tamno, izbor javne svijetle teme samo iza opt-in feature-flaga; admin tema ostaje zasebna.
- Vite `index.html`: fontovi Inter 400/500/600/700 i Plus Jakarta Sans 600/700/800; `index.css` koristi `--font-sans`, `--font-display`, postojeće tokene `background`, `surface`, `text`, `text-muted`, `primary`, `primary-light`, `border-subtle`, `ring-focus`. Ne izmišljati boje ili spacing.
- Header: `fixed top-0 z-40 w-full`; red `mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:h-16 lg:gap-4`; desktop nav `hidden ... xl:flex xl:gap-1`; CTA auth `hidden ... lg:block`; jezik `hidden sm:block`; hamburger `lg:hidden`; `Search`/`Menu` `h-5 w-5`, ghost/icon varijante iz Vite `button-variants.ts`.
- Premium link: `whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-white/70 transition-all hover:bg-white/5 hover:text-white lg:px-3 lg:py-2`; aktivan još `border border-primary/40 bg-primary/20 text-white` (`styles/premium-landing.css`). Mobilni linkovi `rounded-lg px-3 py-2 text-sm font-medium`, focus ring, aktivni `nav-link-active text-primary-light`, `w-full whitespace-normal text-left !text-base !normal-case !tracking-normal`.
- **375 px:** `h-14`, bočni `px-4`, desktop nav i jezik skriveni; pretraga i hamburger vidljivi, auth u sheetu, s grbom tekst logotipa skriven. **768 px:** `h-14`, `sm:px-6`, jezik i tekst uz grb vidljivi, hamburger ostaje. **1280 px:** `lg:h-16`, `xl:flex` desktop nav, jezik i desktop auth, hamburger skriven. U Vite rasponu **1024–1279** desktop nav je još skriven (`xl`), a hamburger već skriven (`lg`); zabilježiti kao referentno ponašanje i zasebno ispitati prije eventualne promjene, ne neprimjetno redizajnirati.
- Sheet: puni `100dvh` native dialog, prozirna podloga `backdrop:bg-black/40`, desni panel `w-[min(100%,20rem)] bg-background shadow-xl`; naslov border/padding 4, sadržaj scroll `p-4`, logo red `mb-6 ... pb-4`, auth red `mt-6 ... pt-4`.
- Footer: `relative border-t border-white/10 bg-surface pt-16 pb-10`, linija `from-transparent via-primary-light/40 to-transparent`, kontejner `max-w-6xl px-4 sm:px-6`; `grid gap-10 md:grid-cols-3` (jedna kolona na 375, tri na 768/1280). Naslovi `font-display text-sm font-bold uppercase tracking-wider text-primary-light`; tekst `text-text-muted`, link hover `text-white`; copyright red `mt-10 ... pt-6`, na `sm` flex red. Logo `h-9 w-9`, `lg:h-10 lg:w-10`, `object-contain`, hover scale 105.
- CTA za Android: `mt-10 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 sm:flex-row ... sm:px-6`; tekst `Android aplikacija v{{version}}`, link `Uputstvo i preuzimanje`. PWA baner fiksiran dolje `inset-x-0 ... z-50`, safe-area padding, `max-w-6xl`, `rounded-xl`, `bg-background/95`, blur; tekst `Instaliraj FK Gračanica na početni ekran.`, dugmad `Ne sada` i `Instaliraj`.

## G. SEO, meta i analitika

`PublicLayout` sam ne poziva `Seo` i ne postavlja canonical/OG/JSON-LD po ruti. Zadane vrijednosti `frontend/index.html`: `lang=bs`, title `FK Gračanica`, description `Službena web stranica FK Gračanica`, `og:type=website`, `og:site_name=FK Gračanica`, `og:locale=bs_BA`, OG title/description, `twitter:card=summary_large_image`, `theme-color=#1E3A8A`, manifest i icon linkovi. Konkretna stranica poziva `components/seo/Seo.tsx`: naslov, description, canonical/OG, robots i JSON-LD ovise o stranici i settings; home dodaje `SportsOrganization`, članak `Article`. Ne dodavati ih drugi put iz shella. Javna anonimna posjeta i favicon opisani su u C.

## H. Pristupačnost i veze

Vite ima `header`, desktop/mobilni `nav`, `main`, `footer`; pretraga i otvaranje/zatvaranje menija imaju dostupna imena; ikona pretrage je `aria-hidden`, grb ima alt. Sheet je `dialog aria-modal` sa `aria-labelledby`, fokusom, Tab trapom, Escape, vraćanjem fokusa i zaključavanjem scrolla. Desktop korisnički meni ima `role=menu` i `menuitem`. Zadržati postojeći Next skip-link ako ne mijenja Vite vizual, ne oslabiti postojeće axe/overflow testove. Ulaz: sve rute koje nasljeđuju layout; izlaz: logo `/`, pretraga `/pretraga`, CMS/fallback destinacije, `/prijava`, `/clanstvo`, `/admin`, `/aplikacija`, `mailto:` i vanjski URL-ovi. `/hall-of-fame` je zaseban redirect rutera na `/o-klubu`.

## I. Testovi iz taga koje treba prenijeti

- `components/layout/fe06-public-layout.test.tsx`: outlet, logo/pretraga/footer/visit; naziv i favicon sa/bez grba; CMS URL prioritet, isključene stavke i fallback; modul filter; footer-about prisutan/odsutan; mobilni meni i scroll stanje.
- `components/layout/fe06-public-layout-sheet.test.tsx`: X i navigacija/auth zatvaraju sheet; dopuniti stvarni native dialog Escape/Tab/Shift+Tab, scroll-lock i focus-return iz `ui/modal-effects.ts` i njegovih testova.
- `fe06-public-nav.test.tsx`: interni aktivni link, eksterni novi tab/callback, premium + mobile klase, fallback svi/modul isključen.
- `PublicAuthButton.test.tsx`, `fe06-public-auth-button-variants.test.tsx`: isLoading, guest kao jedan link, desktop `sm` i mobilni `default/w-full`, prijavljeni user meni.
- `PublicUserMenu.test.tsx`, `fe06-public-user-menu-variants.test.tsx`, `fe06-public-user-menu-extra-variants.test.tsx`, `fe06-public-user-menu-staff-variants.test.tsx`: inicijali/imena/email, staff/bez dozvola, bez usera, mobile, otvor/zatvaranje, klik van, Escape/drugi taster, callback i logout.
- `LanguageSwitcher.test.tsx`: vidljivi ciljni jezik u accessible name, promjena i persistencija, EN→BS, nerazriješen jezik kao BS.
- `fe06-public-footer.test.tsx`: grb/slogan/tekst/kontakt, do šest internih linkova, odsutni podaci, staff/bez dozvola, Android 404/null i stvarna verzija/link. Isti fajl sadrži i admin showcase testove koji nisu dio ovog scopea.
- `components/pwa/fe06-pwa-install-banner.test.tsx`: sva stanja i cleanup iz E. Zadržati postojeće Next javne funkcionalne, axe i overflow asercije; ne uklanjati ni snižavati pragove.

## J. Segmentni plan nakon odobrenja

- [ ] 1. Fiksni header, logo, fallback/CMS/flag navigacija, pretraga, scroll i favicon; referentni testovi.
- [ ] 2. Mobilni sheet, auth/user meni i jezik; testovi tastature, fokusa, scroll-locka, auth i callbackova.
- [ ] 3. Footer, kontakt, interni linkovi, staff i opcionalni Android CTA; stanja i testovi.
- [ ] 4. Root PWA banner i granice RootShell/ShowcaseGate te scroll restoration; testovi browser prompta i isključenja na adminu, bez admin poliranja.
- [ ] 5. Integracija i pregled postojećeg Next rada (`PublicShell.tsx`, `PublicAccountMenu.tsx`, `PwaInstallBanner.tsx`, javni fontovi i BFF): uporediti s ovim ugovorom; ne označiti ništa automatski gotovim. Vite `/live/:id` i root PWA opseg naročito treba provjeriti jer se Next granice mogu razlikovati.
- [ ] 6. Paket: Vite/Next/diff na 375/768/1280 i dostupna stanja (vrh/scroll, otvoreni sheet i fokus, guest/user/staff, bez/s grbom i releaseom, PWA prompt/dismiss); JSON visine/trake/landmarkovi/stilovi, testovi, poznate razlike i preview samo ako zaista postoji.

**Napomene za pregled:** postojeći vizualni workflow prvenstveno snima default stanje na `/`; ne tvrdi da već pokriva sve gore navedene fixture/stanja. Prethodni runovi pokazali su povremenu razliku ponovljenih Vite snimaka; treba je prijaviti i ne prikrivati. Trenutni Next rad nije korisnički odobren i ne smije postati `PRIHVAĆEN` samo zbog metrika.

## Odobrene dopune prije segmenta 1 (2026-12)

- Na 1024–1279 px Viteovo stanje bez navigacije i hamburgera prenosi se 1:1; eventualna promjena je isključivo post-paritet backlog, ne dio porta.
- i18n: prenijeti sve postojeće Vite ključeve i vrijednosti korištene u shellu za `bs` i `en` iz `frontend/src/locales/*/common.json`, bez novih ključeva; dodati test koji pada ako bilo koji korišteni ključ nedostaje u jednom jeziku. CMS sadržaj nije razlog za izmišljanje prevoda.
- Strategija: **klijentski dohvat**, kao Vite, preko postojećeg same-origin BFF-a. Time su granice učitavanja/fallbackova bliže Viteu i root layout ne treba `cookies()`, pa se ISR ne isključuje. Fetch bez keširanja (`no-store`); neuspjeh nije uspješan prazan rezultat i ne smije se keširati kao takav; backend ugovor se ne mijenja. Android 404 je izričita iznimka Vite ugovora, a druge greške nisu 404. Postojeća Next implementacija koja sve greške pretvara u `null` zahtijeva ispravku i test.
- Analitika: pregledani Vite `use-track-public-visit.ts`, `visitor-identity.ts` i Next `recordPublicVisit`: isti session/localStorage ključevi, 16 slučajnih bajtova u hex, POST `{platform:'web',visitorId}`, označavanje prije slanja i ignorisanje greške. Transport Nexta koristi BFF i `keepalive`; identičnost granica pozivanja nije potvrđena: `shouldUsePublicShell` trenutno pogrešno uključuje `/live/:id` i efekat ovisi o pathname. Potrebni su ispravka opsega i test, ne tvrdnja o potpunom paritetu.
- Vizualni workflow mora na oba frontenda eksplicitno čekati uspješan dohvat i render menija, postavki i `footer-about` putem određenog selektora; greška/timeout mora prekinuti mjerenje, ne slikati fallback kao uspjeh. Vite referenca se ne smije neprimjetno mijenjati; način pouzdanog readiness selektora treba dokazati u harnessu za oba frontenda.
- Paketi pregleda: prvo segmenti 1–2 (header, navigacija, sheet, auth, jezik), zatim STOP za ZELENO/ISPRAVI; drugo segmenti 3–4 (footer, Android CTA, PWA, scroll restoration), ponovo STOP. Segmenti 5–6 tek poslije oba ZELENO. Nema početne prije ZELENO za shell.
- Preview je korisnikov zaseban staging; bez deploya i bez tvrdnje da postoji. Paket za pregled treba navesti `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_REALTIME_URL`, `NEXT_PUBLIC_SOCKET_IO_PATH=/backend/socket.io`, `INTERNAL_API_URL`, potreban odgovarajući backend/bazu i default dark (`NEXT_PUBLIC` flag za light isključen); stvarne vrijednosti/provisioning moraju se potvrditi, ne izmišljati.
