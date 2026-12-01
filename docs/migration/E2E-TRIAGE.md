# F6-0 — Trijaža prvog E2E pokretanja

**Status:** `U TOKU` — čekaju se rezultati. U poruci je navedeno da su `results.json`, HTML izvještaj i trace fajlovi priloženi, ali ti fajlovi nisu dostupni u ovom workspaceu. Datum, okruženje i commit tog pokretanja nisu potvrđeni: tekst sadrži samo predloške. Korisnik je odobrio izolovani GitHub Actions E2E workflow; dok se taj run ne izvrši i artefakti ne pregledaju, nije moguće utvrditi njegove padove niti izvršiti updater Matrice 03.

| Test | Uzrok (OKOLINA / TEST / STVARNI BUG NEXT / STVARNI BUG BACKEND / NEJASNO) | Dokaz (trace/log) | Popravka i ponovno pokretanje |
|---|---|---|---|
| GitHub Actions — Build, start and seed isolated E2E stack | NEJASNO | [Run 46592687853](https://github.com/mudzy992/fkgracanica/actions/runs/46592687853), job 142454153109: setup je pao (exit 1), Playwright je preskočen; artefakt je uploadovan, ali njegov blob host i GitHub log host nisu dostupni iz sandboxa. | Dodati dijagnostičke check anotacije i ponoviti run radi identifikacije stvarnog uzroka; popravka još nije potvrđena. |
| Seed E2E plaćene ulaznice | OKOLINA | [Run 46593512554](https://github.com/mudzy992/fkgracanica/actions/runs/46593512554), `E2E-setup-2` anotacija: Prisma `Invalid value for argument status. Expected TicketStatus`, za `status: PAID`; `backend/prisma/schema.prisma` i `backend/src/ticketing/admission-scan.ts` zahtijevaju `PAID_AT_BOX_OFFICE`. Playwright preskočen. | Seeder koristi `PAID_AT_BOX_OFFICE` za kreiranje i reset; provjera šeme lokalno PASS, stvarno ponovno pokretanje slijedi na Actions. |
| Playwright testovi | NEJASNO | U runovima 46592687853 i 46593512554 nisu pokrenuti i `results.json` nije nastao. | Nakon prvog izvršavanja evidentirati **svaki** pad zasebno. |

Nijedan test nije potvrđen kao prolazan na osnovu ove trijaže. Matrica 03 ostaje neizmijenjena. Za backend bug evidentirati dokaz i prijedlog u `01-FINDINGS.md` i `06-MOBILE-IMPACT-AND-FOLLOWUP.md`; backend ne mijenjati. Za svaki ispravljeni test dokumentovati novo pokretanje i stvarni rezultat ili razlog zašto nije mogao biti pokrenut. Ne slabiti pokrivenost ni asercije.
