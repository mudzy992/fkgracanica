# 04 — Matrica uloga i dozvola + refaktor dashboarda po ulogama

**Datum:** 2026-11-29  
**Status:** `VERIFIKOVANO (dokaz: backend/prisma/seed/rbac.ts, backend/src/**/*.controller.ts, frontend-next/src/proxy.ts, AdminLayout.tsx)`  
**Sažetak:** Izvedena je kompletna matrica **6 uloga × 42 backend dozvole** sa tačnim mapiranjem na backend guard (`JwtAuthGuard` + `PermissionsGuard` + `@RequirePermissions`), trenutni Next guard (`proxy.ts` / layout / stranica), UI prikaz i označene nekonzistentnosti. U drugom dijelu je kompletan prijedlog refaktora svih 6 dashboarda (struktura navigacije, šta se spaja/uklanja i šta se dodaje), spreman za implementaciju po principu **1 uloga = 1 segment** u fazi `F4`.

---

## 1. Pregled 6 RBAC uloga (`backend/prisma/seed/rbac.ts`)

| Uloga | Broj dozvola | Tipična namjena | Trenutno stanje u Next-u | Ciljna početna ruta |
|---|---:|---|---|---|
| **Administrator** | 42 / 42 | Potpuna kontrola sistema, RBAC-a, finansija, postavki i audita | `U TOKU` (generički ekran + dev artefakti + 404 `/admin/loyalty`) | `/admin` (Admin Command Center) |
| **Moderator** | 27 / 42 | Uredništvo, utakmice, igrači, članstvo, ulaznice, newsletter, poruke | `NIJE POČETO` (dijeli admin ekran; newsletter puca na 403) | `/admin` (Operations & Editorial Hub) |
| **Writer** | 5 / 42 | Pisanje vijesti, galerija, video/audio sadržaja, upload medija | `NIJE POČETO` (nema redakcijski pregled ni Tiptap) | `/admin` (Redakcijski studio) |
| **Komentator** | 2 / 42 | Vođenje live utakmica (`matches.read`, `matches.live`) | `NIJE POČETO` (nema fokusirani Matchday Live Desk) | `/admin` (Matchday Live Desk) |
| **Redar** | 1 / 42 | Skeniranje ulaznica na ulazu (`tickets.scan`) | `U TOKU` (samo ručni unos, bez kamera QR skenera) | `/admin/ulaznice/skener` |
| **Član** | 0 / 42 | Navijač / registrovani član (članska karta, ulaznice, profil) | `NIJE POČETO` (pogrešno usmjeren na `/admin`) | `/moj-racun` (`Q4`) |

---

## 2. Matrica uloga × dozvola × ruta/akcija (§4.3)

*Napomena za čitanje:* `Next guard` trenutno na svim `/admin/*` rutama ima samo `proxy.ts` provjeru kolačića `fk_access_token` (`F-SEC-004`) i fail-open `AdminLayout.tsx` (`F-RBAC-002`) — **nigdje** ne postoji provjera granularne dozvole na serveru!

