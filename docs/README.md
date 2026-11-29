# Dokumentacija projekta

Ovo je centralno mjesto za projektnu dokumentaciju. Koristi [ACTIVE_WORK.md](../ACTIVE_WORK.md) na korijenu repozitorija za jedinu aktivnu inicijativu.

## Organizacija

| Direktorij | Sadržaj | Status |
|---|---|---|
| [`active/`](active/) | Jedini aktivni plan: Next.js migracija i poliranje dashboarda | Aktivno |
| [`audits/`](audits/) | Audit protokoli, izvještaji i segmenti | Audit zapisi; status svakog segmenta je u samom dokumentu |
| [`matrices/`](matrices/README.md) | Feature/parity matrice i changelogovi | Referentni/živi artefakti |
| [`archive/plans/`](archive/plans/) | Raniji `.cursor/plans` dokumenti | Penzionisani; nisu aktivni |
| [`archive/legacy/`](archive/legacy/) | Ranija dokumentacija iz `docs/_retired` | Penzionisana |
| `./` | Arhitektura, backend, frontend, mobilna aplikacija, CI, konvencije, odluke, infrastruktura, testiranje | Važeća tehnička dokumentacija |

## Brzi ulazi

- [Aktivni poslovi](../ACTIVE_WORK.md)
- [Aktivni plan](active/2026-11-27-nextjs-dashboard.md)
- [Auditi](audits/README.md)
- [Arhiva i penzionisani planovi](archive/README.md)
- [README repozitorija](../README.md)

## Kompatibilnost i izuzeci

Dokumenti su sada centralizovani pod `docs/` po kategorijama. Zbog postojećih editor-integracija i starih relativnih linkova, ranije putanje `AUDIT/`, `.cursor/plans/`, `.cursor/docs/matrices/` i `docs/_retired/` ostavljene su kao symlinkovi na nove lokacije. Ne kreirati nove dokumente kroz stare putanje.

Nekoliko Markdown fajlova ostaje pored pripadajućih alata/koda jer su konvencionalni ulazi ili lokalna uputstva: korijenski `README.md` i `ACTIVE_WORK.md`, `backend/prisma/migrations/README.md`, `frontend/e2e/README.md`, te `mobile/AGENTS.md`, `mobile/CLAUDE.md`, `mobile/PREVIEW_SMOKE.md` i `mobile/PRODUCTION_SMOKE.md`. Njihov sadržaj je evidentiran ovdje radi potpunog kataloga, a fajlovi ostaju na mjestu da ne bi pokvarili uputstva ili operativni kontekst.

## Katalog tehničkih dokumenata

- [Arhitektura](ARCHITECTURE.md) · [Backend](BACKEND.md) · [Frontend](FRONTEND.md) · [Mobile](MOBILE.md)
- [Infrastruktura](INFRASTRUCTURE.md) · [CI](CI.md) · [Konvencije](CONVENTIONS.md) · [Odluke](DECISIONS.md) · [Testiranje](TESTING.md)
