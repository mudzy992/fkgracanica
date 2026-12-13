# Sponzori — ugovor

- `/sponzori`, javni `GET /sponsors`, dinamički SSR s IP i javnom cache politikom. `SponsorsPage` → `SponsorsCinematicHero`, grupe `SponsorsTierSection`, `SponsorHeroCard`/`SponsorLogoTile`, redom GENERAL, GOLD, SILVER, BRONZE, PARTNER; nepoznati tier ide u PARTNER. Brojači ukupno, premium (GENERAL/GOLD/SILVER), partneri (BRONZE/PARTNER).
- Vite ima hero i za prazan skup, `EmptyState`; loading skeleton i DataError/retry. Logo fallback inicijalom, klik samo za siguran http(s) URL, novi tab s noopener noreferrer; SEO naslov/opis. `fe06-sponsors-trophies` i komponentni testovi provjeravaju grupe, prazno, linkove i fallback.
- Segment hero bez motion animacije i s adaptivnim bojama; tier kartice su naredni segment. Loading, browser/axe/vizual nisu provjereni.