| Uloga | Dozvola | Ruta / akcija | Backend guard | Next guard (trenutno) | UI (trenutno) | Nekonzistentnost |
|---|---|---|---|---|---|---|
| Administrator | `settings.read/update` | `/admin/postavke` (klub, SMTP, Monri) | `@RequirePermissions('settings.*')` | Samo cookie u `proxy.ts` | Prikazano svima u meniju ako `/auth/me` zakaže | **DA:** Fail-open layout (`F-RBAC-002`); neadministratori mogu otvoriti URL i dobiti 403 |
| Administrator | `users.read/create/update/delete` | `/admin/korisnici` | `@RequirePermissions('users.*')` | Samo cookie | Prikazano Administratoru | **DA:** Nema server-side `requirePermission` na ruti |
| Administrator | `roles.read/create/update/delete` | `/admin/uloge` | `@RequirePermissions('roles.*')` | Samo cookie | Ravna lista 42 dozvole | **DA:** Loš UX (`F-RBAC-006`) + nema server guard |
| Administrator | `audit.read` | `/admin/audit` | `@RequirePermissions('audit.read')` | Samo cookie | Prikazano | **DA:** Nema server guard |
| Administrator | `app_releases.*` | `/admin/aplikacija` | `@RequirePermissions('app_releases.*')` | Samo cookie | Prikazano | **DA:** Nema server guard |
| Administrator | `analytics.read` | `/admin/analitika` | `@RequirePermissions('analytics.read')` | Samo cookie | Prikazano | **DA:** Nema server guard |
| Moderator | `newsletter.read/create/send/delete` | `/admin/newsletter` | `@RequirePermissions('newsletter.*')` | Samo cookie | Stranica poziva `/settings` (`settings.read`) | **BLOKER UX (`F-RBAC-003`):** UI zove endpoint koji backend odbija sa **403** za Moderatora! |
| Moderator | `news.read/create/update/delete/publish` | `/admin/vijesti/*` | `@RequirePermissions('news.*')` | Samo cookie | Samo `<textarea>`, bez Tiptapa i status filtera | **DA:** Nedostaje Tiptap i publish workflow (`F-PAR-004`) |
| Moderator | `categories.*`, `pages.*`, `navigation.*` | `/admin/kategorije`, `/admin/stranice`, `/admin/navigacija` | `@RequirePermissions('pages.*' / 'navigation.*')` | Samo cookie | Parcijalni CMS builder | **DA:** Fale widget kontrole (`F-PAR-002`) |
| Moderator | `matches.read/create/update/delete/live` | `/admin/utakmice/*` | `@RequirePermissions('matches.*')` | Samo cookie | Code-golfed 8.697 chars/line | **DA:** Neodrživo i parcijalno (`F-B-002`, `F-PAR-003`) |
| Moderator | `players.*`, `squads.*`, `staff.*`, `clubs.*`, `competitions.*`, `seasons.*`, `standings.*` | `/admin/igraci`, `/ekipe`, `/osoblje`, `/klubovi`, `/takmicenja`, `/sezone`, `/tabela` | `@RequirePermissions('<domain>.*')` | Samo cookie | Flat dugi meni bez grupisanja | **DA:** 40+ linkova u jednom meniju, pretrpano |
| Moderator | `membership.*`, `tickets.read/create/update/scan` | `/admin/clanstvo`, `/admin/clanovi`, `/admin/ulaznice` | `@RequirePermissions('membership.*' / 'tickets.*')` | Samo cookie | Osnovne tabele | **DA:** Nedostaje CSV eksport i jasni KPI-jevi |
| Moderator | `contact.read/update`, `polls.*`, `sponsors.*`, `trophies.*`, `timeline.*`, `stadium.*`, `notifications.read` | Odgovarajuće `/admin/*` rute | `@RequirePermissions('<domain>.*')` | Samo cookie | Prikazano bez `NotificationBell` | **DA:** Nema `NotificationBell` niti live indikatora (`F-PAR-005`) |
| Writer | `news.read`, `news.create`, `news.update` | `/admin/vijesti`, `/nova`, `/[id]` | `@RequirePermissions('news.*')` | Samo cookie | Dugme „Objavi“/„Obriši“ može biti vidljivo iako Writer NEMA `news.publish`/`news.delete` | **DA:** UI pokazuje akcije koje backend odbija sa **403**! |
| Writer | `gallery.read/create/update`, `uploads.read/create` | `/admin/galerija`, `/admin/mediji` | `@RequirePermissions('gallery.*' / 'uploads.*')` | Samo cookie | Nema drag&drop progres ni media picker u vijestima | **DA:** Nedostaje editorial workflow |
| Komentator | `matches.read`, `matches.live` | `/admin/utakmice`, `/admin/utakmice/[id]/uzivo` | `@RequirePermissions('matches.read' / 'matches.live')` | Samo cookie | Otvara puni `/admin` umjesto live utakmice; forma dopušta klik na edit utakmice (`matches.update` -> 403) | **DA:** UI prikazuje akcije bez `matches.update`, fali komentatorska konzola (`F-PAR-003`) |
| Redar | `tickets.scan` | `/admin/ulaznice/skener` | `@RequirePermissions('tickets.scan')` | Samo cookie | Samo ručni unos, bez kamere; sidebar pokazuje suvišne stavke | **DA:** Nema kamera QR skenera (`F-RBAC-004`) i navigacija nije svedena na 1 klik |
| Član | *(0 admin dozvola)* — samo auth rute (`/auth/me`, `/membership/my`, `/tickets/my`) | `/admin` (pogrešno) → ciljno `/moj-racun` | `JwtAuthGuard` (bez admin dozvola) | `proxy.ts` pušta na `/admin` | Prazan `/admin` bez sadržaja | **DA (`F-RBAC-005`):** Član uopšte ne smije ulaziti u `/admin` shell |
| Sve uloge | *(nepostojeća dozvola)* | `/admin/loyalty` | Ne postoji ruta | `AdminLayout.tsx` link | Link vodi na **404** | **DA (`F-B-004`):** Mrtav link u navigaciji |

---

## 3. Prijedlog refaktora svih 6 dashboarda (faza `F4`: 1 uloga = 1 segment)

### Zajednička pravila novog Admin Shell-a (`F4.0`)
- **Fail-closed server guard:** `admin/layout.tsx` na serveru dohvaća `/auth/me` (sa tihim refresh-om preko BFF-a). Ako sesija nije validna → redirect na `/prijava`. Ako korisnik ima 0 admin dozvola (`Član`) → redirect na `/moj-racun`.
- **Jedan izvor istine za navigaciju (`src/lib/rbac/nav-config.ts`):** svaka stavka definiše `requiredPermissions: string[]`, grupu (`Pregled`, `Takmičenje`, `Redakcija`, `Klub & CMS`, `Publika & Prodaja`, `Sistem`) i `⌘K` prečicu.
- **Uklanja se:** svi dev/migracijski tekstovi, mrtav link `/admin/loyalty`, flat lista od 40+ linkova bez sekcija, prikaz dugmadi za koje korisnik nema dozvolu (`can(user, 'news.publish')`).
- **Dodaje se globalno:** `NotificationBell` (polling 30s + fokus refresh, `Q3`), `⌘K` Command Palette (filtrirana po dozvolama), mobilni drawer na 375/768px bez overflowa, `Breadcrumbs` i brzi prikaz aktivne uloge.

