# Kuća slavnih — Vite ugovor

- `/o-klubu/kuca-slavnih` pod PublicLayout; `HallOfFamePage`, `HallOfFameCinematicHero`, `HofLegendCard`, `HofLegendDialog`, `PageContainer`.
- `GET /hall-of-fame`: id, name, years, role, bio, imagePath/photoPath; grupisanje prema prvoj godini, silazno, imena abecedno; hero pokazuje broj legendi i grupa godina.
- Učitavanje: šest skeletona; greška: DataError/retry; prazno: EmptyState; bez slike inicijalni prikaz; kartica otvara dijalog s biografijom, tipkovnica i fokus moraju raditi.
- SEO naslov Kuća slavnih i opis Legende FK Gračanica; povratni link na `/o-klubu`; animacije Vite uz reduced-motion, jedan glavni naslov.
