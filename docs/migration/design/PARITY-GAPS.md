# Preostale razlike javnog pariteta

## Početna: preostala razlika nakon reverta

Runovi `50665757695` / `50665760510`: 375 **8,789%**, 768 **2,855%** (raniji 768 Vite–Vite šum 0,348%; sada 0%). Na 375 prvi veći odmak je hero/dock traka **800–900 px: 0,808%**; zatim 2400–2500 px 1,968%, a 2500–3500 px 17,416–69,160% po traci. Na 768 hero/dock 800–900 px odstupa 1,327%, a razlike se nastavljaju niz stranicu. Visina 375 jednaka je 12653 px; na 768 Next je **22 px** viši (11714 naspram 11692 px). Trake same ne otkrivaju pouzdano koji donji widget uzrokuje velike razlike; vizualni pregled ostaje otvoren. Nema nove iteracije.

## Muzej: post-rollback vizualna razlika

Run `50142246178`: 2,702 / 2,360 / 1,804% na 375/768/1280. Na mobilnoj i tablet širini prvi značajan (>0,5%) odmak je 300–400 px; na 1280 zajednički header već odstupa u 0–100 px. Konkretan Vite izvor preostale razlike nije pouzdano utvrđen, pa nema nasumične izmjene.

## Backlog nakon pariteta

- Post-paritet: engleski prijevodi koje Vite ne prevodi (Liga, ime kluba u prvom timu, ...); bez implementacije prijevoda u ovoj fazi.

## Završni prioritetni presjek (detaljni historijski nalazi ispod)

| Stranica | Razlika | Uzrok | Gdje u kodu |
|---|---|---|---|
| Monri povratak | Otkazano/neuspjelo nije potvrđeno | Backend ne izlaže read-only status/cancel identifikator | `app/placanje/monri/`, `lib/payment-return.ts`, [MONRI.md](MONRI.md) |
| Newsletter | Token može biti u Flight i upstream logu | Next serializira searchParams; proxy log nije provjeren | `app/newsletter/unsubscribe/page.tsx`, `lib/public-visit.ts` |
| Shell, hydration, CI | E2E/CI pada; uzrok i autorstvo nepoznati | Tekst asercija nedostupan, log EOF | `components/public/ShowcaseGate.tsx`, `PublicShell.tsx`, [FINAL-REPORT.md](FINAL-REPORT.md) |
| Sve rute | Nema punog 375/768/1280 presjeka ni punog seeded runtime inventara | Comparator ne uključuje sve rute; Docker lokalno nedostupan | `scripts/visual-parity/compare.mjs`, [FINAL-REPORT.md](FINAL-REPORT.md) |
| Kontrast i axe | Axe desktop/mobile pao, precizan nalaz nepoznat; neke hero boje namjerno adaptivne | Nema pune asercije; očuvani kontrastni tokeni | `app/vijesti/[slug]/page.tsx`, `app/klub/[slug]/page.tsx`, `app/galerija/[slug]/page.tsx` |
| Overflow | Test 1280 pao; element nepoznat | Tekst asercije nedostupan; raniji 375 pad 48999419439 | `e2e/responsive-a11y.spec.ts` |
| Platforma i ostale sekcije | Nedostaju Vite ulazne animacije; showcase CTA nije potpuno 1:1 | Framer-motion nije direktna Next zavisnost | `components/public/showcase/AnimatedSection.tsx`, `components/public/cms/` |
| Browser/axe | Mnoge novije rute, dijalozi i 1024–1279 nisu pojedinačno provjereni | Nije obavljen ciljani browser test | `app/`, `components/public/` |
| Članstvo/ulaznice/račun/kartica | Prijavljena stanja nisu dokazano ekvivalentna; kartica nije otvorena na mjerenju | Komparator i različite rute/stanja | `app/clanstvo/`, `app/ulaznice/`, `scripts/visual-parity/compare.mjs` |


