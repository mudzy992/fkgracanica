## Revert početne — 0aaa9073

Novi revert commit vraća hero i CTA dijelove `0da7f749` i match dock `df96ae81`; gold sponzori ostaju. Nakon njega jedino mjerenje `50665757695` (375) **8,789146%**, `50665760510` (768) **2,854501%**; Vite–Vite 0 / 0%. Na dvije decimale prethodni presjek 8,79 / 2,85% je vraćen (sirova odstupanja su vrlo mala). Dijagnostički JSON 100px niz objavljen je u anotacijama; opis ostaje u PARITY-GAPS. Klub čeka korisnikove backend odgovore.

## Početna: jedan pokušaj iz 100px traka — df96ae8

Prethodni run `50392518828` (`193a898`) na 375: prvi pixelmatch >0,5% u dostupnim trakama je 800–900px (0,803%); 768 ista traka 1,306%. Raniji stripovi 0–1700 su dostupni kroz anotaciju, a potpuni artefakt nije dostupan iz sandboxa (EOF). U tom području je hero match dock. Usklađen je dokazani Vite CSS: neispravni Vite rgba border ne nadjačava `border-white/10` linka, dok je Next ranije nametao plavu granicu; ostale korisničke hero/CTA izmjene ostaju.

Jedino naknadno mjerenje: `50663018053` 375 = **10,988%**, Vite repeat 0%; `50663021019` 768 = **5,208%**, Vite repeat 0% (raniji 768 Vite repeat bio je 0,348%). Ranije 8,789 / 2,854% izmjereno je prije korisničkih hero/CTA izmjena u `0da7f74`, stoga promjena nije izolirana isključivo na granicu docka. Nova traka 375 100–200px već je 14,683%; još nije postignut paritet. Nema druge iteracije. Klub 500 ostaje na čekanju korisnikovog server loga.

## Korisničke vizualne ispravke: početna 375 i gold sponzori

- Po korisničkoj povratnoj informaciji mobilni hero naslov je povećan na 36px, a minimalna visina hero bloka smanjena za 32px ispod 640px; veći breakpointi ostaju isti. Korisnikov opis nije sadržavao referentni screenshot/izmjerene vrijednosti: ovo je ciljana prilagodba, ne tvrdnja izmjerene identičnosti. U arhiviranom `vite-final` izvoru klase za hero prethodno su bile jednake Next klasama.
- Ispod kartica vijesti na mobilnoj širini dodan je CTA „Sve vijesti” za neprazan feed; koristi postojeći sanitizirani CMS URL ili `/vijesti`. Postojeći gornji CMS link je zadržan. Gold logotipi povećani su s 56/64px na 64/80px; ostali tierovi nisu mijenjani.
- Lokalno: typecheck, produkcijski build, CMS SSR smoke (uključuje CTA nakon kartice) i 250/250 unit testova prošli. Nije provedena browser/vizualna provjera; korisničko odobrenje ostaje potrebno.

## Neutralno čekanje slika i fontova — 193a898

Ciljani runovi: layout `50392514247`, početna `50392518828`, liga `50392523514`, igrač samo 375 `50392527583`; svi uspješni. Pixelmatch 375/768/1280: layout 0,001/0,001/0,441%; početna 8,789/2,854/1,818%; liga 0,510/0,393/0,416%; igrač 375 0,180%. Vite repeat exact šum je 0 osim početna 768 **0,348%**; rezultat nije označen pouzdanim paritetom.

Prethodni log je locirao Next zastoj u `fonts-and-image-decode`: kod je prvo čekao `document.fonts.ready`, potom `Promise.all` na `image.decode()` svih slika. Taj log nije razdvajao ta dva čekanja, pa konkretni krivac nije dokazan. Novo jednako pripremanje obje strane postavlja eager/sync, skrola i ograničava čekanje; u svih 10 novih mjerenja fontovi su prijavljeni učitanima, sve slike complete i nema settle timeouta. To ne dokazuje koji je od starih await-ova visio. Brojke su mjerenje promijenjenim postupkom, ne direktno uporedive s ranijim screenshotima. Klub 500, muzej i admin backlog nisu dirani.

