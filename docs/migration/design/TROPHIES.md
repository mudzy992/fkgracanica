# Trofeji — ugovor

- `/trofeji`, javni GET `/trophies`, dinamički SSR sa IP/cache zaštitom; Vite `TrophiesPage` → `TrophiesCinematicHero`, `TrophyFeaturedShowcase`, `TrophyCard`, `NewsSectionTitle`; featured bira `splitFeaturedTrophy`, ostali su kartice. Hero prikazuje ukupan broj, godinu istaknutog i broj različitih takmičenja.
- Prazno zadržava hero + EmptyState, loading skeleton, greška DataError/retry; opcionalna slika i opis, siguran HTML, SEO naslov i opis. Testovi Vite `fe06-sponsors-trophies` i hero/showcase varijante.
- Hero segment bez motion animacije; showcase, kartice, browser/axe/vizual slijede.
