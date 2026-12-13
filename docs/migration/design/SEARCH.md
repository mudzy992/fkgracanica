# Pretraga — ugovor

- `/pretraga?q=&type=&page=` javno; Vite `SearchPage` → `PageHeroHeader`, `PremiumCard`/Input, `SearchResultSections`, facet dugmad i paginacija. GET `/search` s q/type/page; osam kategorija: news, players, clubs, matches, galleries, trophies, timeline i hallOfFame, `facets` brojevi i `meta.totalPages`.
- Manje od dva karaktera: postojeća poruka; nema rezultata: neutralno stanje. Greška DataError/retry, loading skeleton. Enter submit resetira filter i stranicu; URL back/forward, facet reset na prvu stranicu i prethodna/sljedeća. SEO title i URL, postojeća noindex politika Nexta ostaje. Svaki prikaz upita je React tekst, bez HTML interpretacije.
- Testovi Vite `fe06-search-page`, `facets`, `pv-variants`, `search-result-sections`: prazno, rezultati svih tipova, slug fallback, filter, paginacija i promjena URL-a. Next GET navigacija i dinamički SSR s klijentskom IP i nekeshiranim search endpointom; greška ide na boundary. Bez browser/axe/vizual potvrde.
