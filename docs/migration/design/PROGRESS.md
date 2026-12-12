**SLJEDEĆI SEGMENT: Klub — takmičenja, kola i tabela.**

# Javni sajt — red rada

Referenca: `vite-final` (0f799ff). Statusi nisu korisničko prihvatanje. Vizualne vrijednosti su Vite→Next pixelmatch za 375/768/1280; `—` znači nemjereno. Ovaj fajl se ažurira uz svaki segment; zadnji commit je opisan oznakom segmenta jer se hash commita koji sadrži sam fajl ne može unaprijed upisati.

| # | Stranica | Segmenti | Status | Zadnji commit | Vizualni % 375/768/1280 | Napomena |
|---:|---|---|---|---|---|---|
| 1 | Shell ostaci | — | Nije početo | — | 1,48 / 1,59 / 0,49 | Meni 768: 40,45%; nije prihvaćeno |
| 2 | Početna i CMS widgeti | PageRenderer; hero i match dock; news-feed i kartice (bez animacija); deprecated next-match/last-result; club-about-cta; featured-players; league-table; gallery; sponsors; ClubActions (membership/tickets/newsletter); trophies; rich-text/custom-html; cta-band; news-feed kategorija i hero datum | U toku | home-news-category-date | 54,03 / 52,79 / 47,15 | Hero i news animacije nisu portirane; manjak sadržaja i landmarkova; axe/overflow/console za nove segmente i vizualni rezultati još nisu provjereni; SSR smoke fixture dopunjen za hero |
| 3 | Vijesti | Hero, filter, kartice i stanja | Implementirano (neverifikovano) | news-list-filter | 6,42 / 8,27 / 6,63 | Stari baseline; browser, animacija, filter izgled i vizual nisu provjereni |
| 4 | Vijest | Ugovor, hero, članak, galerija, povezani sadržaj i komentari | Implementirano (neverifikovano) | news-detail-comments | 6,59 / 11,00 / 9,62 | Stari baseline; lightbox, browser, axe i vizual nisu verificirani |
| 5 | Match centar | Ugovor, hero, toolbar, događaji, sastavi, statistika, snimci, vijesti i odobrenje | Implementirano (neverifikovano) | match-related | — | Animacije, realtime dodatak, browser/axe i vizual nisu verificirani |
| 6 | Live centar | Ugovor, predutakmični hero, sponzori, teren, audio status, broadcast, live bez streama, poluvrijeme i završeno stanje | Implementirano (neverifikovano) | live-finished | — | Audio API, SEO detalji i vizual nisu verificirani; formacijski fallback približan |
| 7 | Liga | Ugovor, hero, filter, tabela, utakmice, strijelci i rang-promjene | Implementirano (neverifikovano) | league-leaders | — | Animacije i browser/axe/vizual nisu verificirani |
| 8 | Tim | Ugovor, cinematic hero, izbor sezone, statistika, formacija, spotlight i roster | Implementirano (neverifikovano) | team-roster | — | Animacija, loading/retry i browser/axe/vizual nisu verificirani; grb koristi next/image |
| 9 | Klub | Ugovor, cinematic hero, stadion, sastav i statistika | U toku | club-squad | — | Takmičenja nisu portirana; animacije i browser/axe/vizual nisu verificirani |
| 10 | Igrač | — | Nije početo | — | — | — |
| 11 | Članstvo | — | Nije početo | — | — | — |
| 12 | Ulaznice | — | Nije početo | — | — | — |
| 13 | Galerija | — | Nije početo | — | — | — |
| 14 | Galerija detalj | — | Nije početo | — | — | — |
| 15 | Muzej | Ugovor; cinematic hero; filteri i kartice | U toku | museum-collection | — | Animacije, ponašanje u browseru i vizual još nisu verificirani |
| 16 | O klubu | — | Nije početo | — | — | — |
| 17 | Kuća slavnih | Ugovor; cinematic hero; grupisanje, kartice i dijalog | U toku | hof-collection | — | Animacije, dijalog u browseru i vizual nisu verificirani |
| 18 | Sponzori | — | Nije početo | — | — | — |
| 19 | Trofeji | — | Nije početo | — | — | — |
| 20 | Kontakt | Ugovor; cinematic hero; informacije i forma | U toku | contact-form | — | Browser, validacije i vizual još nisu verificirani |
| 21 | Pretraga | — | Nije početo | — | — | — |
| 22 | Aplikacija | — | Nije početo | — | — | — |
| 23 | Prijava | — | Nije početo | — | — | — |
| 24 | Monri povratak | — | Nije početo | — | — | — |
| 25 | Odjava newslettera | — | Nije početo | — | — | — |
| 26 | CMS stranica | — | Nije početo | — | — | — |
| 27 | Platforma/showcase | — | Nije početo | — | — | Radi se posljednja |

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
