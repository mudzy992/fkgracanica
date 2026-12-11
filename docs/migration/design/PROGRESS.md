**SLJEDEĆI SEGMENT: Live centar — live centar bez streama, događaji i poluvrijeme.**

# Javni sajt — red rada

Referenca: `vite-final` (0f799ff). Statusi nisu korisničko prihvatanje. Vizualne vrijednosti su Vite→Next pixelmatch za 375/768/1280; `—` znači nemjereno. Ovaj fajl se ažurira uz svaki segment; zadnji commit je opisan oznakom segmenta jer se hash commita koji sadrži sam fajl ne može unaprijed upisati.

| # | Stranica | Segmenti | Status | Zadnji commit | Vizualni % 375/768/1280 | Napomena |
|---:|---|---|---|---|---|---|
| 1 | Shell ostaci | — | Nije početo | — | 1,48 / 1,59 / 0,49 | Meni 768: 40,45%; nije prihvaćeno |
| 2 | Početna i CMS widgeti | PageRenderer; hero i match dock; news-feed i kartice (bez animacija); deprecated next-match/last-result; club-about-cta; featured-players; league-table; gallery; sponsors; ClubActions (membership/tickets/newsletter); trophies; rich-text/custom-html; cta-band; news-feed kategorija i hero datum | U toku | home-news-category-date | 54,03 / 52,79 / 47,15 | Hero i news animacije nisu portirane; manjak sadržaja i landmarkova; axe/overflow/console za nove segmente i vizualni rezultati još nisu provjereni; SSR smoke fixture dopunjen za hero |
| 3 | Vijesti | Hero, filter, kartice i stanja | Implementirano (neverifikovano) | news-list-filter | 6,42 / 8,27 / 6,63 | Stari baseline; browser, animacija, filter izgled i vizual nisu provjereni |
| 4 | Vijest | Ugovor, hero, članak, galerija, povezani sadržaj i komentari | Implementirano (neverifikovano) | news-detail-comments | 6,59 / 11,00 / 9,62 | Stari baseline; lightbox, browser, axe i vizual nisu verificirani |
| 5 | Match centar | Ugovor, hero, toolbar, događaji, sastavi, statistika, snimci, vijesti i odobrenje | Implementirano (neverifikovano) | match-related | — | Animacije, realtime dodatak, browser/axe i vizual nisu verificirani |
| 6 | Live centar | Ugovor, predutakmični hero, sponzori, teren, audio status i broadcast | U toku | live-broadcast | — | Audio API, halftime, live bez streama i vizual nisu završeni; formacijski fallback približan |
| 7 | Liga | — | Nije početo | — | — | — |
| 8 | Tim | — | Nije početo | — | — | — |
| 9 | Klub | — | Nije početo | — | — | — |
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
