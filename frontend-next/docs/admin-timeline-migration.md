# Migracija admina historije kluba

Historija kluba je u Next.js adminu dostupna na `/admin/timeline`, uz provjeru `club-timeline.manage`. Admin omogućava pregled i filtriranje događaja po godini, kreiranje/uređivanje/brisanje događaja te promjenu redoslijeda događaja unutar iste godine. Podržani su naziv, godina, opis i putanja slike; biblioteka medija dostupna je uz `media.read` ili `media.manage`.

Postojeći API ostaje nepromijenjen: `GET/POST /club-timeline`, `PATCH/DELETE /club-timeline/:id` i `POST /club-timeline/reorder`. Javna GET lista ostaje backend-javna, a mutacije su backendom zaštićene dozvolom `club-timeline.manage`.

Provjere: timeline model testovi, admin-nav testovi, auth-proxy integracija i production build.