| Stranica | Razlika | Uzrok | Gdje u kodu |
|---|---|---|---|
| Shell | Otvoren meni 768: 40,45% pixelmatch, 18 landmarkova bez para (run 48732818710) | Potrebna usporedba Vite strukture i navigacijskog sheeta; uzrok nije dokazan | `frontend-next/components/public/PublicShell.tsx` |
| Početna | 47–54%, 18 landmarkova bez para, visina 5213 vs 7989 px na 1280 | Nepotpuno portirani CMS widgeti; detalj tek treba utvrditi | `frontend-next/components/public/CmsPageSections.tsx` |
| Shell | Struktura zaglavlja i `Sheet` odgovara ključnim Vite klasama; razlika 40,45% ostaje neobjašnjena | Otvoreni sheet snima i pozadinsku početnu, koja se bitno razlikuje; doprinos pozadine nije zasebno izmjeren | `PublicShell.tsx`, `scripts/visual-parity/compare.mjs` |
| Seed | Izolirani seed sadrži LIVE i SCHEDULED meč i dvije CMS legalne stranice; puna popunjenost ostalih domena nije provjerena | Lokalni Docker nije dostupan; dopuna zahtijeva provjeru šeme i izoliranog stacka | `scripts/e2e/seed-e2e.mjs` |
| Početna/CMS | Vite `AnimatedSection` koristi framer-motion za pojavljivanje na skrol; Next za sada ima iste statične omotače bez animacije | `framer-motion` nije deklarisana direktna zavisnost frontend-next; ne mijenja se lockfile | `CmsPageSections.tsx` |
| Početna hero | Framer-motion ulazi i paralaks hero pozadine nisu portirani | Animacijska zavisnost nije deklarisana direktno u Nextu | `components/public/cms/HeroWidget.tsx` |
| Početna news-feed | Framer-motion ulazi nedostaju; browser i vizual nisu izmjereni | Nema direktne animacijske zavisnosti | `components/news/NewsCards.tsx` |
| Početna featured-players | Framer-motion ulazi kartica nisu portirani; skeleton se ne prikazuje tokom SSR dohvaćanja | Zavisnost nije deklarisana direktno u Nextu; SSR | `CmsPageSections.tsx` |
| Početna league-table | Animirani ulaz naslova nije portiran; dostupnost, klik i vizual nisu browserom izmjereni | Framer-motion nije direktna Next zavisnost; SSR podaci | `cms/league/LeagueTableClient.tsx` |
| Početna gallery | Framer-motion animacije i lightbox nisu 1:1; browser ponašanje i vizual nisu mjereni | Korišten postojeći Next lightbox i SSR | `CmsPageSections.tsx`, `GalleryPhotoGrid.tsx` |
| Početna sponsors | Animirani ulazi nisu portirani; browser i vizual nisu izmjereni | Framer-motion nije direktna Next zavisnost | `CmsPageSections.tsx` |
| Početna ClubActions | Nedostaje framer-motion ulaz; newsletter interakcija i vizual nisu browserom provjereni | Framer-motion nije direktna Next zavisnost | `ClubNewsletterForm.tsx`, `CmsPageSections.tsx` |
| Početna trophies | Browser i vizual nisu izmjereni; SSR ne prikazuje Vite loading skeleton tokom dohvata | Server-render podaci | `CmsPageSections.tsx` |
| Početna cta-band | Vite Reveal/framer-motion animacije nisu portirane; browser i vizual nisu izmjereni | Zavisnost nije direktno dostupna | `CmsPageSections.tsx` |
| Muzej hero | Framer-motion animacija nije portirana; browser i vizual nisu izmjereni | Nema direktne Next zavisnosti | `MuseumCinematicHero.tsx` |
| Muzej zbirka | Framer-motion Reveal ulazi/skeleton i browser validacija filtera nedostaju; vizual nije izmjeren | SSR; animacijska zavisnost nije direktna | `MuseumCollection.tsx` |
| Kontakt hero | Framer-motion ulaz i browser/vizualna provjera nedostaju | Nema direktne animacijske zavisnosti | `ContactCinematicHero.tsx` |
| Kontakt forma | Reveal animacije, browser validacija i vizual nisu verificirani; hero i informacije zasebno dohvataju javne postavke | Nema direktne animacijske zavisnosti; klijentski dohvat | `KontaktClient.tsx` |
| Kuća slavnih hero | Framer-motion ulaz i browser/vizualna provjera nedostaju | Nema direktne animacijske zavisnosti | `HallOfFameCinematicHero.tsx` |
| Kuća slavnih zbirka | Reveal animacije i Vite prilagođeni dialog su zamijenjeni statičnim omotačima i nativnim modalom; browser/vizual nije izmjeren | Framer-motion nije direktna Next zavisnost | `HallCollection.tsx`, `NativeDialog.tsx` |
| Početna završni presjek | Hero animacije/paralaks, widget animacije, svjetlosni efekti i vizualne metrike nisu potvrđeni; početna nije prihvaćena | Framer-motion nije direktna Next zavisnost; mjerenje u grupi stranica | `HeroWidget.tsx`, CMS widgeti |
| Vijesti lista hero | SEO tekst i browser/vizual nisu još izmjereni | Metapodaci postojeći Next; mjerenje u grupi | `app/vijesti/page.tsx` |
| Vijesti lista | Filter zadržava postojeće kontrastne theme tokene i prevedeno Sve; Vite koristi glass/white i Sve; animacije te filter/error/skeleton browser ponašanje nisu provjereni | Ne slabiti postojeći kontrastni test; vizual/axe provjeriti | `app/vijesti/VijestiClient.tsx`, `components/news/NewsCategoryFilter.tsx` |
| Vijest detalj hero | Theme tokeni umjesto Vite white/50 i white/80 radi postojećeg kontrastnog testa; vizual/browser/axe još nisu mjereni | Ne slabiti test | `app/vijesti/[slug]/page.tsx` |
| Vijest detalj galerija | Bento portiran, dijeljeni lightbox se razlikuje od Vite (wrap, fokus i izgled); galerija na ID dohvata se klijentski; browser/axe/vizual nisu verificirani | Ponovna upotreba postojećeg sigurnog pregleda; provjeriti | `NewsGalleryPhotos.tsx`, `GalleryPhotoGrid.tsx` |
| Vijest detalj komentari | Interakcije, greške i moderiranje nisu testirani u browseru; ISR/404/error granice nisu isti Vite skeleton | Potrebna provjera realnog backenda, axe i vizual | `components/news/NewsCommentsSection.tsx` |
| Match centar hero | Nema Vite motion ulaza; dodatni live sat/veza i postojeći toolbar; metadata datum/kontrast odstupaju; browser/vizual neprovjereni | Očuvan postojeći realtime i kontrast | `app/utakmice/[id]/MatchCenterClient.tsx` |
| Match centar sekcije | Nedostaje Reveal animacija; Next zadržava live komentare i neke EN oznake, browser/axe/vizual nisu provjereni | Očuvana postojeća funkcionalnost; vizualna verifikacija potrebna | `app/utakmice/[id]/MatchCenterSections.tsx` |
| Match centar snimci/odobrenje | Sigurni sandbox/no-cookie video ostaje; Reveal animacija i browser/axe/odobrenje nisu verificirani | Sigurnosni ugovor i nedostaje browser integracija | `app/utakmice/[id]/MatchCenterSections.tsx`, `MatchCenterClient.tsx` |
| Live predutakmica | Countdown prilikom SSR koristi placeholder; postojeći audio kontrole, pitch i sponzori se razlikuju; browser/axe/vizual neprovjereni | Klijentski sat i naredni segment | `app/live/[id]/LivePrematchPanel.tsx` |
| Live predutakmični sponzori | Animacija i reduced-motion nisu testirani u browseru; sigurni URL i kontrast umjesto Vite white/40 | Provjeriti u vizualnom runu i axe | `LivePrematchPanel.tsx`, `globals.css` |
| Live predutakmični teren | Fallback formacija za nedostajuće koordinate ne koristi pun Vite assignment po ulozi; pitch i izmjena timova nisu browser/axe/vizual verificirani | Postojeći model postave prilagođen | `app/live/[id]/LivePrematchPanel.tsx` |
| Live predutakmični audio | Zadržan vidljiv play/stop umjesto Vite skrivenog autoplay YouTube API-ja; YouTube skripta nije dozvoljena postojećim script-src CSP-om, a autoplay može biti blokiran | Ne slabiti postojeći CSP; validirati pristupačan rad u browseru | `app/live/[id]/LivePrematchAudio.tsx`, `next.config.mjs` |
| Live broadcast | YouTube iframe sa kontrolama/mute umjesto API playera zbog CSP, halftime panel i stats/toast detalji nisu Vite 1:1; browser/axe/vizual neprovjereni | Ne slabiti CSP; nastaviti panel | `LiveBroadcastStage.tsx`, `LiveHalftimePanel.tsx` |
| Live bez streama | Kontrastni tekst, retained stale status i semantika main odstupaju; browser/axe/vizual i realtime nisu verificirani | Sigurnost i postojeći realtime očuvani | `app/live/[id]/LiveCenterShell.tsx` |
| Live poluvrijeme | Vidljiva audio kontrola i kontrast umjesto Vite autoplay/white/40; browser/axe/vizual i async statistika nisu verificirani | CSP i pristupačnost očuvani | `app/live/[id]/LiveHalftimePanel.tsx` |
| Live završeno i SEO | Next metadata title/opis/OG slika odstupaju od Vite; kontrastni tokeni zadržani; browser i vizual nisu verificirani | Sigurna SSR lokalizacija i postojeći SEO zadržani | `app/live/[id]/page.tsx`, `LiveMatchClient.tsx` |
| Liga hero/filter | Nema Vite motion ulaza; filter čeka sva tri endpointa, browser interakcije i vizual nisu verificirani; tabla trenutno privremena | Slijedi tabela/rezultati | `app/liga/LeagueClient.tsx` |
| Liga tabela | Rang-promjene i označavanje vlastitog kluba nisu još spojeni; browser/axe/vizual nisu verificirani | Slijedi proširenje podataka | `app/liga/LeagueClient.tsx` |
| Liga utakmice i rezultati | Datumi bez drugog reda s vremenom u tabeli, kontrastni tokeni i browser/interakcije/vizual nisu verificirani | Sarajevo timezone i postojeći kontrast očuvani | `app/liga/LeagueMatches.tsx` |
| Liga strijelci i rang-promjene | Browser promjene sezone/kola, greške, own-club i vizual nisu provjereni; kontrastni tokeni odstupaju | Očuvani dostupnost/kontrast i sigurni fetch | `app/liga/LeagueClient.tsx`, `LeagueLeaders.tsx` |

