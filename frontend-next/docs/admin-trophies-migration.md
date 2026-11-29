# Migracija admina trofeja

Admin za trofeje je dostupan na `/admin/trofeji` i ograničen dozvolom `trophies.manage`. Omogućava pregled, kreiranje, uređivanje i brisanje trofeja, uključujući naziv, godinu, takmičenje, opis, sliku i oznaku istaknutog trofeja. Pravilo da samo jedan trofej može biti istaknut ostaje na backendu.

Postojeći API je sačuvan: `GET/POST /trophies`, `PATCH /trophies/:id`, `DELETE /trophies/:id`. Slika se može odabrati iz biblioteke medija uz dozvolu `media.read`/`media.manage`, ili se njena putanja može unijeti ručno.

Provjere: trophy model testovi, admin-nav testovi i auth-proxy integracija za list/create/update/delete.