## RBAC storageState i odvojeni vizualni procesi — 871d352–f74b823

- Sedam sintetičkih računa dobija zaseban realni UI login u setupu; šest RBAC testova koji provjeravaju login i logout zadržavaju vlastitu stvarnu prijavu. Stanja su u privatnom privremenom direktoriju izvan repozitorija i brišu se na kraju; ne uploaduju se. Brojač na sintetičkom nginx proxyju prijavio je **13 POST /api/auth/login** u punom runu `50143847394` (i `50139837659`). Prije promjene nema pouzdanog broja: log `50130694007` je nedostupan (EOF), zato nema izmišljene usporedbe.
- Testni compose izdaje 60-minutni access JWT; samo snimka testnog cookieja poravnava rok sa istekom potpisanog JWT-a. To je potrebno jer normalni 15-minutni cookie i jednokratni rotirajući refresh token ne mogu biti sigurno kopirani u više izoliranih konteksta. Ovo **nije** test produkcijskog isteka/refresh sesije; produkcijski kod i konfiguracija nisu mijenjani. Testni setup čeka novi prozor rate limita prije zasebnih login testova.
- Puni E2E `50143847394` (`f74b823`): 56 passed, 7 failed, 1 flaky. Authenticated overflow na 375 i axe testovi za članski portal i redarski skener prošli su u desktop i mobile projektima; na članskom portalu potvrđene vidljive regije „Digitalna članska kartica” i „Moje ulaznice”. Axe obuhvata cijelu prikazanu stranicu, a ne otvoreni QR dijalog. WCAG matrica i dalje prijavljuje prethodno dokumentirane admin i javne nalaze/nepregledane rute. Ostali padovi: klub 500; tri mobilna javna testa (429, skriven sadržaj i Android endpoint 500); oba premium jezička testa očekuju Museum; jedan flaky timeout font testa. Nije mijenjana asercija jezika niti implementacija prijevoda. CI `50143847289` prošao; lokalni typecheck i 247 unit testova prošli.
- Po jedan OS proces za svaki par stranica/viewport. Prvi pokušaji layout `50139871101`, početna `50139876577`, liga `50139882191` završili su procesnim timeoutom u Vite fazi styles/evaluate. Dodat je Vite-only tretman još neučitanih lazy slika, bez promjene Nexta ili provjera stabilnosti. Novi layout `50143861780`, početna `50143866499`, liga `50143871342` na sve tri širine završavaju timeoutom u **Next** `fonts-and-image-decode`; `page.evaluate` javlja zatvorenu stranicu nakon što timeout prekine proces, a ne dokaz spontanog browser crasha. Igrač 375 u `50139902693` isto Next timeout; njegove 768/1280 snimke uspjele. Dalje mijenjanje Next hvatanja nije urađeno jer je zahtjev dopuštao intervenciju samo na Vite referenci.
- Ostali runovi: tim `50139889155`, članstvo `50139909128`, sponzori `50139914146`, trofeji `50139926573`; njihove brojke su u tabeli PROGRESS. Klub čeka korisnikov server log iz `50128403601`; nema nagađanja o 500.
- Muzej nakon rollbacka: `50139932145`, potvrđeno `50142246178`: 2,702 / 2,360 / 1,804%, identično 2,70 / 2,36 / 1,80%; Vite repeat 0. JSON 100px trake: 375/768 prvi po jedan različit piksel u 0–100, prva značajna traka >=0,5% 300–400 (2,531% / 0,699%); 1280 već 0–100 (1,873%, zajednički header), potom 300–400 0,409%, 400–500 0,493%, 500–600 2,980%. Same trake ne dokazuju koji konkretni Vite stil je odgovoran; nema pouzdano utemeljene dodatne iteracije, pa razlika ostaje u PARITY-GAPS bez nagađanja. Na GitHub anotacijama duge liste traka su skraćene; puni JSON i snimci su u artefaktu runa, čiji blob u ovom sandboxu vraća EOF.

# Ranije bilješke iz PROGRESS.md

# Javni sajt — red rada

