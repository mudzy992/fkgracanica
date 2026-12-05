# Dokumentacija projekta

Ovo je centralno mjesto za projektnu dokumentaciju. Jedini izvor istine za AI agente je korijenski [`AGENT.md`](../AGENT.md), a jedina aktivna inicijativa je migracija Vite → Next.js i refaktor 6 dashboarda po ulogama u [`docs/migration/`](migration/STATUS.md) (vidi i [`ACTIVE_WORK.md`](../ACTIVE_WORK.md)).

Vite kod je uklonjen s ove grane. Neizmijenjeni `frontend/package.json` ostaje kao workspace nadgrobni manifest do MOB-09; istorijske dokumente ne tretirati kao upute za trenutno stanje. Produkcija i staging nisu ovim promijenjeni.

## Organizacija

| Direktorij | Sadržaj | Status |
|---|---|---|
| [`migration/`](migration/STATUS.md) | Aktivna inicijativa: Vite → Next.js migracija, nalazi A–K, matrice, plan `F0`–`F9`, mobile zaštita, cutover | **Aktivno (Izvor istine)** |
| [`active/`](active/) | Raniji nacrti migracije (`2026-11-27-*`) | Istorijsko — zamijenjeno sa `migration/` |
| [`audits/`](audits/) | Historijski audit protokoli, izvještaji i segmenti | Istorijski zapisi (indeks: `migration/09-LEGACY-DOCS-INDEX.md`) |
| [`matrices/`](matrices/README.md) | Starije matrice | Zamijenjeno matricama u `migration/03`, `04`, `05` |
| [`archive/agent-rules/`](archive/agent-rules/README.md) | Arhivirana konfliktna Cursor pravila (`.cursorrules`, `.cursor/rules/*`) | Penzionisana 2026-11-29 |
| [`archive/plans/`](archive/plans/) | Raniji `.cursor/plans` dokumenti | Penzionisani; nisu aktivni |
| [`archive/legacy/`](archive/legacy/) | Ranija dokumentacija iz `docs/_retired` | Penzionisana |
| `./` | Arhitektura, backend, frontend, mobilna aplikacija, CI, konvencije, odluke, infrastruktura, testiranje | Referentna tehnička dokumentacija |

## Aktivna migracija (`docs/migration/`)

- [STATUS.md](migration/STATUS.md) — Trenutni status (1 stranica)
- [00-WORKSPACE-SETUP.md](migration/00-WORKSPACE-SETUP.md) — Postavka radnog prostora, klasifikacija pravila i baseline
- [01-FINDINGS.md](migration/01-FINDINGS.md) — Nalazi revizije po oblastima A–K (46 nalaza, Top 10 rizika)
- [02-IMPLEMENTATION-PLAN.md](migration/02-IMPLEMENTATION-PLAN.md) — Plan implementacije (`F0`–`F9`, 1 uloga = 1 segment)
- [03-ROUTE-PARITY-MATRIX.md](migration/03-ROUTE-PARITY-MATRIX.md) — Matrica 70 legacy Vite ruta i formula procenta
- [04-ROLE-PERMISSION-MATRIX.md](migration/04-ROLE-PERMISSION-MATRIX.md) — Matrica 6 uloga × 42 dozvole + refaktor dashboarda
- [05-API-CONTRACT-INVENTORY.md](migration/05-API-CONTRACT-INVENTORY.md) — Inventar 272 API rute, Socket.IO i automatska zaštita
- [06-MOBILE-IMPACT-AND-FOLLOWUP.md](migration/06-MOBILE-IMPACT-AND-FOLLOWUP.md) — Zamrznuto za mobilnu + 7 stavki odloženog API v2 posla
- [07-CUTOVER-AND-ROLLBACK.md](migration/07-CUTOVER-AND-ROLLBACK.md) — Docker/proxy cutover, Go/No-Go i <5-min rollback
- [08-DECISIONS-AND-OPEN-QUESTIONS.md](migration/08-DECISIONS-AND-OPEN-QUESTIONS.md) — Samostalne odluke (`ADR-01`–`06`) i pitanja (`Q1`–`Q4`)
- [09-BACKLOG-OUT-OF-SCOPE.md](migration/09-BACKLOG-OUT-OF-SCOPE.md) — Ideje van scopea (samo zapisane)
- [09-LEGACY-DOCS-INDEX.md](migration/09-LEGACY-DOCS-INDEX.md) — Indeks istorijskih planova, audita i dokumentacije

## Brzi ulazi

- [Pravila za AI agente](../AGENT.md)
- [Aktivni poslovi](../ACTIVE_WORK.md)
- [Status migracije](migration/STATUS.md)
- [Plan implementacije (`F0`–`F9`)](migration/02-IMPLEMENTATION-PLAN.md)
- [Historijski auditi](audits/README.md)
- [Arhiva i penzionisani planovi](archive/README.md)
- [README repozitorija](../README.md)

## Kompatibilnost i izuzeci

Dokumenti su centralizovani pod `docs/` po kategorijama. Zbog postojećih editor-integracija i starih relativnih linkova, ranije putanje `AUDIT/`, `.cursor/plans/`, `.cursor/docs/matrices/` i `docs/_retired/` ostavljene su kao symlinkovi na nove lokacije. Ne kreirati nove dokumente kroz stare putanje.

Nekoliko Markdown fajlova ostaje pored pripadajućih alata/koda jer su konvencionalni ulazi ili lokalna uputstva: korijenski `README.md`, `AGENT.md`, `AGENTS.md`, `CLAUDE.md` i `ACTIVE_WORK.md`, `backend/prisma/migrations/README.md`, te `mobile/AGENTS.md`, `mobile/CLAUDE.md`, `mobile/PREVIEW_SMOKE.md` i `mobile/PRODUCTION_SMOKE.md`.

## Katalog tehničkih dokumenata

- [Arhitektura](ARCHITECTURE.md) · [Backend](BACKEND.md) · [Frontend](FRONTEND.md) · [Mobile](MOBILE.md)
- [Infrastruktura](INFRASTRUCTURE.md) · [CI](CI.md) · [Konvencije](CONVENTIONS.md) · [Odluke](DECISIONS.md) · [Testiranje](TESTING.md)
