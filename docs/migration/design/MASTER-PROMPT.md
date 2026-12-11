# MASTER PROMPT — Kompletan javni sajt, identičan Viteu (kontinuirani rad)

> Ovaj prompt zamjenjuje SVE ranije upute o vizualnoj fazi, uključujući pravilo "jedna stranica pa čekaj ZELENO", sve "STOP" klauzule i sve "prije svake stranice pošalji dokument na odobrenje". Ostala ograničenja iz AGENT.md i ranijih odluka ostaju na snazi (navedena su ispod).

---

## 0. ZAŠTO OVAJ PROMPT POSTOJI (pročitaj pažljivo)

Do sada si radio u kratkim porcijama: nakon sitne izmjene bi stao i poslao izvještaj. U tom ritmu javne stranice nikad ne bi bile gotove. Mjerenje u zadnjem vizualnom runu (48732818710) pokazuje stvarno stanje:

| Stranica | Vite→Next (pixelmatch) | Napomena |
|---|---|---|
| Zaglavlje + podnožje | 0,5–1,6% | blizu |
| Otvoren meni 768 px | 40,4% | 18 landmarkova nedostaje |
| Početna | 47–54% | Vite visok 7989 px, Next 5213 px na 1280 (nedostaje ≈2800 px sadržaja), 18 landmarkova nedostaje |
| Vijesti | 6,4–8,3% | 1 landmark nedostaje |
| Vijest | 6,6–11,0% | 2 landmarka nedostaju |
| Sve ostale javne stranice | nisu ni mjerene | u Viteu oko 10.000 linija javnih komponenti, u Nextu oko 2.500 |

**Cilj ovog zadatka: isporučiti kompletan javni sajt, sve stranice, klonirane iz Vitea, u jednom neprekinutom radu.** Popravke sitnica radimo poslije, na osnovu mog pregleda cijelog sajta. Ne čekaš moje odobrenje između stranica.

## 1. PRAVILA RADA (vrijede cijelo vrijeme)