Referenca: `vite-final` (0f799ff). Statusi nisu korisničko prihvatanje. Vizualne vrijednosti su Vite→Next pixelmatch za 375/768/1280; `—` znači nemjereno. Ovaj fajl se ažurira uz svaki segment; zadnji commit je opisan oznakom segmenta jer se hash commita koji sadrži sam fajl ne može unaprijed upisati.

Početne vrijednosti: vizualni run 48732818710, treći capture; Vite ponovljeni snimak na nekim redovima nestabilan. Nema korisničkog odobrenja. RED/GREEN cache testovi i CI status ranijih commitova zadržani u historiji.

CI 48843711673 uspješan; vizual 48843711646 uspješan; E2E 48843711665: 56 očekivanih, 6 neuspjelih, 1 flaky; prethodni 48840452821: 56/6/1, slični timeouti i kontrast, bez potvrđene regresije iz zadnjih segmenata.

CI 48848580296 uspješan; vizual 48848580293 uspješan; E2E 48848580303: 58 prošlo, 5 palo, 0 flaky (kontrast, ISR i RBAC timeouti iz ranijih runova).

CI/E2E za b5220893 i vizual za zadnje segmente bili su u toku pri provjeri; stariji CI/E2E otkazani, vizual 7a002d15, eb430575 i cf14396c uspješan.

CI/E2E za ad437e99 bili su u toku pri provjeri; stariji CI/E2E otkazani, vizual dbdf7b9a i a6b01012 uspješan; noviji vizualni runovi su bili u toku.

Provjera CI/E2E/vizualnih runova pri početku turna: GitHub API je dvaput vratio EOF; rezultati nisu dostupni, ponovo provjeriti u idućem turnu.

Push commita 799439dd nije uspio: GitHub TLS handshake prekinut; lokalni commit ostaje na dodijeljenoj grani i treba push.

Push commita d726b920 također nije uspio zbog GitHub TLS prekida; oba prethodna commita ostaju lokalno na zadanoj grani.

Push commita 7313741f nije uspio zbog GitHub TLS prekida; tri commita ostaju lokalno i treba ih pushati.

Push commita bf6f1e2a nije uspio zbog GitHub TLS prekida; lokalni commitovi od 799439dd trebaju push.

Push commita 1b8acdd1 nije uspio zbog GitHub TLS prekida; lokalni commitovi od 799439dd trebaju push.

Pregled e59685fd: CI 48883541175 i vizual 48883541202 uspješni; E2E 48883541180 ima 49 prošlih, 13 neuspjelih i 1 flaky (uključujući hydration, kontrast, overflow i shell). Detaljni log i artefakt nisu dohvatljivi (EOF); uzrok dodatnih padova nije utvrđen i zahtijeva provjeru, bez tvrdnje da je baseline. Raniji nezapushani commit objekti nisu preživjeli rekonstrukciju workspacea; postojeće promjene su provjerene prema udaljenom e59685fd i ponovo sačuvane u oporavnom commitu.

Provjera b05a6a8d: CI, E2E i vizualni runovi su bili u toku. Tim hero: lint, typecheck, unit, build, SSR i auth-proxy prolaze; postojeće Hall a11y lint upozorenje ostaje. Hero koristi jači kontrast teksta nego Vite; animacija nije portirana. Izbor sezone ostaje sljedeći segment.

Provjera 5ee593d4: CI, E2E i vizual u toku; b05a6a8d CI/E2E otkazani, vizual u toku. Tim izbor sezone: lint, typecheck, unit, build, SSR i auth-proxy prolaze; browser izbor i vizual nisu provjereni. Nakon neuspješnog klijentskog dohvata zadržava se zadnja statistika.

Tim formacija: portirani responsive teren, igrači i prazni slotovi; lint, typecheck, unit, build, SSR i auth-proxy prolaze. Vizual, axe i overflow u browseru nisu provjereni.

Tim roster: strijelci, klupa i igrači po pozicijama; lint, typecheck, unit, build, SSR i auth-proxy prolaze (postojeće Hall upozorenje). Prikaz animacija i klijentski izbor sezone nisu browser-testirani.

