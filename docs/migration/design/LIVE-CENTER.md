# Live centar — Vite ugovor

- `/live/:id` poseban layout: LiveMatchPage → SCHEDULED LivePreMatchShell; LIVE/HALFTIME s liveStreamUrl LiveStreamBroadcast, inače LiveCenterShell; završeno/ostali statusi sažetak i linkovi.
- GET `/matches/:id`, postavke, sponzori, ticketing config i klub-squad za postave; realtime događaji i sat, settings `live.prematchAudioUrl`; tiket CTA samo za vlastiti domaći klub, uključeni modul i aktivnu prodaju.
- Prije utakmice odbrojavanje s ukupnim satima, rotacija postava svaka 12 s, sponzori, audio; stream/live događaji/sastavi/komentari/halftime. Prazni i nedostajući podaci, bez grba, neispravan video i mrežne greške; 404 za nepostojeći ID.
- SEO article title/description/canonical i status; keyboard/fokus, reduced motion, dugi nazivi; live nikad dugo keširati, zaštititi video i Socket.IO koristiti samo preko postojeće konfiguracije.
