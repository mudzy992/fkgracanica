# Migracija admin modula Komunikacije

Ruta `/admin/komunikacije` prikazuje samo sekcije koje dozvoljavaju `contact.read` i/ili `newsletter.read`. Kontakt poruke podržavaju paginaciju, pretragu, filter nepročitanih, detaljni prikaz, označavanje pročitano/sve pročitano i brisanje.

Newsletter sekcija ima paginiranu/pretraživu listu pretplatnika, CSV izvoz i odjavu. Kampanje podržavaju nacrt, sigurni HTML preview u sandbox iframe-u, opcionalni CTA link, slanje uz potvrdu i prikaz napretka (polling dok se kampanja šalje). Kreiranje/preview/slanje zahtijeva `newsletter.manage`; slanje je onemogućeno bez `settings.read` i uključenog `newsletter.blastEnabled`.

Sve operacije idu kroz same-origin BFF do postojećih backend endpointa, koji ostaju autoritativni za RBAC. Testovi pokrivaju model kampanja, navigaciju i mock-backend integraciju kontakt/newsletter tokova.