Klub hero: agregatni public endpoint, lokacija, KPI i link na tim; lint, typecheck, unit, build, SSR, 404 i auth-proxy prolaze. Radi postojećeg testa kontrasta korištene su adaptivne boje umjesto Vite white/opacity; animacije i browser/vizual ostaju neprovjereni.

Klub stadion/sastav/statistika: lint, typecheck, unit, build, SSR, 404 i auth-proxy prolaze; vizual i interakcije nisu browser-verificirani. Spotlight trenutno bira igrače iz slotova umjesto cijele liste profila.

CI regresija: `public-isr-build.mjs` nije odražavao oblik kalendara/izdanja uveden portom Lige; fixture sada uključuje ligu i provjerava edition ID bez slabljenja zahtjeva. Lokalni test prolazi. `matchCenterShareMeta` nije imao fiksnu Sarajevo zonu; ispravljeno i testirano u UTC i New York. Ovo nije dokaz da je E2E hydration pad riješen. E2E 48953724151 attempt 1: 49 prošlo, 14 palo, 0 flaky; test club-profile se vratio u odnosu na 48883541180; izvještaj nije dostupan osim skraćenog sažetka, puni log EOF. E2E rerun (isti ID, attempt 2) pokrenut jednom, bez čekanja.

Liga: `Date.now()` u odabiru narednog meča premješten iz rendera u effect (inicijalni render determinističan); unit, lint, typecheck, build, ISR recovery i SSR prolaze. Nije dokazana veza s E2E hydration padovima detaljnih ruta.

Klub takmičenja: kalendar, kola, utakmice i tabela sa postojećim modul-flagom; lint/typecheck/unit/build/ISR/SSR/404/auth-proxy prošli, browser interakcije i axe nisu provjereni. Tri API zahtjeva dijele stanje greške, za razliku od odvojenih Vite queryja.

Igrač hero: public profil endpoint, pozicija, broj, fotografija i klub; lint, typecheck, unit, build, ISR, SSR, 404 i auth-proxy prošli. Kontrastni test zahtijeva adaptivni tekst i sm:flex-row; browser/vizual nije provjeren. Jedini ponovni E2E pokušaj 48953724151 otkazan zbog narednih pushova; uzrok hydrationa/club-profile ostaje nepotvrđen.

Igrač biografija/statistika/historija: lint, typecheck, unit, build, ISR, SSR, 404 i auth-proxy prolaze; datum je u Sarajevo zoni. Historija se dohvaća na serveru, pa loading/greška nisu identični Vite queryju; browser i vizual nisu provjereni.

Članstvo hero: PageHeroHeader za gosta prenesen; uklonjene nedokazane statične cijene/popusti. Postojeća potvrda plaćanja nije mijenjana. Lint/typecheck/unit/build/ISR/SSR/auth-proxy i F2 membership integracija prolaze; račun/forma i browser ostaju.

Članstvo FormShell: naslov i raspored reaguju na postojeći auth rezultat bez dodatnog auth dohvata; jedan h1. Nije mijenjan postupak potvrde plaćanja. Lint/typecheck/unit/build/ISR/SSR/F2 membership/auth-proxy prolaze; browser/axe/vizual nisu provjereni.

Sigurnost članstvo/ulaznice: RED/GREEN za sanitizaciju povratne putanje, isteklu sesiju i izostanak izmišljene cijene; BFF mock integracija potvrđuje 401/404 za tuđu narudžbu/ID i bez QR-a, ne zamjenjuje test stvarnog backenda. Postojeći testovi potvrde, duplog submit-a i refresha prolaze. Lint/typecheck/unit/build/ISR/SSR/F2/auth-proxy prolaze. CI 48983804558 uspješan, vizual 48983804566 bio u toku; E2E se ne pokreće.

Članstvo profil: slika i live obavijesti preko postojećih BFF ruta, bez tokena u JS. RED/GREEN BFF mock provjerava multipart, izmjenu/brisanje slike i postavke. Unit/lint/typecheck/build/ISR/SSR/F2 i auth-proxy prolaze; pravi browser i backend nisu provjereni.

