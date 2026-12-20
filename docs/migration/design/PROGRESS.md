**Korisničke ispravke početne i sponzora:** mobilni hero i gold logotipi prilagođeni; CTA „Sve vijesti” dodan ispod kartica. Typecheck, build, CMS SSR i 250 unit testova prošli; browser/vizualno odobrenje nije potvrđeno. [Detalji](PROGRESS-LOG.md).

## Najnoviji presjek — RBAC i izolirani vizual

| Stranica | 375 | 768 | 1280 |
|---|---:|---:|---:|
| Layout | 0,001% | 0,001% | 0,441% |
| Početna | 10,988% | 5,208%* | 1,818% |
| Liga | 0,510% | 0,393% | 0,416% |
| Tim | 0,205% | 0,178% | 0,158% |
| Igrač | 0,180% | 0,131% | 0,193% |
| Članstvo | 0,152% | 0,092% | 0,208% |
| Klub | 500 — izuzeto | 500 — izuzeto | 500 — izuzeto |
| Sponzori | 0,414% | 2,482% | 2,003% |
| Trofeji | 3,119% | 1,869% | 1,714% |
| Muzej | 2,702% | 2,360% | 1,804% |

*Početna: novi runovi 50663018053 / 50663021019 imaju Vite repeat 0%; prethodni 768 je imao 0,348% šuma. Promjena u odnosu na 8,789 / 2,854% uključuje i prethodne korisničke hero/CTA izmjene; paritet nije potvrđen. Detalji u PROGRESS-LOG.

Stanje CI: `50143847289` uspješan; puni E2E `50143847394` 56 prošlo, 7 palo, 1 flaky; 13 stvarnih login POST-ova nakon promjene, prethodni broj nije dostupan. Autentifikovani overflow i axe testovi prošli su desktop/mobile, uključujući vidljive regije računa, kartice i ulaznica; admin matrica nije prošla. Detalji, runovi, ograničenja sesije i timeouti: [PROGRESS-LOG.md](PROGRESS-LOG.md).

**Završni izvještaj: djelimičan; puni vizual, seeded runtime i CI/E2E nisu potvrđeni. Novi segmenti nisu otvoreni.**