| Tim | Animacije hero/kartica nisu portirane; squad greška koristi Next error boundary umjesto Vite retry; browser/axe/overflow i vizual nisu verificirani | SSR port i nedostaje browser provjera | `frontend-next/app/tim/page.tsx`, `frontend-next/components/team/` |

| Klub | Hero koristi adaptivne tekstualne tokene umjesto Vite bijele i nema ulazne animacije | Postojeći test kontrasta i SSR port | `frontend-next/app/klub/[slug]/page.tsx` |

### E2E razlika u odnosu na 58/5/0 (dostupni skraćeni sažeci)

| Test | Uzrok | Segment koji je uveo |
|---|---|---|
| public-flows showcase gate desktop/mobile | Nepoznat; detalji nedostupni (EOF) | Nepoznat; zahtijeva dijagnostiku |
| public-flows shell flags desktop/mobile | Nepoznat; detalji nedostupni (EOF) | Nepoznat; zahtijeva dijagnostiku |
| club-profile seeded club (48953724151) | Nepoznat; nema teksta asercije; prethodno E2E-APP-01 | Nepoznat; potencijalna regresija Klub portova, nije dokazano |
| hydration ISR UTC/Sarajevo | Nepoznat; oba su već u E2E-HYDRATION-01; metadata format sada koristi Sarajevo, ali nije dokaz uzroka | Nepoznat |
| axe desktop/mobile (48953724151) | Nedostaju elementi i omjeri; raniji E2E-AXE-01 | Nepoznat |

