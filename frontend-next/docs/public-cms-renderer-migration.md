# Next.js javni CMS section renderer

**Status: render path je migriran, puna widget ponašanja još su djelimična.** Koristi se na `/` i `/p/[slug]`, umjesto ranijih debug kartica koje su prikazivale widget config.

## Migrirano

- Server-renderuje sve tipove iz legacy widget schema registra: hero, news-feed, gallery, sponsors, next-match, last-result, featured-players, league-table, membership-cta, tickets-cta, trophies, newsletter CTA, rich-text, custom-html, cta-band i club-about-cta. `footer-about` ostaje globalni shell podatak.
- Poštuje CMS enabled flag i module flags; redoslijed je `sortOrder`. Nepriznati tip se ne prikazuje kao sirova config/debug kartica.
- News, galerija, sponzori, igrači, tabela, utakmice i trofeji se čitaju s odgovarajućih javnih API ruta uz 60 s fetch cache. `/` je request-rendered da se sadržaj ne zamrzne kao prazan build-time fallback.
- `generateMetadata` na početnoj i CMS slug stranici koristi CMS SEO title/description i canonical; nepostojeći CMS slug vraća Next not-found.
- Rich/custom HTML prolazi kroz `parseSafeCmsHtml`: whitelist tagovi, bez proizvoljnih atributa/stilova/event handlera, bez script/style/form/iframe/object/embed/SVG sadržaja, a linkovi ograničeni na sigurne URL šeme. Odbijeni elementi ne postaju izvršiv HTML.
- `news-feed` ima latest i featured raspored; `gallery` podržava `mode: single` uz SSR foto-grid i keyboard-omogućeni lightbox. Mock-API HTTP smoke provjerava hero, news, gallery modal entry, module-flag filter, disabled/unknown sekcije, SEO i CMS XSS payload.

## Otvorene widget razlike

- Category filter se trenutno primjenjuje nakon učitavanja objavljene liste umjesto server query parametra.
- Newsletter widget je zasad CTA (ne interaktivni subscribe form); rich content namjerno uklanja slike i embedove radi sigurnog SSR-a.
- Hero/club-about animacije, match dock, sponsor tier kompozicija i neke legacy responsive konfiguracije još nisu prenesene.
- Hero/club-about animacije, match dock, sponsor tier kompozicija i neke legacy responsive konfiguracije još nisu prenesene.
- Potrebni su browser screenshot/accessibility testovi nad stvarnim CMS sadržajem i regresijski testovi za svaki widget config.

Nijedna stavka u ovom dokumentu ne znači da je puna CMS UI pariteta završena ili da je Vite spreman za uklanjanje.
