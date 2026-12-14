# Presjek javnih API ugovora — izvorni kod, ne zamjena za runtime

Pregledani su kontroleri/servisi u `backend/src` (zaštićeni, nisu mijenjani) i Next pozivi. „Da, površinski“ označava podudaranje vanjskog oblika i obaveznih polja iz pregledanog koda, ne dokaz svih ugniježđenih svojstava ni realnog SSR-a. Bez punog seeded runtimea ovdje ne označavamo nedokazano kao potpuno podudaranje. `e2e/club-profile.spec.ts` provjerava direktan odgovor stvarnog seedovanog `ClubPublicService.getBySlug`, ne ručni mock; rezultat nove provjere tek treba sačekati.

| Ruta | Endpoint | Oblik iz backend izvora | Oblik koji Next očekuje | Podudara se |
|---|---|---|---|---|
| `/klub/[slug]` | `/clubs/public/:slug` | `{club,stadium,squad,seasonStats,participations,players}` | isti envelope; guard provjerava club id/name/slug, dublja polja koristi kod rendera | Površinski da; **HTTP 500 na seedu, uzrok otvoren** |
| `/igrac/[id]` | `/players/:id/public`, `/players/:id`, `/players/:id/matches` | profil objekat ili null/prazan odgovor; historija lista | profil id/firstName/lastName, historija lista; prazni odgovor smatra odsustvom | Površinski da; nedostajući 404 u E2E prošao |
| `/utakmice/[id]` | `/matches/:id`, `/statistics/matches/:id/overview`, `/news/published` | objekat s klubovima i lineup/relations; overview objekat; vijesti lista | objekat id/klubovi/status i overview; lista | Površinski da, nepotpun dubinski kontrakt |
| `/vijesti`, `/vijesti/[slug]` | `/news/published`, `/news/slug/:slug` | lista objavljenih; objekt s `newsInclude` ili 404 | lista; objekt id/title/slug/content | Površinski da |
| `/liga` | `/seasons`, `/statistics/standings`, `/rounds`, `/matches` | liste sezona/edicija, tabela, kola i mečeva | liste; sezona s edicijama | Površinski da, provjera svih polja nije završena |
| `/galerija`, `/galerija/[slug]` | `/gallery`, `/gallery/slug/:slug` | lista ili objekat s `photos`, 404 | lista; id/title/slug i photos | Površinski da |
| `/tim` | `/clubs/own`, `/clubs/:id/squad`, `/clubs/:id/stats`, `/clubs/:id/participations` | klub ili null/prazno; `{formation,slots}`; stats objekat; lista | klub id/name ili null; squad slots, stats, lista | **Ne potpuno**: backend null može biti prazan HTTP 200, strogi `publicData` ne prihvata prazan body; relevantno kad nema own kluba |
| `/sponzori` | `/sponsors` | Prisma `findMany` lista | lista | Površinski da |
| `/trofeji` | `/trophies` | Prisma `findMany` lista | lista | Površinski da |
| `/muzej` | `/museum` | Prisma `findMany` lista | lista | Površinski da |
| `/o-klubu` | `/club-timeline`, `/clubs/own`, `/hall-of-fame` | liste timeline i hall; own klub ili null/prazno | liste i klub objekt/null | **Ne potpuno**: own-club prazan 200 nije podržan |
| `/o-klubu/kuca-slavnih` | `/hall-of-fame` | Prisma `findMany` lista | lista | Površinski da |
| `/p/[slug]` | `/cms/pages/:slug` | objekt s filtriranim `sections` ili 404 | id/title/slug, `sections` | Površinski da; prazne sekcije Vite nema heading |

Navedena dva prazna own-club odgovora proizlaze iz `ClubsService.findOwn()` i ponašanja Nest adaptera; test protiv stvarnog praznog seedu nedostaje. Ne mijenjati transportne greške/429 u uspjeh i ne keširati neuspješne odgovore.
