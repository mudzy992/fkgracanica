# Vijest detalj — Vite ugovor

- `/vijesti/:slug`, javni pristup; NewsDetailPage → NewsArticleHero, video, RichContent, NewsGalleryPhotos, NewsRelatedMatches/Players, NewsCommentsSection.
- GET detalja vijesti po slugu: naslov, sadržaj, cover, kategorija, datum, video, galerija, povezane utakmice/igrači; komentari po ID-u. Nedostajući slug: Next HTTP 404 (sigurnosni/SEO ugovor); greška ne postaje prazni sadržaj.
- Učitavanje: skeleton hero/tekst; bez slike gradijent; neispravan video status. Hero link na vijesti; galerija/lightbox i komentari zahtijevaju tastaturu/fokus, auth za pisanje; dugi tekst i prazni povezani odjeljci.
- SEO title/description, canonical, article OG i datum; jedan h1. HTML mora proći SafeCmsHtml, video siguran URL; vrijeme Europe/Sarajevo.
