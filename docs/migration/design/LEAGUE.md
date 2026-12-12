# Liga — Vite ugovor

- `/liga` javna ruta: LeaguePage → LeagueCinematicHero, LeagueFilterBar, NextMatch, LiveMatches, StandingsSection, ResultsRound, TopScorers.
- GET `/seasons` (default aktivna/najnovija), odabrano ligaško izdanje → `/rounds?seasonId=`, `/statistics/standings?seasonId=&upToRound=`, `/matches?seasonId=`, top scorers/assists i own club. Pozicije se računaju prema prethodnom kolu.
- Sezona se mijenja pillom i resetuje filter kola; više od osam kola koristi select. Prazno/učitavanje/greška i retry; linkovi na klub, utakmicu, igrača i live; dugi nazivi, mobilna tabela/overflow.
- SEO, jedan h1, focus i tastatura, reduced motion; hero prikazuje broj timova, zadnje završeno kolo, lidera/bodove. Puna browser i vizualna verifikacija slijedi.