Kontrast, overflow, RBAC i premium language imaju otvorene backlog stavke; sažetak ne omogućava pouzdanu atribuciju konkretnih uzroka.

| Klub | Takmičenja koriste zajedničko stanje greške za kola/utakmice/tabelu; nije provjereno prebacivanje u browseru | Next klijentski dohvat; browser E2E nedostupan | `frontend-next/components/public/clubs/ClubCompetitionTabs.tsx` |

| Igrač | Hero koristi adaptivne boje i horizontalni raspored od sm umjesto md; browser/axe/vizual nisu verificirani | Postojeći kontrastni i responsive guard | `frontend-next/app/igrac/[id]/page.tsx` |

| Igrač | Historija utakmica učitava se na serveru umjesto zasebnog Vite loading/query stanja; browser nije verificiran | SSR port | `frontend-next/app/igrac/[id]/page.tsx` |

| Članstvo | Tab ulaznica koristi Next listu narudžbi i pojednostavljenu sezonsku kartu umjesto Vite grupisanja/dijaloga i digitalne karte | Privremeni BFF port, kompletan vizual i ponašanje ostaju | `frontend-next/app/clanstvo/MemberTickets.tsx`, `frontend-next/app/ulaznice/TicketOrderList.tsx` |

| Članstvo | Uvećani QR kartice je inline, Vite koristi dijalog | Potrebno portirati dijalog i provjeriti browser, print i HTML | `frontend-next/app/clanstvo/MembershipCardView.tsx` |

