# Muzej — Vite ugovor

- `/muzej`, javna ruta pod PublicLayout; `MuseumPage.tsx`, `MuseumCinematicHero`, `MuseumFilters`, `MuseumExhibitCard`, `NewsSectionTitle`, `PageContainer`.
- `GET /museum`: id, title, year, category, imagePath, description; brojevi jedinstvenih godina i kategorija, filtriranje po oba kriterija, godine silazno, kategorije sortirane.
- Učitavanje: šest skeletona; greška: DataError s retry; prazno i bez rezultata: EmptyState; bez slike godina ili tačka. Opis prolazi sigurni rich HTML.
- Tipke filtera i linkovi shella pristupačni tastaturi; kartice i hero imaju Vite animacije / reduced-motion. Meta: Muzej, Artefakti i historija FK Gračanica. Jedan glavni naslov; izlazi kroz shell.
