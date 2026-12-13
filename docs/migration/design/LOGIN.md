# Prijava — ugovor

- `/prijava` izvan PublicShell, noindex; Vite `LoginPage` standalone centrirana kartica, email/lozinka (email validacija, lozinka najmanje 6), poruka greške, submit/loading, link Nazad; prijavljen korisnik se odmah preusmjerava na dozvoljenu destinaciju prema ulozi.
- Next koristi BFF kolačiće (`/api/auth/login` / `/api/auth/me`), `sanitizeNextPath` za `?next=` prije svakog preusmjeravanja i postojeći `resolvePostLoginDestination` koji sprečava pristup člana u `/admin`; nema tokena u generisanim URL-ovima. Bez mijenjanja API-ja.
- Vite `LoginPage.test` i `fe06-login-page-flow` obuhvataju validaciju, greške, submit, prijavljenog korisnika i povratak. Browser E2E i vizual ostaju za provjeru.
