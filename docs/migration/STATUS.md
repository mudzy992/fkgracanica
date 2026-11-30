# Status migracije (Vite → Next.js)

- **Datum zadnjeg ažuriranja:** 2026-11-29
- **Grana:** `arena/f193063e-fkgracanica` (bazni commit `270cc8537ad3fa7dc696abdc7a352503797b134a` na `main`; bez push-a)
- **Trenutna faza:** `F4` — Refaktor svih 6 dashboarda po ulogama (`F4-0` završen, slijedi `F4-1`)
- **Zadnji završeni zadatak:** `F4-0` — Fail-closed RBAC shell, dvoslojna verifikacija (`ADR-07`), mid-session/logout/expiry sync (`ADR-08`), `NotificationBell` (30s BFF polling, `Q3`), `⌘K` `AdminCommandPalette`, i dokaz 6 uloga × 41 backend dozvola
- **Sljedeći zadatak:** `F4-1` — Segment 1: Dashboard za `Administrator` (Command Center + grupisana RBAC matrica 41 dozvole + `/admin/postavke`)

## Metrike dovršenosti (formula: `03-ROUTE-PARITY-MATRIX.md`, `ADR-07`)

- **Strogi procenat dovršenosti (`VERIFIKOVANO (staging/E2E) / 70`):** **`0,0%`** (`0 / 70`) — retroaktivno i unaprijed usklađeno sa `ADR-07`; prelazi u `>0%` tek nakon stvarne staging/browser E2E potvrde u `F5`.
- **Mock-verifikovano (`VERIFIKOVANO (mock) / 70`):** **`15,7%`** (`11 / 70` ukupno; `11 / 27 = 40,7%` javnih ruta)
- **Ponderisani napredak koda:** **`68,9%`** (`48,20 / 70` — 0 `VERIFIKOVANO (staging/E2E)`, 11 `VERIFIKOVANO (mock)`, 42 `IMPLEMENTIRANO (neverifikovano)`, 17 `U TOKU`, 0 `NIJE POČETO`)
- **Mobile & backend safety:** `git diff --stat 270cc85..HEAD -- backend/ mobile/ frontend/` = **0 izmijenjenih fajlova**.

## Evidencija commit-ova i eksporta na grani `arena/f193063e-fkgracanica`

*(Napomena o okruženju: `/mnt/user-data/outputs/` ne postoji u ovom sandboxu i `/mnt` je `drwxr-xr-x root:root` → `Permission denied`. Svi git bundle-ovi i patch-evi po zadatku se zato eksportuju u git-ignorisanu putanju `migration-exports/` unutar repozitorija.)*

| Zadatak | Commit | Eksport (`migration-exports/`) | Status |
|---|---|---|---|
| `F0`–`F3` (restaurirani snapshot) | `f1a9f3a` | — | `VERIFIKOVANO (mock)` |
| `F4-0` | *(slijedi neposredno nakon ažuriranja ovog fajla)* | `f4-0-rbac-shell.{bundle,patch}` | `VERIFIKOVANO (mock)` |

## Blokeri i napomene

- **Nema otvorenih blokera** za `F4-1`–`F4-6`.
- `/mnt/user-data/outputs/` nije writable u ovom sandboxu (`Permission denied`); zamjenski eksportni direktorij je `migration-exports/`.
- Headless Chromium nije instaliran u sandboxu → vizualna provjera, kamera i stvarni Monri/WS/CSP ostaju konsolidovani u `docs/migration/STAGING-CHECKLIST.md` prije `F5`.
