# Stabilizacija — stanje dokazi

Runovi na `7d503db`: CI [49176719749](https://github.com/mudzy992/fkgracanica/actions/runs/49176719749) **success**, E2E [49176719777](https://github.com/mudzy992/fkgracanica/actions/runs/49176719777) **48 passed / 16 failed** (u odnosu na raniji 58/5/0; nije dostignut prethodni nivo). Konkretne prve greške dostupne su kao tekstualne anotacije checka 151279973267, ne artefakt. Kodne promjene nakon tog runa nisu još potvrđene novim CI/E2E.

| Test / provjera | Uzrok iz poruke / koda | Status |
|---|---|---|
| CI auth-proxy newsletter | Stari tekst uspjeha u SSR; Vite prvo učitavanje pa rezultat | Popravljeno, CI 49176719749 zelen |
| CI CMS SSR | `4 !== 2`: fallback i resolved stream nose zasebne forme | Test provjerava jedinstvenost i label svih formi, CI zelen |
| Showcase gate / shell desktop+mobile | `locator('header')` hvata page hero i shell | Banner selector, potvrđeno u E2E 49176719777 (nisu među padovima) |
| Hydration UTC/Sarajevo | Harness: novi context bez baseURL i stari nazivi kontrola | Ispravljen harness; oba nisu među 16 padova E2E 49176719777 |
| Resource not found bs/en | `/igrac/e2e-nepostojeci-igrac` očekivan 404, dobiven 500; Nest null profil vraća prazni 200 body | RED→GREEN lokalni HTTP mock; čeka seed E2E |
| Club profile | Seed profil očekivan 200, dobiven 500 | Uzrok još nije dokazan; dodatne sintetičke server-error anotacije u narednom runu |
| CMS privatnost/uslovi | Očekivan naslov kao vidljiv heading, nije nađen; Vite PageRenderer stranice bez sekcija koristi naslov samo za SEO | Test usklađen s Vite i dalje provjerava backend, 200 i title; čeka run |
| Monri članstvo | Stari locator `Uvećaj ili smanji QR kod` nije nađen | Vite naziv `Povećaj QR članske kartice`; test promijenjen, čeka run; backend i dalje potvrđuje |
| Monri ulaznice | Stari locator `Uvećaj ili smanji QR ulaznicu` nije nađen | Test potvrđuje plaćanje, otvara sigurni QR dijalog i provjerava sliku; čeka run |
| Jezik initial / switch desktop+mobile | Nedostaje heading `About the club`; Vite story prikazuje bosanski naslov; mobile initial je ostao `bs` nakon kasnog postavljanja cookieja | Test postavlja cookie prije navigacije i traži stvarni Vite naslov; čeka run; SSR ograničenje u `../08-DECISIONS-AND-OPEN-QUESTIONS.md` |
| Writer i komentator RBAC | `loginAs` timeout 15 s čekajući URL `/admin` | Uzrok nije utvrđen, ostaje; Redar nije među padovima |
| Axe desktop/mobile `/liga` | `color-contrast`, 5 čvorova; `Zakazano` 1.81:1 (#1e3a8a na #081125) | Kontrastni token popravljen uz RED→GREEN statički test; ostali čvorovi i axe čeka browser |
| Contrast all routes | Prijavljeni admin `select-name`, `label`, kontrast, `aria-prohibited-attr`, neskenirane rute, te `/liga`, `/platforma`, `/tim` | Ostaje, 49176719777; detalji u anotaciji |
| Overflow | Nije među padovima 49176719777 | Nema tvrdnje za sve ranije viewport slučajeve |
| Visual 49132523180 | Korak `Serve Vite and compare` prekoračio 3h; tačna stranica nije dostupna | Job 30 min; svaki comparator 6 min; timeout je pad, ne uspjeh |

Lokalno: lint (dvije poznate a11y opomene), typecheck, build, ISR, auth-proxy, CMS smoke i mock HTTP 404 prolaze. Lokalni Chromium download vraća `ECONNRESET`, Docker nedostupan. Zaštićeni diff za `package-lock.json backend/ mobile/` prazan.
