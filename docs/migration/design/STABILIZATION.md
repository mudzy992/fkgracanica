# Stabilizacija — stanje dokazi

| Test / provjera | Uzrok iz dostupne poruke ili koda | Status / ID |
|---|---|---|
| CI auth-proxy newsletter | `Uspješno ste odjavljeni` nije Vite tekst; Vite prvo renderuje učitavanje pa backend rezultat | SSR loading + browser mock test; lokalni auth-proxy prošao, CI još nepotvrđen |
| CI CMS SSR | Lokalno reproducirano: `newsletter labels have unique targets`, 4 !== 2; streaming fallback i rezultat u HTML-u | Test jače provjerava jedinstvenost svih input ID-jeva i labela; lokalno prošao, CI još nepotvrđen |
| E2E public-flows showcase/shell | Korisnik dostavio: `locator('header')` hvata i contact hero | Precizan banner i provjera hero unutar main; browser još nepotvrđen |
| E2E hydration UTC/Sarajevo | Iz koda: novi browser context bez baseURL i zastarjeli Vite nazivi kontrola; stvarni hydration čvor nije vidljiv u dostupnim logovima | Harness RED/GREEN; stvarna hidratacija ostaje neprovjerena, 49101862615 |
| E2E resource-not-found | Tekst asercije nije dostupan; lokalni mock produkcijski 404 za sedam ruta prošao | Ostaje realni seeded browser dokaz, 49101862615 |
| E2E Monri članstvo/ulaznice | Tačna asercija nije dostupna preko GitHub API-ja; log blob EOF | Ostaje, 49101862615; backend autoritativan, bez izmišljene dijagnoze |
| E2E club-profile i CMS privatnost/uslovi | Tačna asercija nije dostupna; log blob EOF | Ostaje, 49101862615 |
| E2E jezik | Root shell server default bs bez cookie varijante; nije dokazano da je to uzrok svih padova | Ostaje, 49101862615; odluka/cache granice u `../08-DECISIONS-AND-OPEN-QUESTIONS.md` |
| E2E roles-rbac | Tačna asercija nije dostupna | Ostaje, 49101862615 |
| E2E overflow/axe/contrast | Tačan element/pravilo nije dostupno | Ostaje, 49101862615 |
| Visual 49132523180 | Tekst posla: `Serve Vite and compare` prekoračio 3h; podkorak/stranica nisu dostupni | Job 30 min; comparator po pokušaju 6 min, timeout je pad, ne uspjeh |

Lokalno: lint (dvije ranije poznate a11y opomene), typecheck, build, ISR, auth-proxy, CMS smoke i 7 mock HTTP 404 su prošli. Lokalni Playwright nije pokrenut: preuzimanje Chromiuma vraća `ECONNRESET`; Docker nije dostupan. Ne proglašavati CI/E2E zelenim bez rezultata runa na zadnjem kodnom commitu.