1. **Ne završavaj turn dok postoji neodrađena stranica u redu**, osim kad nastupi stop-uslov iz §7. Jedina dozvoljena završna poruka je izvještaj iz §8. Nema "djelimičnih izvještaja", nema "stajem za pregled", nema čekanja na ZELENO.
2. **Red i stanje vodi datoteka** `docs/migration/design/PROGRESS.md` (tabela: # | stranica | status | segmenti gotovi | zadnji commit | vizualni % (3 viewporta) | poznate razlike). Ažuriraš je pri svakom commitu. Ako ti se kontekst ili sesija prekine, sljedeći turn počinje čitanjem AGENT.md i PROGRESS.md i nastavlja od prvog neodrađenog reda. Korisnik može poslati samo "nastavi po PROGRESS.md".
3. **Jedan segment = jedan commit.** Velike stranice dijeli na segmente (§4). Pushaj nakon svakog commita (samo na dodijeljenu granu).
4. **Ne gradi više alate za mjerenje.** Postojeći `scripts/visual-parity` i vizualni workflow su dovoljni; samo im dodaj stranice (konfiguracija). Ne mijenjaj metodologiju, ne traži determinizam, ne popravljaj infrastrukturu mjerenja osim ako te stvarno blokira (tada najviše jedan pokušaj pa dokumentuj i nastavi).
5. **Ne zastajkuj zbog nesavršenstva.** Ako stranica poslije tri iteracije ne postigne ciljeve iz §5, upiši preostale razlike u `docs/migration/design/PARITY-GAPS.md` (stranica | razlika | uzrok | gdje u kodu) i **pređi na sljedeću**. Ne ostaje se na jednoj stranici.
6. Samostalno odlučuj. Pitanja korisniku samo po §7.

## 2. NEPROMJENJIVA OGRANIČENJA (iz ranijih odluka)

- Radiš na svojoj dodijeljenoj grani; push samo tamo, bez force pusha, nikad `main`. Ne deployaš.
- Ne mijenjaj `package-lock.json`, `backend/` ni `mobile/`. Nijedan novi paket koji mijenja lockfile; ako je novi paket nužan, upiši u PARITY-GAPS i nastavi bez njega.
- API `/api/v1` zamrznut; Next koristi isključivo postojeće endpointe (isti oblici kao Vite). Mobilna ne smije osjetiti promjenu.
- **Izgled i ponašanje identični Viteu.** Nema redizajna, novih funkcija, novih boja, razmaka, tekstova ni komponenti. Nema nove lokalizacije (samo postojeći Vite ključevi, bs/en).
- Javni dio je **uvijek tamni** (kao Vite); `ThemeToggle` i svijetla tema na javnim stranicama ostaju iza isključenog feature-flaga.
- `ShowcaseGate`/`/platforma` se koristi i radi se **zadnji**.
- `AdminCommandPalette` ostaje uključena po defaultu (postojala je u Viteu).
- Jedan `<main>` po stranici: `PublicShell` je jedini vlasnik (`flex-1 pt-16`); stranice koriste `div`/`section` s istim klasama. Izuzeci: rute koje u Viteu nisu pod `PublicLayout` (`/live/:id`, `/prijava`, `/platforma`).
- Zaštite koje su već uvedene ostaju: SSR dohvati prosljeđuju klijentsku IP (kao BFF), zajednički cache javnih GET-ova, greška se ne kešira kao prazno, zadnji dobar odgovor se zadržava, nikad tiha prazna stranica (error boundary + server log s endpointom), ISR se ne prerenderira prazno bez backenda.
- Sigurnost: `SafeCmsHtml`, `toSafeVideoEmbedUrl`, `sanitizeNextPath`; kod/QR/plaćanja po pravilima iz F2 (iznos nikad s klijenta, potvrda samo preko backenda, bez tajni u klijentu).

## 3. KORAK 0 — PRIPREMA (jednom, brzo, prije stranica)

0.1 **Referenca.** Vite izvorni kod je na tagu `vite-final` (`git show vite-final:frontend/src/...`, ili `git worktree` u direktorij izvan radnog stabla). Sve izgleda i ponašanja čitaš odatle, uključujući njihove testove (`pages/public/*.test.tsx` i komponentne testove, koji su dokumentovano ponašanje).

0.2 **Housekeeping iz ranijih zadataka (obavezno, bez čekanja):**
   a) **Live cache:** cache javnih GET-ova (30–60 s) NE smije obuhvatiti live podatke. Napravi tabelu endpoint | TTL | razlog; utakmica uživo, događaji, komentari uživo, live status, rezultat, sastavi tokom utakmice = bez keša ili najviše 2–3 s. Nepoznati endpointi zadano ne keširaju. Test: promjena rezultata na mock backendu vidljiva bez čekanja.
   b) **CI:** postojeći test koji očekuje `<main>` u pojedinačnoj stranici ažuriraj na novu strukturu (jedan `<main>` u `PublicShell`), uz obrazloženje u commit poruci; ne briši asercije.
   c) **Shell ostaci:** otvoren meni na 768 px (40% razlike, 18 landmarkova bez para) i ostali nepodudarni landmarkovi shella; ispravi prema Vite `PublicLayout`/`Sheet` ponašanju (Vite: hamburger vidljiv do `lg`, desktop meni od `xl`; raspon 1024–1279 prenesi 1:1, ne popravljaj). Ako ne stigne u par minuta, upiši u PARITY-GAPS i nastavi.

0.3 **Asseti.** Inventar svih slika/ikona/fontova/tekstura koje javne stranice koriste u Viteu (`frontend/src/assets`, `frontend/public`) i provjera da postoje u `frontend-next/public` (ili se importuju). Dostavi nedostajuće (grb, hero, teksture, ikone, favicon, OG slike). Bez novog paketa.

