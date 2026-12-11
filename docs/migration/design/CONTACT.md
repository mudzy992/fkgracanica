# Kontakt — Vite ugovor

- `/kontakt`, javna ruta pod PublicLayout: `ContactPage`, `ContactCinematicHero`, `ContactInfoAside`, `ContactFormPanel`, `PageContainer`.
- `GET /settings/public`: contact.email, contact.phone, contact.address; hero pokazuje dostupne vrste kontakta, info email/tel linkove i adresu. Bez podataka tekst s uputom na formu.
- `POST /contact`: ime, email, predmet i poruka; validacije i stanje slanja, greška, potvrda; prijavljenom korisniku popuni ime i email. Formu dostupnu tastaturi i označena polja zadržati.
- SEO: Kontakt / Kontaktirajte FK Gračanica; Vite hero i Reveal animacije uz reduced-motion; ulaz/izlaz kroz shell i kontaktne linkove.