### Segment 1 — `Administrator` (`/admin` — Command Center)
- **Navigacija:** Svih 6 sklopivih grupa; sekcija *Sistem* (`Korisnici`, `Uloge`, `Postavke`, `Audit`, `Aplikacija`, `Analitika`) jasno odvojena.
- **Šta se spaja/uklanja:** Spajaju se duplirane brze kartice sa početne; uklanjaju se dev artefakti i `/admin/loyalty`; `/admin/uloge` grupiše 42 dozvole u harmoniku po domenama.
- **Šta se dodaje:** 4 KPI kartice (aktivni članovi, prodane ulaznice, neobjavljene vijesti, nepročitane poruke), *System Health & Audit* feed (zadnjih 10 kritičnih akcija), `EmailLogPanel` u `/admin/newsletter` i status Monri/SMTP konfiguracije u `/admin/postavke`.

### Segment 2 — `Moderator` (`/admin` — Operations & Editorial Hub)
- **Navigacija:** 4 grupe (`Takmičenje`, `Redakcija`, `Klub & CMS`, `Publika & Prodaja`) — sekcija *Sistem* potpuno skrivena.
- **Šta se spaja/uklanja:** Uklanja se poziv `/settings` iz `/admin/newsletter` (`F-RBAC-003`), spajaju se brzi pregledi članstva i ulaznica u jedan operativni blok.
- **Šta se dodaje:** Fokusirani red za odobrenje nacrta vijesti (`DRAFT` → `PUBLISHED`), naredna domaća utakmica s prečicama (*Uredi sastav*, *Otvori ulaznice*, *Live centar*), nepročitane kontakt poruke i newsletter kampanje sa `EmailLogPanel`-om.

### Segment 3 — `Writer` (`/admin` — Redakcijski studio)
- **Navigacija:** Samo 3 stavke (`Moje vijesti`, `Galerije`, `Mediji`) + `Profil`.
- **Šta se spaja/uklanja:** Skrivaju se dugmad *Objavi* (`news.publish`) i *Obriši* (`news.delete`), te sve takmičarske/sistemske stavke.
- **Šta se dodaje:** Tiptap WYSIWYG editor sa integrisanim media picker-om (`F-PAR-004`), lista vlastitih nacrta (`DRAFT`) i objavljenih članaka, brzi CTA *+ Nova vijest* i *+ Novi album*, drag&drop uploader s progress barom.

### Segment 4 — `Komentator` (`/admin` — Matchday Live Desk)
- **Navigacija:** Minimalna — `Live utakmice` + `Raspored` + `Profil`.
- **Šta se spaja/uklanja:** Skrivaju se forme za brisanje/kreiranje utakmica (`matches.create/update/delete` koje backend odbija); uklanja se nepotrebna admin buka na mobilnom ekranu.
- **Šta se dodaje:** Velika kartica aktivne/sljedeće utakmice s 1-klik ulazom u `/admin/utakmice/[id]/uzivo`, potpuno redizajnirana mobile-first komentatorska konzola (veliki touch targeti ≥48px za *Gol*, *Žuti/Crveni*, *Izmjena*, *Poluvrijeme/Kraj*, *Komentar*, timer i live Socket.IO status indikator).

### Segment 5 — `Redar` (`/admin/ulaznice/skener` — Gate Scanner Mode)
- **Navigacija:** Fokusirani full-screen mobilni mod (zaglavlje sa imenom redara, aktivnom utakmicom i dugmetom *Odjava* — bez bočnog admin menija).
- **Šta se spaja/uklanja:** Uklanja se kompletan admin sidebar za Redara; ručni unos koda postaje sekundarni tab ispod kamere.
- **Šta se dodaje:** Kamera QR skener (`html5-qrcode` / `BarcodeDetector`, `ADR-06`), trenutni full-screen zeleni (*VAŽEĆA — Sektor/Red/Sjedište*) / crveni (*VEĆ SKENIRANA / NEVAŽEĆA*) odgovor sa zvučnim signalom, brojač skeniranih ulaznica u sesiji i zadnjih 10 skenova.

### Segment 6 — `Član` (`/moj-racun` — Portal člana, izvan `/admin`)
- **Navigacija:** Javni header sa korisničkim menijem → `/moj-racun` tabovi: `Članska kartica`, `Moje ulaznice`, `Profil i sigurnost`.
- **Šta se spaja/uklanja:** Potpuno uklanjanje pristupa `/admin` shellu za 0-permission korisnike (`F-RBAC-005`).
- **Šta se dodaje:** Digitalna članska kartica sa brojem člana, statusom/datumom isteka i brzim produženjem (`/clanstvo`), pregled kupljenih ulaznica sa QR kodom spremnim za skeniranje na stadionu, i uređivanje profila/lozinke/avatara.