| # | Stranica | Segmenti | Status | Zadnji commit | Vizualni % 375/768/1280 | Napomena |
|---:|---|---|---|---|---|---|
| 1 | Shell ostaci | — | Nije početo | — | 1,48 / 1,59 / 0,49 | Meni 768: 40,45%; nije prihvaćeno |
| 2 | Početna i CMS widgeti | PageRenderer; hero i match dock; news-feed i kartice (bez animacija); deprecated next-match/last-result; club-about-cta; featured-players; league-table; gallery; sponsors; ClubActions (membership/tickets/newsletter); trophies; rich-text/custom-html; cta-band; news-feed kategorija i hero datum | U toku | home-news-category-date | 54,03 / 52,79 / 47,15 | Hero i news animacije nisu portirane; manjak sadržaja i landmarkova; axe/overflow/console za nove segmente i vizualni rezultati još nisu provjereni; SSR smoke fixture dopunjen za hero |
| 3 | Vijesti | Hero, filter, kartice i stanja | Implementirano (neverifikovano) | news-list-filter | 2,38 / 1,62 / 0,40 | Stari baseline; browser, animacija, filter izgled i vizual nisu provjereni |
| 4 | Vijest | Ugovor, hero, članak, galerija, povezani sadržaj i komentari | Implementirano (neverifikovano) | news-detail-comments | 0,04 / 0,02 / 0,15 | Stari baseline; lightbox, browser, axe i vizual nisu verificirani |
| 5 | Match centar | Ugovor, hero, toolbar, događaji, sastavi, statistika, snimci, vijesti i odobrenje | Implementirano (neverifikovano) | match-related | 1,02 / 0,78 / 1,96 | Animacije, realtime dodatak, browser/axe i vizual nisu verificirani |
| 6 | Live centar | Ugovor, predutakmični hero, sponzori, teren, audio status, broadcast, live bez streama, poluvrijeme i završeno stanje | Implementirano (neverifikovano) | live-finished | 1,23 / 0,65 / 0,38 | Audio API, SEO detalji i vizual nisu verificirani; formacijski fallback približan |
| 7 | Liga | Ugovor, hero, filter, tabela, utakmice, strijelci i rang-promjene | Implementirano (neverifikovano) | league-leaders | 0,51 / 0,45 / 0,49 | Animacije i browser/axe/vizual nisu verificirani |
| 8 | Tim | Ugovor, cinematic hero, izbor sezone, statistika, formacija, spotlight i roster | Implementirano (neverifikovano) | team-roster | 0,18 / 0,16 / 0,14 | Animacija, loading/retry i browser/axe/vizual nisu verificirani; grb koristi next/image |
| 9 | Klub | Ugovor, hero, stadion, sastav, statistika i takmičenja | Implementirano (neverifikovano) | club-competitions | — | Animacije, interakcije, browser/axe/vizual nisu verificirani; djelimično drugačije rukovanje greškama |
| 10 | Igrač | Ugovor, hero, biografija, statistika i historija | Implementirano (neverifikovano) | player-stats | 0,18 / 0,12 / 0,20 | Browser/axe/vizual nisu verificirani; loading i greške historije se razlikuju |
| 11 | Članstvo | Ugovor, hero, profil, pregled, tabovi i digitalna kartica | U toku | membership-card | 0,15 / 0,09 / 0,21 | Grupisanje ulaznica i QR dijalog nisu 1:1; browser/axe/vizual nisu verificirani |
| 12 | Ulaznice | — | Nije početo | — | 0,06 / 0,02 / 0,20 | — |
| 13 | Galerija | Ugovor, hero i bento lista | Implementirano (neverifikovano) | gallery-list | — | Animacije i loading nisu 1:1; browser/axe/vizual nisu verificirani |
| 14 | Galerija detalj | Hero, opis, foto bento, lightbox i 404 | Implementirano (neverifikovano) | gallery-lightbox | — | Adaptivne hero boje; browser/axe/vizual nisu verificirani |
| 15 | Muzej | Ugovor; cinematic hero; filteri i kartice | U toku | museum-collection | 1,37 / 1,16 / 1,32 | Animacije, ponašanje u browseru i vizual još nisu verificirani |
| 16 | O klubu | Ugovor, cold open, film, navigacija era i coda | Implementirano (neverifikovano) | club-story-coda | — | Animacije, parallax, browser/axe/vizual nisu provjereni |
| 17 | Kuća slavnih | Ugovor; cinematic hero; grupisanje, kartice i dijalog | U toku | hof-collection | 0,00 / 0,00 / 0,07 | Animacije, dijalog u browseru i vizual nisu verificirani |
| 18 | Sponzori | Ugovor, hero, tier sekcije i kartice | Implementirano (neverifikovano) | sponsors-tiers | — | Animacije, browser/axe/vizual nisu provjereni |
| 19 | Trofeji | Ugovor, cinematic hero, showcase i kartice | Implementirano (neverifikovano) | trophies-cards | — | Animacije, browser/axe/vizual nisu provjereni |
| 20 | Kontakt | Ugovor; cinematic hero; informacije i forma | U toku | contact-form | 4,45 / 2,49 / 2,47 | Browser, validacije i vizual još nisu verificirani |
| 21 | Pretraga | Ugovor, hero, obrazac, faceti i paginacija | Implementirano (neverifikovano) | search-facets | — | GET navigacija umjesto client state; browser/axe/vizual nisu provjereni |
| 22 | Aplikacija | Ugovor, izdanje, javni QR i vodič | Implementirano (neverifikovano) | app-guide | — | Ilustracije koriste zadani naziv kluba, browser/QR/axe/vizual nisu provjereni |
| 23 | Prijava | Ugovor, samostalni izgled i siguran povratak | Implementirano (neverifikovano) | login-flow | — | Browser, realna sesija, axe i vizual nisu provjereni |
| 24 | Monri povratak | Bridge, backend potvrda i neutralan nepotvrđen povrat | Djelimično (blokirano API ugovorom) | monri-return | — | Backend ne izlaže potvrđeno otkazano/neuspjelo stanje ni read-only status; detalji MONRI.md |
| 25 | Odjava newslettera | Ugovor, neutralna stanja i zaštita tokena | Implementirano (neverifikovano) | newsletter-unsubscribe | — | Upstream access logovi i browser/axe/vizual nisu provjereni |
| 26 | CMS stranica | Ugovor, renderer, sigurni HTML i HTTP 404 | Implementirano (neverifikovano) | cms-page | — | Animacije, browser/axe/vizual nisu provjereni |
| 27 | Platforma/showcase | Ugovor, gate, chrome, hero, površine, put, katalog, mobile, uloge, roadmap i CTA | Implementirano (neverifikovano) | showcase-cta | — | Animacije/CTA detalji, browser/axe/vizual i 1024–1279 nisu provjereni |

## Vizualno mjerenje (tamna tema, pixelmatch)

Pet ciljano ponovljenih stranica: run 49003683134, commit bf8ef8bd; ostale: run 49001257990, commit a0b00886. Klub nije izmjeren: ciljani run 49005530667 neuspješan, log nedostupan. Visine i neupareni landmarkovi redom za 375/768/1280; broj može uključivati skrivene pristupačne naslove. Članstvo i ulaznice su gostujuće stanje. Vite ponovljeni snimak na ulaznicama 375 razlikuje se 0,001%.

