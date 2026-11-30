# Aktivni poslovi

**Jedini aktivni posao:** [Potpuna Next.js migracija i refaktor dashboarda](docs/active/2026-11-27-nextjs-dashboard.md)
**Status:** AKTIVAN — nije završeno · **Pokrenuto:** 2026-11-27

## Konačni cilj

- Cijeli web radi na Next.js-u; u produkciji i development workflowu više nema Vite web aplikacije.
- Svi dashboardi su potpuni po ulogama, jednostavni za korištenje i sigurno zaštićeni dozvolama.
- Funkcionalni paritet, testovi, deployment i produkcijski cutover su dokazani prije uklanjanja Vite-a.

## Trenutna procjena

NEXT/DASH segmenti od 27.11.2026. ostaju zatvoreni kao istorijski audit zapisi, ali **ne znače da je konačni cilj već ostvaren**. Trenutni produkcijski Dockerfile još služi Vite; Next nema sve postojeće rute/tokove, a ranije su postojale admin navigacijske veze bez Next stranica. Postavljen je zajednički Next javni shell; same-origin auth/API BFF, session gate, role-based landing, TypeScript/lint provjera i lockfile su popravljeni. Prvi admin modul (Obavještenja: lista, paginacija i read akcije) je migriran. Dodan je i osnovni javni Next live centar (`/live/[id]`) s rezultatima, događajima, validiranim YouTube embed-om, Socket.IO public eventima i polling fallbackom; `/live/[id]` je sada funkcionalno kompletiran kroz prematch (teren/postave/countdown/audio/sponzori/ticket CTA), Socket.IO + polling fallback, live clock/semafor, prijenos, stats overlay/toast/timeline i halftime/produžeci/penali. Mock SSR/BFF smoke i unit/gateway testovi prolaze; stvarni browser↔backend/video/audio E2E još treba potvrditi. Auth/BFF smoke, 5 role-home i 2 admin-nav testa prolaze; dodatno su nakon instalacije Next workspace zavisnosti prošli frontend-next lint, typecheck, production build, Monri testovi (2/2) i prošireni auth/BFF smoke (obavještenja, newsletter odjava, Monri i postojeći auth tokovi). Puni browser E2E i preostali moduli su još otvoreni. Dodatno su migrirani `/platforma` showcase sa javnim API podacima i kontakt/newsletter BFF formama te `/admin/postavke` s javnim/privatnim konfiguracijama, modulima, grupisanim poljima, dependency pravilima, permission guardom, privatnom potvrdom i YouTube validacijom. Postavke su preko BFF-a pokrivene mock-backend read/write testovima i imaju model/navigacijske testove; Next picker grba koristi medijsku biblioteku, pretragu, preview i dozvolu media.read. Sljedeći modul `/admin/korisnici` je također migriran: korisnički CRUD/paginacija/pretraga i RBAC role-permission paneli su permission-filtered, sa zaštitom sistemskih rola; route/model i mock-BFF CRUD testovi prolaze. Potom je unaprijeđen `/admin/mediji` iz placeholdera u biblioteku s mapama, multipart uploadom, progress/partial retry, pretragom/paginacijom, uređivanjem, zamjenom, brisanjem i grupnim premještanjem/brisanjima; akcije su podijeljene po media permisijama. Detalji, faze i exit criteria su u [aktivnom planu](docs/active/2026-11-27-nextjs-dashboard.md), a potpuni inventar migracije u [route/feature matrici](docs/active/2026-11-27-route-parity.md).

## Pravilo statusa

Ovo je jedini aktivni plan. Raniji planovi su u [`docs/archive/plans/`](docs/archive/plans/), audit zapisi u [`docs/audits/`](docs/audits/). Zatvorene stavke ne označavati kao završetak cijelog programa bez prolaska konačnih kriterija iz aktivnog plana.
