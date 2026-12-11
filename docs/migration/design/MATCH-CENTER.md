# Match centar — Vite ugovor

- `/utakmice/:id`, javni PublicLayout; MatchCenterPage: odobravanje i report za ovlaštene, toolbar, MatchScoreHero, highlights, postave, statistika, događaji i povezane vijesti.
- GET `/matches/:id`, statistika `/statistics/matches/:id/overview`, vijesti po utakmici i javne postavke; live/status/rezultat događaji moraju biti svježi, realtime konfiguracija samo kroz postojeći helper. Ovlaštenja `live.approve`/`live.manage`.
- Učitavanje skeleton, greška/nedostaje; Next 404 za nepostojeći ID; nedostajući grb inicijali, bez rezultata 0:0, prazni podaci sekcija. Toolbar vodi u ligu/live/admin, timovi linkaju klub, video sigurni embed. Status, sat i izmjene dostupni ekranskom čitaču.
- SEO naslov/opis/slika/canonical article iz utakmice; datum Sarajevo. Vite hero ima reduced-motion ulaznu animaciju; responsive 375/768/1280 i duga imena timova.