Članstvo pregled: status, sljedeća utakmica i nepročitane obavijesti preko postojećih BFF endpointa; greške ne prikazuju izmišljene brojeve. Lint/typecheck/unit/build/ISR/F2/auth-proxy prolaze, browser/axe/vizual nisu provjereni.

Članstvo tabovi: narudžbe, dozvoljene akcije i aktivna sezonska karta koriste BFF i backend statuse; potvrda cijene je serverska, submit zaštićen. Prikaz zasad ponovo koristi postojeću Next listu narudžbi, a ne Vite grupisanje/dijalog; potrebno portirati. Lint/typecheck/unit/build/F2/auth-proxy prolaze; browser, vizual, stvarni backend i axe nisu provjereni.

Članstvo digitalna kartica: Vite raspored i offline HTML/print, QR samo uz aktivan backend status; tekst u dokumentu escapeovan. QR uvećanje je inline umjesto Vite dijaloga. Lint/typecheck/unit/build/ISR/F2/auth-proxy prolaze; browser/axe/vizual i stvarni backend nisu provjereni.

QR ulaznice: dijalog dohvaća narudžbu kroz postojeći BFF GET /ticketing/orders/:orderId, provjerava ID i plaćeni status ulaznice; nakon zatvaranja komponenta se uklanja i zahtjev prekida. Backend nema GET po ID-u ulaznice; postojeći order endpoint dopušta i ticketing.manage, dok običnom drugom korisniku vraća 404. RED→GREEN unit test, render odbijenog rezultata i mock-BFF integracija za drugog korisnika prolaze; nije dokaz stvarnog backend okruženja. Vite modal efekti portirani, browser/axe/fokus/scroll i vizual nisu verificirani, lista koristi dugme umjesto Vite QR thumbnaila; grupisanje ostaje. Lint/typecheck/unit/build/ISR/F2/auth-proxy prošli; lint dva modal warninga. CI 48985501438 i vizual 48985501416 success; E2E 48985501404 failure, bez reruna.

Vizualna verifikacija: 48999419486 i 49001257990 djelimično uspješno izmjerili 13/14 traženih stranica na 3 širine, zatim workflow neuspješan prije Kluba; log i artefakti EOF. Drugi run koristio isti način mjerenja, samo izmijenjen redoslijed. Popravci 4 od 5 najvećih prema JSON-u; Kontakt uzrok nepotvrđen. Ponovljeno ciljano mjerenje slijedi. Lokalno lint/typecheck/unit/build/F2/auth-proxy/ISR i testovi metrika prolaze.

Ciljano ponovno mjerenje 49003683134 (bf8ef8bd) success: gostujuće ulaznice i članstvo sada 0,02–0,21%, Match 0,78–1,96%, početna 1,78–7,16%; Kontakt ostaje 2,47–4,45% i bez dokazanog uzroka. Mjerenje ne pokriva prijavljene tokove. Klub profil i dalje nema rezultat; nisu dokazani ni konzolni uzroci ni konkretni axe/overflow elementi. Lokalni lint/typecheck/unit/build/F2/auth-proxy/ISR prolaze.

Verifikacija: pokrenut izolovani ciljani Klub run 49005530667; bogat opt-in E2E vizualni seed i mjerenje članskog storageState dodani, DB i browser izvršavanje zasad neprovjereni (Docker nedostupan, prisma engine download TLS); bez čekanja na CI. Match/Live neupareni su sr-only h1; Kontakt uzrok nije izolovan.

Galerija lista: Vite hero, šest bento rasporeda, fallback bez slike, broj i link; SSR mock test i stvarni HTTP 404 detalja prolaze uz lint/typecheck/unit/build/ISR. Segmentni loading.tsx uklonjen nakon što je izazvao soft-404 detalja; animacije, loading i browser/axe/vizual ostaju.

Galerija detalj: Vite hero, SafeCmsHtml opis, postojeći foto bento i pravi 404; mock HTTP provjerava prikaz/putanju i uklanjanje script taga. Hero koristi adaptivne boje i next/image radi postojećih guardova; lightbox se još razlikuje. Lint/typecheck/unit/build/ISR i 7 dinamičkih 404 prolaze; browser/axe/vizual neprovjereni. Klub 49005530667 neuspješan, JSON prazan, log EOF.

