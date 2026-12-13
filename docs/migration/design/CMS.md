# CMS /p/:slug — ugovor

- Javna `/p/:slug` koristi `GET /cms/pages/:slug`, 404 → `notFound()` (stvarni HTTP 404), ostale greške boundary; dinamički SSR i IP/cache politika. Vite `CmsDynamicPage` → `PageRenderer` → `WidgetRenderer`, sortirani uključeni widgeti, divider osim prije hero; postojeći BS/EN SEO i widget podaci.
- `custom-html` i `rich-text` isključivo `SafeCmsHtml`, testovi protiv script, javascript URL i onerror; ostali widgeti koriste postojeće sigurne medijske i link helpere. Prazna stranica nema novu poruku, kao Vite.
- Test `cms-renderer-http` pokriva HTTP, BS/EN, widgete i sigurni HTML; `f3-not-found` stvarni HTTP 404. Animacije, browser/axe i vizual nisu provjereni.