| Stranica | 375 | 768 | 1280 | Razlika visine (Next−Vite) 375/768/1280 | Landmarkovi bez para 375/768/1280 |
|---|---:|---:|---:|---|---|
| Početna | 7.16% | 4.19% | 1.78% | +60 px / +24 px / +10 px | 0 / 0 / 0 |
| Vijesti | 2.38% | 1.62% | 0.40% | +4 px / +4 px / +0 px | 0 / 0 / 0 |
| Vijest | 0.04% | 0.02% | 0.15% | +0 px / +0 px / +0 px | 0 / 0 / 0 |
| Match centar | 1.02% | 0.78% | 1.96% | +0 px / +0 px / +4 px | 1 / 1 / 1 |
| Live centar | 1.23% | 0.65% | 0.38% | +0 px / +0 px / +0 px | 1 / 1 / 1 |
| Liga | 0.51% | 0.45% | 0.49% | +0 px / +0 px / +0 px | 0 / 0 / 0 |
| Tim | 0.18% | 0.16% | 0.14% | +0 px / +0 px / +0 px | 0 / 0 / 0 |
| Klub | N/A | N/A | N/A | N/A / N/A / N/A | N/A / N/A / N/A |
| O klubu | N/A | N/A | N/A | N/A | N/A |
| Sponzori | N/A | N/A | N/A | N/A | N/A |
| Trofeji | N/A | N/A | N/A | N/A | N/A |
| Galerija | N/A | N/A | N/A | N/A | N/A |
| Galerija detalj | N/A | N/A | N/A | N/A | N/A |
| Pretraga | N/A | N/A | N/A | N/A | N/A |
| Aplikacija | N/A | N/A | N/A | N/A | N/A |
| Prijava | N/A | N/A | N/A | N/A | N/A |
| Monri povratak | N/A | N/A | N/A | N/A | N/A |
| Odjava newslettera | N/A | N/A | N/A | N/A | N/A |
| CMS stranica | N/A | N/A | N/A | N/A | N/A |
| Platforma | N/A | N/A | N/A | N/A | N/A |

| Igrač | 0.18% | 0.12% | 0.20% | +0 px / +0 px / +0 px | 0 / 0 / 0 |
| Članstvo | 0.15% | 0.09% | 0.21% | +0 px / +0 px / +0 px | 0 / 0 / 0 |
| Ulaznice | 0.06% | 0.02% | 0.20% | +0 px / +0 px / +0 px | 0 / 0 / 0 |
| Kontakt | 4.45% | 2.49% | 2.47% | +10 px / -6 px / -12 px | 0 / 0 / 0 |
| Muzej | 1.37% | 1.16% | 1.32% | +0 px / +0 px / +1 px | 0 / 0 / 0 |
| Kuća slavnih | 0.00% | 0.00% | 0.07% | +0 px / +0 px / +0 px | 0 / 0 / 0 |

### Prijavljeni član (run 49005827168, pixelmatch 375/768/1280)

| Stanje | % | Visina Next−Vite | Neupareni landmarkovi | Ograničenje |
|---|---|---|---|---|
| Članstvo | 4,72 / 3,65 / 3,15 | +24 / +24 / +24 | 2 / 2 / 2 | Prijava provjerena; vizual samo snimljeni ekran |
| Ulaznice | 11,96 / 7,73 / 7,05 | +109 / +59 / +67 | 7 / 7 / 7 | Otvoren tab narudžbi; prisutnost ulaznice nije zasebno potvrđena |
| Račun | 10,77 / 24,28 / 16,96 | −16 / −318 / −198 | 12 / 12 / 12 | Next `/moj-racun` naspram Vite `/clanstvo`, različite rute |
| Kartica | N/A | N/A | N/A | Run nije otvorio prikaz kartice; identičan snimak članstva nije mjerenje kartice |

Bogati seed je izvršen u uspješnom izolovanom workflowu 49005827168; pojedinačne brojnosti i sadržaj nisu nezavisno potvrđeni. Ciljani run 49005824651 za Vijest/Tim/Igrač/Kuću slavnih/Muzej/Ligu je otkazan; ranije vrijednosti ostaju stari seed, bez novog pokušaja.

## Stanje CI