| Ulaznice | QR dijalog koristi Vite modal efekte, ali ulazno dugme nije QR thumbnail; browser fokus, Escape, pozadina i scroll-lock nisu verificirani | Potrebna browser i vizual provjera, uskladiti prikaz ulaza | `frontend-next/components/public/ticketing/TicketQrDialog.tsx` |

## Verifikacija — run 49001257990 (prije ispravki)

| Stranica | Nalaz iz metrika | Stanje |
|---|---|---|
| Ulaznice | 375: 22,30%; odstupanje od 100–200 px, nedostaje hero, pogrešan font naslova 48/30 px; 3 neuparena landmarka, visina +273 px | Gostujući shell usklađen s Vite; treba ponoviti mjerenje i provjeriti prijavljeno stanje |
| Članstvo | 768: 14,47%; odstupanje raste na 800–900 px; dva neuparena naslova i dodatni naslov forme, dugme 44/36 px na 375 | Forma i semantika usklađene s Vite; ponoviti mjerenje |
| Početna | 375: 8,36%; više traka od 1800 px; newsletter dugme 56/36 px i obrnute boje, tri ponavljanja, visina +120 px | Usklađeno dugme; ostale trake zahtijevaju analizu |
| Match centar | 375: 4,49%; postave počinju 37 px kasnije; dodatni skriveni h1 broji se kao neuparen; vidljivi realtime status ne postoji u Vite | Uklonjen dodatni tekst, realtime ostaje; ponoviti mjerenje |
| Kontakt | 375: 4,45%; veće trake 700–800 i 1300–1400 px; Pišite nam pomjereno +8 px; 0 neuparenih | Uzrok pomaka nije izolovan iz dostupnih landmarkova, bez nagađanja |
| Klub | Run 48999419486 prestao nakon Tima; run 49001257990 prestao prije Kluba; log/artefakt nije dostupan (EOF) | N/A, ne tvrditi vizualni rezultat |

E2E 48999419439: sažetak navodi neuspjeh hydration testa za Vijest/Match u UTC i Sarajevo, axe testa desktop/mobile i overflow testa na 375 desktop; 44 prošla. Detaljne greške, elementi, axe pravila i tačna pogođena ruta nisu dostupni: tekstualni izvještaj prevelik za anotacije, artefakt i log vraćaju EOF. Ne tvrditi da je uzrok hidratacija ili da su ostale stranice bez povreda.

### Nakon ciljane iteracije (49003683134)

| Stranica | Preostala razlika 375/768/1280 i nalaz |
|---|---|
| Ulaznice | 0,06/0,02/0,20%; visine jednake i 0 neuparenih. Samo gostujuće stanje; narudžbe, plaćanje, QR i browser pristupačnost nisu obuhvaćeni ovim mjerenjem. |
| Članstvo | 0,15/0,09/0,21%; visine jednake i 0 neuparenih. Samo gostujuće stanje; račun i kartica nisu obuhvaćeni. |
| Početna | 7,16/4,19/1,78%; 375 visina još +60 px, trake 2100–2400 px i 6700–6800 px; 0 neuparenih. U tekstualnim landmarkovima pomak +44 px počinje do naslova Budi dio kluba; dodatni uzrok nije izolovan. |
| Match centar | 1,02/0,78/1,96%; 375/768 visina jednaka, 1280 +4 px. Jedan neupareni h1 je pristupačni sr-only naslov Nexta, nije dokaz vidljivo nedostajućeg sadržaja. |
| Kontakt | 4,45/2,49/2,47%; na 375 Pišite nam +8 px i stranica +10 px; 0 neuparenih. Uzrok nije dokazan; nije popravljeno. |

