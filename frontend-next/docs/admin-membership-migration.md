# Migracija admin modula Članstvo

Administratorska ruta `/admin/clanstvo-admin` koristi postojeći backend `/membership` API i zahtijeva `membership.manage`.

Migrirani tokovi uključuju listu članstava, statusne filtere, prikaz detalja i QR članske kartice, kreiranje članstva za postojeći korisnički email sa opcionalnom trenutnom aktivacijom, pregled QR kartice te grupni print/HTML izvoz izdatih kartica, kao i dozvoljene akcije aktivacije, obnove, suspenzije i otkazivanja. Pravila kada je koja akcija dostupna prate backend lifecycle util. Backend je i dalje autoritativan za autorizaciju i validaciju promjena.

Provjere su dostupne kroz `npm run test:membership-admin -w frontend-next` i auth-proxy integracijski test, koji pokriva zaštićeno čitanje, kreiranje, detalj i statusnu promjenu.