Na kodnom vrhu `f32b8fb9`: CI [49101862618](https://github.com/mudzy992/fkgracanica/actions/runs/49101862618) i E2E [49101862615](https://github.com/mudzy992/fkgracanica/actions/runs/49101862615) pali; vizual push run otkazan. Ručno pokrenut [49132523180](https://github.com/mudzy992/fkgracanica/actions/runs/49132523180) je u toku, ali postojeći comparator **ne obuhvata sve tražene rute**, stoga nije puni presjek. Uzroci i ograničenja su u [završnom izvještaju](FINAL-REPORT.md).

## Stabilizacija

CI 49176719749 zelen; E2E 49176719777 48 prošlo / 16 palo. Uzroci i naredne neprovjerene izmjene: [STABILIZATION.md](STABILIZATION.md).

Druga iteracija: CI 49178427140 uspješan, E2E 49178426987 55 prošlo / 8 palo / 1 flaky; ispod baseline. [STABILIZATION.md](STABILIZATION.md) ima tačne dostupne poruke i neriješene stavke.

### Trenutni presjek stabilizacije

CI **49179818496 uspješan**, E2E **49179818491: 56 prošlo / 8 palo / 0 flaky**, visual **49179818515 neuspješan** (`67f3dc0`). Noviji lokalni commitovi nisu još verificirani novim runom. U streamanom SSR testu dupli `main` je smanjen sa 2 na 1 bez promjene E2E asercije; realni desktop/mobile E2E tek treba potvrditi. Englesko očekivanje naslova je usklađeno s doslovnim tekstom `vite-final`. Klub 500 ostaje otvoren; direktni seeded kontrakt i proširena dijagnostika nisu još izvršeni. RBAC dijeljeni role storage state i stvarni brojevi login zahtjeva nisu implementirani/izmjereni. Vidjeti [presjek API ugovora](PUBLIC-CONTRACTS.md); površinsko podudaranje nije potvrda dubinskog runtime ugovora. Vizualni comparator sada snima neuspjehe i grupira rute, ali novi puni run i validacija seed ruta ostaju potrebni. Admin axe/kontrast ostaje u PARITY-GAPS, bez izmjena.

CI 49358696667 (`4d3389d`) pao na auth/BFF SSR `main` guardu (lokalno 0 umjesto 1); E2E 49358696460: 57 prošlo / 7 palo / 0 flaky; visual 49358696368 parcijalan. Na `afad99c` ispravljen `/clubs/own` prazan/null odgovor za `/tim` i `/o-klubu` s lokalnim RED→GREEN testom, bez pretvaranja 429 u uspjeh. Club 500 čeka serverski log; RBAC storageState odgođen. [Tabela ugovora](PUBLIC-CONTRACTS.md) označava nedokazane dijelove NEPROVJERENO.

Na `afad99c`: CI 49365044382 pao na test harnessu javnog parsera; E2E 49365045015 **58 prošlo / 6 palo / 0 flaky**. Harness je lokalno usklađen s novom dijagnostikom, svih 242 unit testa i auth/BFF smoke prolaze. SSR `main` guard je zelen nakon izolacije query Suspense; browser potvrda čeka novi run. [Vizualni parcijalni presjek 49358696368](VISUAL-49358696368.md); novi grupni runovi su pokrenuti na `afad99c`.

Novi grupisani vizualni runovi na `afad99c`: [tabela po stranici i širini](VISUAL-AFAD99C.md). Četiri grupe i showcase su dale rezultate; tri grupe imaju parcijalne ili nedostajuće snimke nakon zatvaranja browser/contexta i timeouta. Mjerenje nije korisničko odobrenje pariteta.

Na `5d8c10d`: CI **49367393961 uspješan**, E2E **49367393965: 57 prošlo / 7 palo / 0 flaky**; club 500, kontrastna matrica, tri login-ovisna responsive testa i dva `/tim` language testa ostaju otvoreni. Ovo ne potvrđuje vizualne grupe snimljene na ranijem commitu.

Nova istraga: [27 izolovanih snimaka i dijagnostika](BROWSER-DIAGNOSTICS.md), [tekst 7 E2E padova](E2E-49367393965.md), [vizual prije/poslije](VISUAL-50126516139.md). Next browser nije emitovao crash; club vraća 500 i čeka log. Search i news su po jednom snimku znatno bliže; kontakt/muzej imaju drugu ciljanu iteraciju na čekanju browser mjerenja. CI 50126518105 uspješan na 3f9ba44.

Druga iteracija [50128402821](VISUAL-50126516139.md): kontakt 0,279 / 0,316 / 0,275%; muzej je pogoršan 3,100 / 2,525 / 2,185%, pa je druga muzejska izmjena vraćena (bez ponovnog mjerenja nakon povrata). CI 50128403490 uspješan na `c134b7c`.

E2E 50128403601 na `c134b7c`: 57/7/0; language tok je prošao popravljen `/tim`, ali dalje očekuje `League` gdje Vite ima doslovno `Liga`; test usklađen s Vite, daljnji rezultat još nije poznat.