0.4 **Seed za mjerenje.** Vizualno poređenje radi nad E2E seedom. Provjeri da seed ima smislen sadržaj za svaku stranicu (utakmice uživo i završene, tabela, igrači, galerija s albumima, muzej, sponzori po tierima, trofeji, vremenska linija, kuća slavnih, CMS home widgeti, vijest s galerijom i komentarima). Dopuni **samo E2E seed** (ne produkcijske podatke) tako da obje strane prikazuju isti sadržaj. Prazno stanje se mjeri zasebno.

0.5 **Prošireni vizualni workflow:** u konfiguraciju `scripts/visual-parity` dodaj sve javne rute iz §4 na 375/768/1280, tamna tema, uz postojeći selektor spremnosti i maskiranje dinamike. Jedan puni vizualni run radi **poslije svake grupe od 3–4 stranice**, ne poslije svake stranice (jedan run ≈ 11 min).

## 4. REDOSLIJED (iz `PAGES-ORDER.md`; segmentiraj velike stranice)

Redosljed: 1 shell ostaci (0.2c) → 2 Početna i CMS widgeti → 3 Vijesti → 4 Vijest → 5 Match centar → 6 Live centar → 7 Liga → 8 Tim → 9 Klub → 10 Igrač → 11 Članstvo → 12 Ulaznice → 13 Galerija → 14 Galerija detalj → 15 Muzej → 16 O klubu → 17 Kuća slavnih → 18 Sponzori → 19 Trofeji → 20 Kontakt → 21 Pretraga → 22 Aplikacija → 23 Prijava → 24 Monri povratak → 25 Odjava newslettera → 26 CMS stranica `/p/:slug` → 27 Platforma/showcase (zadnja).

Dijeljene komponente portiraj jednom, kad ih prva stranica zatreba, tačno iz Vite izvora (`components/public`, `components/team`, `components/match`, `components/live`, `components/ticketing`, `components/membership`, `components/news`, `components/gallery`, `components/search`, `components/seo`, `components/common`, `components/ui`). `Seo.tsx` → Next `metadata` / `generateMetadata` (title, description, canonical, OG, JSON-LD identično Viteu).

Velike stranice (L) radiš po segmentima iz `PAGES-ORDER.md` (npr. Početna: `PageRenderer`/registry → hero i match dock → vijesti → ostali widgeti po tipu; Match centar: hero/rezultat → događaji/sastavi/statistika → komentari/povezano; Liga: hero/filter → raspored/rezultati → tabela). **Jedan segment = jedan commit.**

## 5. PROTOKOL PO STRANICI (bez čekanja na odobrenje)

Za svaku stranicu, redom:

1. **Kratki zapis** (`docs/migration/design/<stranica>.md`, najviše 1 ekran, piši iz Vite koda i testova): ruta i pristup; hijerarhija sekcija i komponenti (Vite fajlovi); endpointi i polja; stanja (učitavanje, prazno, greška, 404, bez slike, dugi tekstovi); interakcije (klik, tabovi, filteri, modali, tastatura, fokus, hover, animacije, sat uživo, formulari i validacije); SEO/meta; a11y; linkovi (ulazni/izlazni). Ovo je radni popis za tebe, ne za moje odobrenje.
2. **Portiraj 1:1**: kopiraj JSX strukturu, Tailwind klase, tekstove i redoslijed iz Vite komponenti; mijenjaju se samo sloj podataka (server komponenta ili BFF umjesto React Queryja), routing (`next/link`, `next/navigation`) i meta; `use client` samo za dijelove koji traže klijentsko ponašanje. Slike kroz `next/image` samo ako izgled ostaje isti; inače običan `img` kao Vite.
3. **Portiraj Vite testove ponašanja** te stranice kao Next testove (render/ponašanje). Ne oslabljuj asercije.
4. **Samoprovjera po metrikama** (koristi JSON izlaz vizualnog workflowa, ne gledaš slike): visina stranice Vite vs Next, razlika po trakama od 100 px (nađi gdje divergencija počinje), landmarkovi bez para, razlika computed stilova (font, boja, razmaci, pozadina). Ispravljaj dok ne postigneš ciljeve ili ne istekne budžet iteracija (§1.5).
   **Ciljevi po stranici i viewportu (tamna tema):** visina unutar ±3% od Vitea, nijedan landmark bez para, računske razlike stilova zanemarive, pixelmatch ≤ šum + 3 p.p. (stroži cilj kasnije). Prazna/greška/učitavanje stanja moraju postojati i izgledati kao u Viteu.