Galerija detalj lightbox: Vite izgled i navigacija bez kruženja, Escape/strelice, klik pozadine, fokus i scroll cleanup. Pure unit test granica i statička provjera lifecycle, mock SSR/404, lint/typecheck/unit/build/ISR prošli; ponašanje u browseru i axe nisu verificirani.

49005827168: uspješno podignut izolovani stack s E2E_VISUAL_FIXTURES=1 i prijavom odvojeno za Vite/Next; rezultati i ograničenja u tabeli. 49005824651 otkazan, bez brojeva za bogati seed. E2E 49006528454 failure, anotacija E2E-REPORT-TOO-LARGE, tragovi ne dokazuju uzrok; ne tvrditi regresiju niti uspjeh. CI 49006528575 success. O klubu cold open: lint (2 postojeća warninga), typecheck, 235 unit, build, ISR i SSR test cold open/sort plus 7 HTTP 404 prošli; browser/axe nisu provjereni.

O klubu film: poglavlja, era progress i reducirano kretanje, SafeCmsHtml opis i proširenje; lint/typecheck/235 unit/build/ISR/7 HTTP 404 i SSR sanitizacija prošli, dva poznata warninga. Browser, axe, parallax i animacije nisu potvrđeni.
Ispravka SSR sigurnosne provjere: prvi test nakon filma pao je jer je obuhvatio i React Flight skripte s escape-ovanim ulaznim stringom; provjera aktivnog markup-a bez skripti te odvojena provjera aktivnog script taga sada prolaze, kao i lint/typecheck. Raniji zapis o prolazu te konkretne provjere vrijedi tek nakon ove ispravke.

O klubu coda: slike poglavlja, baština i linkovi, SSR mock uključuje prazan hall i veze; lint/typecheck/unit/build/ISR i 7 HTTP 404 prošli, browser/axe/vizual ostaju.

Sponzori hero: lint/typecheck/235 unit/build/ISR/7 HTTP 404 i SSR mock hero prošli; browser/axe i vizual nisu provjereni.

Sponzori tierovi: Vite gridovi i general hero, sigurne vanjske veze, fallbacki; next/image guard premješten na stvarnu komponentu bez uklanjanja asercija; lint/typecheck/235 unit/build/ISR i SSR uključujući sigurnu vezu prošli. Browser/axe/vizual nisu provjereni.

Trofeji hero: lint/typecheck/235 unit/build/ISR i SSR mock prošli; browser/axe/vizual i motion nisu provjereni.

CI prethodnih segmenata: 49046269033 success, vizual 49046269095 cancelled, stariji runovi za 8a4767a7–62fd44fc otkazani. E2E 49046269024 failure: anotacija 40 passed/3 flaky, puni izvještaj 59 dijelova nije objavljen; axe i overflow navedeni bez konkretnih elemenata, /clubs/own invalid-json u logu bez pripisivog uzroka; nema dokaza da su novi segmenti uzrok, nije nagađana popravka. Trofeji showcase/kartice: lint/typecheck/235 testova/build/ISR/SSR mock (uključujući sanitizaciju) i sedam HTTP 404 prošli; browser/axe/vizual nisu pokrenuti.

Pretraga hero/form: Vite tekst, Enter GET i prazno stanje; SSR test upita s HTML payloadom, lint/typecheck/unit/build/ISR i HTTP testovi prošli. Faceti i browser provjera slijede.

Pretraga faceti: osam kategorija, sigurno kodirani URL-ovi, server paginacija; lint/typecheck/unit/build/ISR i SSR fixture filtera, paginacije, nedostajućeg slug-a i escape-a prošli; browser/axe/vizual nisu provjereni.

Aplikacija hero/izdanje: proxy APK i QR na javnom originu; lint/typecheck/unit/build/ISR prošli. SSR mock 404→izdanje/link prvo pao zbog React comment separatora u 2 MB, nakon ispravke asercije prošao; browser/QR/axe nisu provjereni.

