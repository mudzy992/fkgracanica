# Migracija admin modula Baština

Ruta `/admin/naslijede` sada pruža jedinstven Next.js interfejs za Hall of Fame i Muzej.

- Hall of Fame koristi `GET /hall-of-fame` te `POST`, `PATCH /:id` i `DELETE /:id`; UI čuva `name`, `role`, `years`, `bio` i `imagePath` (uz podršku za naslijeđeni `photoPath`). Potrebna dozvola za administraciju je `hall-of-fame.manage`.
- Muzej koristi `GET /museum` te `POST`, `PATCH /:id` i `DELETE /:id`; kategorije i validacija godine prate backend allowlistu. Potrebna dozvola je `museum.manage`.
- Kartice su dostupne samo kada korisnik ima odgovarajuću dozvolu i modul `modules.hallOfFame` ili `modules.museum` nije isključen. Backend ostaje autoritativan za autorizaciju upisa.
- Pristup biraču medija traži `media.read` ili `media.manage`; putanju slike i dalje je moguće upisati ručno.
- Provjera modela: `npm run test:heritage-admin -w frontend-next`; ruta je uključena u admin navigaciju i client-side route guard.
