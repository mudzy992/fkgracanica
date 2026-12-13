# Platforma i ShowcaseGate — ugovor

- `/platforma` zaseban layout, `GET /public/showcase`; Vite `ShowcasePage` → Chrome, Hero, Surfaces, Journey, šest Catalog sekcija, Mobile, Roles, Roadmap, CTA i kontakt; podaci club/modules/sections/roles. Loading/error, mobilni meni, kontakt, linkovi i reduced motion; SEO i dinamički favicon. Public API, dinamički SSR uz IP i cache zaštitu.
- Gate u public shell-u: zadano OFF, `feature.showcaseMode === 'true'` ili `?showcase=1`, čeka flagove bez javnog flasha; SSR javni sadržaj ostaje hidden za ISR, greška flagova nije tiha prazna stranica. `/live`, `/prijava`, `/platforma` imaju posebne Vite layoute. Testovi `showcase-gate`, `showcase-page`, contact, sekcijske varijante; browser i vizual ostaju.
- Next već ima `ShowcaseClient`/gate; revizija pojedinih Vite sekcija i ponašanja slijedi. Vite animacije, favicon, pristupačnost i 1024–1279 još nisu potvrđeni.