Aplikacija vodič: Vite šest koraka i ilustracije s BS/EN tekstom; fallback naziv kluba, bez podešenog grba. lint/typecheck/unit/build/ISR i SSR prošli; browser/QR/axe/vizual nisu provjereni.

Prijava: Vite standalone kartica, validacija i redirect prijavljenog, sanitizacija i BFF sačuvani; lint/typecheck/235 unit/build/ISR, F0 sigurnost i 404 mock prošli. Nisu provjereni browser/axe i autentikacija nad živim backendom.

Monri: vizualni bridge, allowlist/BFF, backend potvrda i neutralna cancel poruka; postojeća uspješna idempotentnost zadržana. API ne daje dokaz otkazivanja/failure status, dokumentovano kao bloker bez izmjene backenda. lint/typecheck/unit/build/F0/F2/ISR i test neutralne poruke prošli; live Monri nije provjeren.

Newsletter odjava: Vite neutralna stanja, no-referrer i bez analytics na token ruti; unit/typecheck/lint/build/ISR i SSR mock nevalidno/uspješno prošli. Next Flight sadrži searchParams, access log redakcija upstreama nije provjerena; browser/axe/vizual nisu provjereni.

CMS: Vite prazan renderer, SafeCmsHtml za oba HTML widgeta i stvarni 404; lint/typecheck/unit/build, dvojezični HTTP CMS/XSS smoke, ISR i 7 404 prošli. Browser/axe/vizual nisu provjereni.

ShowcaseGate: zadano isključen, hidden SSR ostaje i u showcase načinu, greška flagova vidljiva bez javnog flasha; lint/typecheck/unit/build/ISR i 404 prošli; browser/axe/vizual nisu provjereni.

Showcase chrome: Vite navigacija i breakpointi, login i dinamični favicon s cleanupom; lint/typecheck/unit/build/ISR i SSR mock prošli. Browser/axe/vizual nisu provjereni.

Showcase hero: Vite hero, device mockovi, pozadina i reduced-motion CSS, lint/typecheck/unit/build/ISR/HTTP prošli; browser/axe/vizual nisu provjereni.

Showcase Surfaces/Journey: Vite struktura i mockovi, statičan ulaz bez motion animacija; lint/typecheck/unit/build/ISR i SSR fixture prošli, browser/axe/vizual nisu provjereni.

Showcase katalog/mobile/uloge/roadmap: Vite struktura i mockovi, ulazne animacije nisu portirane; lint/typecheck/unit/build/ISR i SSR mock prošli, browser/axe/vizual nisu provjereni.

Showcase CTA: Vite raspored i copy usklađeni uz zadržane pristupačne forme i BFF, lint/typecheck/unit/build/ISR i SSR mock prošli; bez browser/axe/vizual potvrde, ulazne animacije i detalji CTA ostaju razlika.

### Nastavak nakon 49179818491

Na 67f3dc0 CI 49179818496 uspješan; E2E 49179818491 56/8/0; visual 49179818515 neuspješan. Lokalni streamani HTML test crveno 2 main → zeleno 1; build, CMS HTTP, ISR, main guard i typecheck prošli. Fallback zadržava AuthProvider. Provjeren `vite-final` literal naslova Kuće slavnih. Seeded club test proširen stvarnim endpoint envelope provjerama, ali runtime 500 uzrok nije utvrđen. Pregled javnih ugovora i nesigurnosti u PUBLIC-CONTRACTS.md; `own` null/prazno otvoren. Vizualne grupe i parcijalni failure izvještaj imaju samo lokalne unit testove, seed rute i stvarni run nisu validirani. Dijeljeni RBAC storage state i stvarno mjerenje login zahtjeva ostaju nezavršeni; nema tvrdnje da je 429 otklonjen.

### Javni ugovori i dijagnostika (nastavak)