Noviji E2E 49001257992 također navodi neuspjehe hydration testa i axe testa (desktop/mobile) te flaky test javnih ruta/konzole; 44 passed. Anotacije su truncirane, puni log i artefakt na ovom okruženju nisu dostupni; konkretna konzolna poruka i povrede nisu potvrđene. Raniji run 48999419439 ima neuspjeh overflow testa na 375, bez podatka o tačnom elementu. Ne pokretati novi E2E u ovom turnu.

## Mjerenja: zahtjev za bogat seed i prijavljenog člana

| Stavka | Nalaz / status |
|---|---|
| Klub | Ciljani vizualni run 49005530667 failure, JSON je prazan; log vraća EOF. Bez novog pokušaja. |
| Seed | Demo kod ima samo 3 vijesti, 2 kluba u sezoni, 13 domaćih igrača, prazne albume, 1 sponzora po većini tierova, 3 trofeja, 6 timeline i 3 legende. Dodan izolovani opt-in E2E vizualni seed; bez lokalnog Dockera i Prisma engine download završio TLS greškom, stvarna DB egzekucija još nije potvrđena. |
| Prijavljeni član | Dodane ciljane member rute sa zasebnim storageState u memoriji za Vite i Next, bez zapisivanja sesija; potreban rezultat workflowa. Vite nema samostalne /moj-racun ni /kartica: račun se poredi s Vite /clanstvo, a kartica je stanje /clanstvo. |
| Match / Live landmark | U oba slučaja dodatni neupareni Next `h1` je `sr-only` pristupačni naslov utakmice; Vite ga nema, ne uklanjati zbog metrike. |
| Kontakt | Iz jednog dostupnog pokušaja s JSON landmarkovima: prvi relevantni pomak je Pišite nam +8 px na 375, dugme +10 px; 768 −6 i 1280 −12 px u ukupnoj visini. Tačan uzrok nije vidljiv u mjerenim landmarkovima; nije potvrđen. |

| Galerija | Ulazne animacije nisu portirane; listni loading skeleton nije prikazan | Segmentni loading je uzrokovao HTTP 200 za nepostojeći detalj, pa je uklonjen; browser/axe/vizual nisu provjereni | `frontend-next/app/galerija/page.tsx`, `frontend-next/components/public/gallery/GalleryListBento.tsx` |

| Galerija detalj | Hero koristi adaptivne boje i next/image | Kontrast i LCP guard; browser/axe/vizual nisu provjereni | `frontend-next/app/galerija/[slug]/page.tsx` |

| Galerija detalj | Lightbox je usklađen prema Vite krajnjim stanjima, dodat je scroll/focus cleanup; nedostaje browser provjera tastature, fokusa i axe | Unit test granica i SSR mock nisu browser dokaz | `frontend-next/components/public/gallery/GalleryAlbumBento.tsx` |

| Prijavljena kartica | Run 49005827168 nije otvorio karticu i ponovio je snimak članstva; nema validnog mjerenja kartice | Jedan pokušaj iscrpljen; nije rađena nova metodologija | `scripts/visual-parity/compare.mjs` |
| Prijavljene ulaznice | Tab je otvoren, ali izvještaj ne potvrđuje da je ulaznica prisutna | Sam pixelmatch ne potvrđuje sadržaj narudžbe | `scripts/visual-parity/compare.mjs` |
| O klubu | Cold open, film i coda bez Vite motion/parallax animacije | Segmentno portiranje, nisu urađeni browser/axe/vizual | `frontend-next/components/public/story/ClubStoryColdOpen.tsx` |

| O klubu | Film koristi adaptivne tekstne boje, statičnu pozadinu i browser Resize/IntersectionObserver; testovi su SSR, interakcije nisu browser provjerene | Kontrastni guard, animacije nisu portirane | `frontend-next/components/public/story/ClubStoryFilm.tsx` |

