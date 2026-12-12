# Galerija — ugovor

- `/galerija`: javni objavljeni albumi `GET /gallery?status=PUBLISHED` (id, slug, title, photos[].path), bez novih endpointa; dinamički SSR prosljeđuje IP i javnu cache politiku.
- Vite: `GalleryListPage` → `PageHeroHeader`, `GalleryListBento`; naslov, fotografija albuma, broj fotografija i ciklus šest bento rasporeda; klik na `/galerija/:slug`. Prazna lista ima EmptyState, učitavanje šest skeletona, greška DataError/refetch.
- Vite testovi `fe06-gallery-pages` i `fe06-gallery-list-bento`: prazno, učitavanje, greška/refetch, album bez slike, album sa slikama/brojem/linkom, više rasporeda; metadata naslov. Next greške ostaju u segment boundaryju s retry, ne pretvaraju se u prazan sadržaj.
- Detalj `/galerija/:slug`: `GET /gallery/slug/:slug`, hero, opis, foto bento/lightbox i metadata; nedostajući album stvarni 404. Sigurni HTML isključivo `SafeCmsHtml`. Segment detalja slijedi.
- Ograničenja: animacija ulaska i prikaz listnog skeletona nisu portirani (segmentni loading uzrokuje soft-404 detalja); browser fokus/axe i vizualna provjera ostaju; lokalizacija BS/EN kao Vite.
