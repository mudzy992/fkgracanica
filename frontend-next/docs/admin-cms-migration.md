# Migracija admin modula CMS

`/admin/cms` i `/admin/cms/pages/[id]` su zaštićene `cms.manage` dozvolom. Hub upravlja stranicama i glavnim menijem; page builder podržava meta/SEO podatke, objavu/nacrt, zabranu brisanja sistemskih i objavljenih stranica, dodavanje widgeta iz backend kataloga, konfiguraciju JSON objektom, uključivanje/isključivanje, brisanje i promjenu redoslijeda sekcija. Promjene se šalju postojećim CMS endpointima.

Glavni meni čuva sistemske stavke, podržava custom linkove i vezivanje na CMS stranice, aktivaciju, redoslijed i postojeću hijerarhiju kroz API `PUT /cms/menus/main`.

Napomena: builder uključuje polja prilagođena postojećim widget tipovima i napredni JSON pregled; nije prenesen legacy vizualni preview iframe. Javni CMS renderer nije izmijenjen.

Provjere: `npm run test:cms-admin -w frontend-next`, admin-nav i auth-proxy CMS pages/widgets/sections/menu CRUD integracija.
