# Cache javnih SSR podataka

| Endpoint | TTL | Razlog |
|---|---:|---|
| `/settings/public`, `/settings/module-flags`, `/cms/menus/main`, `/cms/pages/home`, `/cms/pages/site`, `/public/app-releases/android/latest` | 30 s | Javni, rijetko mijenjani shell/CMS podaci |
| `/news/published`, `/news-categories`, `/gallery?status=PUBLISHED`, `/museum`, `/sponsors`, `/trophies`, `/club-timeline`, `/hall-of-fame`, `/seasons`, `/clubs/own`, `/public/showcase` | 30 s | Javni objavljeni sadržaj / stabilni podaci kluba |
| `/matches`, `/matches/:id`, live status, rezultat, događaji, komentari, statistika i sastavi | 0 s | Tokom utakmice se mijenjaju; zahtjev ide backendu svaki put |
| Svi drugi ili nepoznati endpointi | 0 s | Fail-closed: nema neplaniranog cachea osjetljivih ili dinamičkih podataka |

Za dopuštene putanje ključ je puni URL; samo validan 2xx se pohranjuje; 429 i ostale greške se logiraju i ne pohranjuju. Stari dobar odgovor se koristi pri grešci samo za dopuštene putanje. Cache je ograničen na 512 unosa po procesu i nije distribuiran. Za live greške se baca greška, ne vraća se zastarjeli rezultat.