5. **Zeleni gate prije commita:** lint, typecheck, build, relevantni testovi, axe bez novih povreda, bez horizontalnog overflowa na 375/768/1280, nema greške u konzoli. Puni E2E nakon svake grupe; cilj je da se ne pogorša baseline (poznati padovi: axe all-routes, dva login 429, overflow 1280).
6. Ažuriraj `PROGRESS.md` i kolonu "vizualni paritet" u matrici 03 kao `IMPLEMENTIRANO (neverifikovano)` s izmjerenim brojem; status `PRIHVAĆEN` postavlja samo korisnik.

## 6. ZAŠTITA OD GREŠAKA KOJE SU VEĆ NAPRAVLJENE

- Nikad `catch → prazno` za dohvat podataka; bacaj grešku i logiraj endpoint i status.
- Nikad tvrdo upisan Socket.IO path/namespace; koristi `browserRealtimeConfig()` (prod: path `/backend/socket.io`, namespace `/realtime`). Postoji AST guard.
- Nikad `<main>` u stranici (guard).
- Nikad `Date`/`toLocale*` izravno u javnim rutama (koristi postojeći helper s fiksnom zonom Europe/Sarajevo) zbog hydration grešaka.
- Dinamičke rute: nepostojeći resurs → `notFound()` (HTTP 404). Stari URL-ovi koji se mijenjaju imaju 301.
- Stranice koje ovise o backend podacima ne smiju ovisiti o živom backendu pri `next build`.

## 7. JEDINI STOP-USLOVI (tada stani i objasni, inače NASTAVI)

(a) trebaš izmjenu API-ja, `backend/`, `mobile/` ili lockfilea; (b) potrebna je tajna ili pristup koji nemaš; (c) radnja je destruktivna ili dira produkciju; (d) rad je blokiran izvan tvoje kontrole dulje od jednog pokušaja (npr. GitHub runner nedostupan) — u tom slučaju nastavi sa stranicama koje ne zavise od toga i ostavi samo taj dio u PROGRESS.md.
Nedostatak vremena nije stop-uslov: ažuriraj `PROGRESS.md` i nastavi u sljedećem turnu.

## 8. ŠTA ISPORUČUJEŠ NA KRAJU (jedan izvještaj, kad su svih 27 redova obrađeni)

1. `PROGRESS.md` (sve stranice, status, vizualni % za 375/768/1280, poznate razlike).
2. `PARITY-GAPS.md` (sve što nije postignuto uz uzrok).
3. Tabela vizualnog presjeka: stranica | 375 | 768 | 1280 | razlika visine | landmarkovi bez para; link na artefakt posljednjeg punog vizualnog runa.
4. Lista commitova, run ID-evi CI/E2E/vizualnog, presjek E2E (prošlo/palo/flaky) u odnosu na baseline.
5. `git diff d3f9013b -- package-lock.json backend/ mobile/` (mora biti prazan).
6. Env varijable za preview/staging: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_REALTIME_URL`, `NEXT_PUBLIC_SOCKET_IO_PATH=/backend/socket.io`, `INTERNAL_API_URL`.
7. Šta nije provjereno (npr. kamera, plaćanje u sandboxu, ponašanje na živom Coolifyju).

Počni od §3 (korak 0) i nastavi bez zaustavljanja do §8.
