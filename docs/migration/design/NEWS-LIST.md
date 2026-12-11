# Vijesti lista — Vite ugovor

- `/vijesti` pod PublicLayout: `NewsListPage`, `PageHeroHeader`, `NewsCategoryFilter`, `NewsFeedLayout`, `NewsGridLayout` i zajedničke news kartice.
- `GET /news-categories` i `GET /news/published`, pri izboru kategorije `?categoryId=...`; bez filtera featured, dvije compact, potom grid; sa filterom samo grid.
- Učitavanje: šest skeleton kartica; greška DataError s retry; prazno: EmptyState; kartice podržavaju sliku i izostanak slike. Kategorije su dugmad za tastaturu; kartice su linkovi na `/vijesti/:slug`.
- SEO: Vijesti / Najnovije vijesti, izvještaji sa utakmica i objave FK Gračanica.; canonical `/vijesti`. Vite animacije kartica/reduced motion; jedan glavni naslov.
