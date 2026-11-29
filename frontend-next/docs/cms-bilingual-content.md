# Bilingual public CMS content (BS/EN)

Next public pages keep the existing browser preference key `fk_lang` in localStorage. The language provider mirrors that preference into a one-year, same-site `fk_lang` cookie so request-rendered CMS pages and their metadata can use the same locale before hydration. The cookie is a non-sensitive UI preference; localStorage remains the browser-side source of truth and the cookie falls back to Bosnian when absent or invalid.

## Field conventions

CMS content can be translated incrementally; existing single-language values continue to render unchanged.

- Locale object: `{ "bs": "Naslov na bosanskom", "en": "English title" }`.
- Sibling fields: `title_en` / `title_bs`, or `titleEn` / `titleBs`.
- The same convention applies recursively to section configs, arrays such as CTA buttons, nested site/footer config, and CMS page SEO fields (`title`, `seoTitle`, `seoDesc`).
- Main navigation accepts `label_en` / `labelEn` or a locale object in `label`.

Resolution order is requested locale, unsuffixed legacy value, then the other locale if no legacy value exists. Translation-only fields are removed from the selected rendering object so they are not accidentally displayed as separate config values. No automatic machine translation is performed.

The home page and `/p/[slug]` select translated CMS sections and page SEO fields using the request cookie; the showcase payload and public API records for news listings/categories/articles, club timeline, Hall of Fame, museum exhibits, club and player details, gallery lists/details, squad, standings, sponsors, trophies, search results, app release notes, and match detail pages use the same recursive resolver. Fixed-route titles/descriptions use localized metadata dictionaries in `lib/public-metadata.ts`. English metadata is only available when English CMS/API fields are supplied; legacy values remain the fallback. Canonical URLs remain the current route, so hreflang/locale-specific URL SEO is still a separate cutover item.