CI 49358696667: pao auth/BFF integration na SSR guardu, lokalna reprodukcija pokazuje `PublicShell + /kontakt` expected 1 main, dobiveno 0; puni CI log nije dostupan kroz blob endpoint. E2E 49358696460: 57 prošlo / 7 palo / 0 flaky; konkretni tekst u check anotacijama (club 500, contrast, 3 auth/429, 2 language `/tim`). Visual 49358696368 proizveo parcijalne grupisane rezultate. Own-club null/empty ispravljen RED→GREEN, 429 ostaje greška, typecheck i build prošli. Dijagnostika parsera namjerno otkriva samo ograničenu redaktovanu strukturu tijela, ne vrijednosti; CI ispisuje frontend tail kada E2E padne. RBAC storageState odgođen u PARITY-GAPS.

Na `afad99c`: CI 49365044382 pao na unit testovima (harness je očekivao `Response.json` i stare status-only logove); lokalno usklađen sa stvarnim `Response.text` i tačnim novim redaktovanim formatom, bez uklanjanja asercija, svih 242 unit testa prošla. E2E 49365045015: 58 prošlo / 6 palo / 0 flaky (club, WCAG matrica, admin/mod login, dva `/tim` language). Lokalne promjene izoliraju query Suspense kako bi SSR `/kontakt` ponovo imao tačno jedan main, bez mijenjanja main guarda; build, auth/BFF, CMS SSR, ISR, own-club, lint i typecheck prolaze. Browser showcase/no-flash tek čeka E2E provjeru. Grupisani visual dispatchovi na afad99c su u toku; dva uspješna: 49365068698 (news/article/match/live), 49365106444 (login/monri/unsubscribe/cms).

Grupni visual rezultati afad99c iz tekstualnih check anotacija: 49365068698, 49365096053, 49365106444, 49365113444 uspješni; 49365060968, 49365076534, 49365083854, 49365089424 parcijalni/neuspješni (zatvoren browser/context, prekinute grupe). Sve širine i vrijednosti u VISUAL-AFAD99C.md. Mjerenje prethodi naknadnoj izolaciji SSR query boundary.

CI 49367393961 na 5d8c10d uspješan; E2E 49367393965 57/7/0. Pali: seeded club 500; contrast matrix; tri responsive testa čekaju login; desktop i mobile premium language čekaju `First team` naslov. Redaktovana parser dijagnostika i frontend log tail uključeni; za club čekati log korisnika. Grupni pixelmatch izvještaj se odnosi na afad99c prije SSR popravka.

Istraga preglednika: 27 odvojenih Chromium procesa na 8f6c2be (9 stranica × 3 širine), bez page crash/pageerror; HTTP 500 club je poznat i bez zaključka o uzroku. DOM/heap/posljednji zahtjevi, console i aborted zahtjevi u BROWSER-DIAGNOSTICS.md. Ovo ne dokazuje uzrok ranijeg zatvaranja comparatora, jer se Vite i njegovi koraci razlikuju; bisect nije opravdan nedokazanim crashom. Search wrapper Vite `pb-16` vraćen RED→GREEN. Nakon prve iteracije 50126516139: search 0,001/0,000/0,163%, news 0,019/0,014/0,121%, contact 4,447/3,129/1,976%, museum 2,702/2,360/1,804%; kontakt 768 Vite repeat šum 0,164%. Druga iteracija contact/museum uklanja Vite-invalid rgba border, mjerenje čeka. E2E sedam padova klasifikovano u E2E-49367393965.md; Vite team hero test očekuje realni club.name, ispravljen bez slabljenja ostalih provjera.

Druga iteracija contact/museum 50128402821: kontakt 0,279/0,316/0,275% i visine jednake. Muzej 3,100/2,525/2,185%, lošije nego prva iteracija; samo muzejski dio izmjene je vraćen, kontakt ostaje. Ponovnog snimka nakon vraćanja nema; granica dvije iteracije. CI 50128403490 uspješan na c134b7c. Lokalno 247/247 unit testova nakon povrata.

E2E 50128403601 57/7/0; ispravljeno očekivanje timskog naslova je prošlo, zatim su oba jezička toka došla do stare netačne asercije `League`; Vite LeagueCinematicHero ima doslovno `Liga`, pa je zadržana tačna vidljiva h1 asercija usklađena s Vite. Kasnije asercije nisu potvrđene. Muzejski povrat test ažuriran jer ga je stvarno mjerenje opovrglo; detalji u commit poruci.
