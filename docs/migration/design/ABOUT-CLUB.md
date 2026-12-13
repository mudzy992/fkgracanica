# O klubu — ugovor

- `/o-klubu`: javni dinamički SSR, `GET /clubs/own`, `/club-timeline`, `/hall-of-fame`; dijeli cache javnih GET-ova i prosljeđuje IP pri dohvaćanju. Greška nije prazno stanje.
- Vite `ClubTimelinePage` → `ClubStoryColdOpen`, `ClubStoryFilm` (sort po godini i sortOrder, progress, chapter background i expandable rich content), `ClubStoryCoda` (slike i linkovi). Prazna lista zadržava cold open i `EmptyState`; loading skeleton. Grb crestPath/logoPath, prvi year u naslovu; strelica skrola na film. SEO naslov i opis kluba.
- Poglavlja se razvrstavaju stabilno, slike su opcionalne, HTML opis se sanitizira preko `SafeCmsHtml`; progress omogućava navigaciju tastaturom i skrolom, poštuje reduced motion. Coda vodi na historijske stranice. Testovi: Vite `fe06-club-timeline*` i story komponente.
- Segment cold open koristi Next Image zbog postojećeg LCP guarda; animacija, film, coda i browser/axe/vizual ostaju za naredne segmente.