| Sponzori | Hero i kartice bez Vite animacija, s adaptivnim tekstnim bojama i next/image | Kontrastni guard i segmentni rad | `frontend-next/components/public/sponsors/SponsorsCinematicHero.tsx` |

| Trofeji | Hero, showcase i kartice bez Vite motion animacija; slike koriste next/image | Segmentni rad; browser/axe/vizual nisu provjereni | `frontend-next/components/public/trophies/TrophiesCinematicHero.tsx` |

| Pretraga | Faceti i paginacija koriste server navigaciju umjesto client state | Browser/axe/vizual nisu provjereni | `frontend-next/app/pretraga/page.tsx` |

| Aplikacija | Ilustracije vodiča koriste zadani naziv kluba bez dinamičkog grba; QR nije skeniran | Browser, vizual i axe nisu provjereni | `frontend-next/app/aplikacija/page.tsx` |

| Prijava | Browser tok i pristupačnost nisu potvrđeni; podaci se provjeravaju HTML validacijom umjesto react-hook-form | Nezavisni browser/E2E nije pokrenut | `frontend-next/app/prijava/PrijavaClient.tsx` |

| Monri povrat | Potvrđen uspjeh backendom; otkazano/neuspjelo i apsolutna deduplikacija nakon greške nisu dokazivi bez read-only statusa/identifikatora na cancel URL-u | Zamrznuti backend API; neutralan nepotvrđen povrat, ne tretirati query kao rezultat. Vidi MONRI.md | `frontend-next/lib/payment-return.ts`, `frontend-next/app/{clanstvo,ulaznice}` |

| Newsletter odjava | Next Flight serijalizira URL searchParams u odgovoru; upstream access log redakcija nije potvrđena | Token ne ide u app analytics, no-referrer, vidljivi markup ga ne sadrži; upstream konfiguraciju treba provjeriti | `frontend-next/app/newsletter/unsubscribe/page.tsx` |

| CMS /p/:slug | Widget ulazne animacije nisu portirane; browser/axe/vizual nisu provjereni | SSR render/sanitizacija i HTTP 404 testovi nisu browser dokaz | `frontend-next/components/public/CmsPageSections.tsx` |

| Platforma/showcase | Sekcijske ulazne animacije nisu portirane; CTA sadrži prilagođena pristupačna polja, 1024–1279 nije upoređen u browseru | Gate testovi stanja i SSR nisu vizualni dokaz | `frontend-next/app/platforma/ShowcaseClient.tsx` |

### Stabilizacija vizualnog runa 49132523180

GitHub job tekst potvrđuje da je `Serve Vite and compare` trajao do limita od 3h; tačna stranica/selektor nije dostupna jer log URL vraća EOF. Ne pripisuje se određenom stanju. Svaki pokušaj comparatora sada ima limit 6 minuta i ostaje neuspješan na timeout; djelimični rezultati nisu puni vizualni presjek. Job je ograničen na 30 min.

### Stabilizacija jezika / ISR

Početni globalni shell renderuje `bs` čak i uz `fk_lang=en`; browser primjenjuje spremljeni jezik nakon hidratacije. To nije isti zahtjev kao server-side lokalizacija cookiejem: vidi `../08-DECISIONS-AND-OPEN-QUESTIONS.md`. Stanje E2E testova jezika i vidljivi flash nisu potvrđeni.

### Drugi stabilizacijski run 49178426987

E2E 55/8/1: club profil HTTP 500; admin/moderator login HTTP 429 u traceu; dva language testa očekuju zastarjeli Hall of Fame naslov; `/liga` četiri kontrastna čvora; matrix dodatni kontrast/label/list i neskenirani admin; tablet overflow test flaky zbog privremeno dva `main` u streamu. Detalji i granice dokaza: [STABILIZATION.md](STABILIZATION.md). Nije potvrđeno da su svi preostali kontrastni čvorovi grbovi.

### GAP-RBAC-STORAGE-STATE — odgođeno

Zajednički Playwright `storageState` po ulozi je odgođen: admin nije uvjet za javne stranice. Bez izmjene testova ili tvrdnje da je riješen HTTP 429; u E2E ostaju i login zavisni od testa. Datum/prije-poslije broj zahtjeva nije izmjeren.
