# 00 — Postavka radnog prostora i klasifikacija pravila

**Datum:** 2026-11-29  
**Status:** `VERIFIKOVANO (dokaz: git status, wc -l AGENT.md, npm run check:all)`  
**Sažetak:** Bilježi izvršenje Faza 1 i 2 iz `PROMPT_nextjs_migracija.md`. Sva zatečena pravila i referentni dokumenti iz §2.1 su klasifikovani oznakama `ZADRŽI` / `PRILAGODI` / `ARHIVIRAJ` / `KONFLIKT`. Konfliktna pravila (`.cursorrules`, `.cursor/rules/*`) su arhivirana putem `git mv` u `docs/archive/agent-rules/`, stari `ACTIVE_WORK.md` je sačuvan u arhivi, a novi root `AGENT.md` (≤ 250 linija) sa `AGENTS.md` i `CLAUDE.md` pokazivačima je izvor istine. Zabilježen je i tehnički baseline radnog okruženja.

---

## 1. Grana i radno okruženje

- **Aktivna grana:** `arena/f193063e-fkgracanica` (odvojena od `main` commita `270cc8537ad3fa7dc696abdc7a352503797b134a`).
- **Odstupanje od §2 (`migration/nextjs`):** Arena platforma fiksira sesiju za `arena/f193063e-fkgracanica` i zabranjuje kreiranje ili prebacivanje na druge grane. Rad je urađen na aktivnoj grani bez push-a (`ADR-01` u [`08-DECISIONS-AND-OPEN-QUESTIONS.md`](./08-DECISIONS-AND-OPEN-QUESTIONS.md)).
- **Verifikovano okruženje:** Node `v22.22.3`, npm `10.9.8`; `npm ci --legacy-peer-deps --no-audit --no-fund` instalirao `1832` paketa bez greške (upozorenje `geoip-lite@2.0.3` traži Node `>=24`).

## 2. Klasifikacija postojećih pravila i dokumentacije (§2.1)

| Fajl / Lokacija | Odluka | Djelovanje u Fazi 1 | Razlog |
|---|---|---|---|
| `.cursorrules` | `KONFLIKT` → `ARHIVIRAJ` | `git mv` → `docs/archive/agent-rules/.cursorrules` | Dvofazno čekanje potvrde, zabrana čitanja cijelih fajlova, chat handoff trigger i tvrdi 200L limit uzrokovali lutanje i code-golfing (`frontend-next/` ima linije do 8.697 znakova). |
| `.cursor/rules/STRICT-ARCHITECTURE-CONTEXT-BUDGET-RULES.mdc` | `KONFLIKT` → `ARHIVIRAJ` | `git mv` → `docs/archive/agent-rules/STRICT-ARCHITECTURE-CONTEXT-BUDGET-RULES.mdc` | Duplikat `.cursorrules` sa `alwaysApply: true`. |
| `.cursor/rules/responsive-public-web.mdc` | `PRILAGODI` → `ARHIVIRAJ` | Korisna UX pravila prenesena u [`AGENT.md`](../../AGENT.md) (§11) i [`02-IMPLEMENTATION-PLAN.md`](./02-IMPLEMENTATION-PLAN.md); fajl `git mv` u `docs/archive/agent-rules/` | `globs` gađa stari Vite (`frontend/src/**`) uz `alwaysApply: true`. Pravila za breakpointe (375/768/1280), grb, formaciju i touch targete su sačuvana za Next. |
| `mobile/AGENTS.md`, `mobile/CLAUDE.md`, `mobile/.claude/settings.json` | `ZADRŽI` (van scopea) | Netaknuto | Važe isključivo za produkcijski `mobile/`; ne primjenjuju se na Next migraciju (§1.1, §2.2). |
| `ACTIVE_WORK.md` | `KONFLIKT` → `PRILAGODI` | Stari tekst sačuvan u `docs/archive/ACTIVE_WORK-2026-11-27-legacy.md`; root zamijenjen pokazivačem | Raniji sadržaj je bio netačan i upućivao na stare inicijative umjesto `docs/migration/`. |
| `docs/README.md` | `PRILAGODI` | Ažuriran da pokazuje na `docs/migration/` kao jedini aktivni izvor istine | Ranije upućivao na zastarjeli `docs/active/` bez brisanja istorije. |
| `docs/CONVENTIONS.md` | `PRILAGODI` | Netaknuto; primjenjiva pravila (200L kao smjernica, konvencije imenovanja, BFF) preuzeta u `AGENT.md` | Sadrži korisna opšta pravila, ali se 200L prag tretira kao smjernica (ne hard stop). |
| `docs/DECISIONS.md` | `ZADRŽI` (istorijski kontekst) | Netaknuto; nove odluke idu u `08-DECISIONS-AND-OPEN-QUESTIONS.md` | Dokumentuje ranije arhitekturne odluke repozitorija (Postgres, Redis, RBAC). |
| `docs/FRONTEND.md` | `PRILAGODI` | Netaknuto (Vite referenca); Next pravila su u `AGENT.md` i `docs/migration/` | Korisna referenca za Vite paritet (design sistem, tokeni, layout). |
| `docs/ARCHITECTURE.md` | `ZADRŽI` (referenca) | Netaknuto; dopunjeno u `05-API-CONTRACT-INVENTORY.md` | Opisuje NestJS + Prisma + Redis + Socket.IO + Mobile topologiju. |
| `docs/TESTING.md` | `PRILAGODI` | Netaknuto; Next strategija testova u `01-FINDINGS.md` i `02-IMPLEMENTATION-PLAN.md` | Pokriva Vite Vitest/Playwright i backend Jest; nedostaje Next BFF/E2E plan. |
| `docs/CI.md` | `PRILAGODI` | Netaknuto; CI migracija planirana u fazi `F7` (`02-IMPLEMENTATION-PLAN.md`) | Opisuje stari Vite CI tok i granu `arena/3eb0256c-fkgracanica`. |
| `.githooks/pre-commit`, `.githooks/pre-push` | `ZADRŽI` (neaktivni) | Netaknuto | `git config --list` pokazuje da `core.hooksPath` nije postavljen; ne blokiraju rad. |
| `AUDIT/README.md`, `AUDIT/STATE.md` (`AUDIT -> docs/audits`) | `ARHIVIRAJ` (označeno kao istorijsko) | Katalogizirano u [`09-LEGACY-DOCS-INDEX.md`](./09-LEGACY-DOCS-INDEX.md) | Zastarjeli statusi (npr. ne prate `frontend-next/` P0 nalaze); nisu izvor istine. |

## 3. Novi dokumenti radnog prostora (Faza 2)

- [`AGENT.md`](../../AGENT.md) — jedini aktivni radni ugovor (≤ 250 linija, svih 11 tačaka iz §3).
- [`AGENTS.md`](../../AGENTS.md) i [`CLAUDE.md`](../../CLAUDE.md) — jednolinijski pokazivači na `AGENT.md`.
- [`docs/migration/STATUS.md`](./STATUS.md) — jedna stranica aktivnog statusa (zamjena za handoff summary).
- [`docs/archive/agent-rules/README.md`](../archive/agent-rules/README.md) — razlog arhiviranja i komande za povrat.

## 4. Baseline `npm run check:all` (prije izmjena)

| Provjera | Status | Dokaz |
|---|---|---|
| `scripts/audit/check-coverage.mjs` | **FAIL** | 123 fajla u `frontend-next/` nedostaju u `AUDIT/COVERAGE_MATRIX.csv`. |
| `scripts/standards/file-size.mjs` | **FAIL** | 4 fajla > 200L (`app/admin/postavke/page.tsx` 202L, `CmsPageSections.tsx` 231L, `PublicShell.tsx` 225L, `test/auth-proxy.integration.mjs` 1172L). |
| `scripts/standards/secrets-ban.mjs` | **FAIL** | 9 zatečenih pogodaka izvan novih `docs/migration/` fajlova (0 pogodaka u novim dokumentima). |
| `scripts/standards/docs-links.mjs` | **FAIL** | 398 polomljenih relativnih linkova u starim fajlovima (`docs/archive/plans/*`); 0 u novim dokumentima. |
| Ostalih 6 skripti (`console-ban`, `layer-deps`, `component-check`, `token-check`, `bundle-budget`, `docker-context`) | **PASS** | Prošle bez greške. |

## 5. Potvrda netaknutosti koda

- `mobile/`, `backend/`, `frontend/`, `frontend-next/` aplikacijski kod: **0 izmjena** (`git diff --stat` verifikovano).
- Uklonjeni samo privremeni artefakti iz verifikacijskih pokretanja (`frontend-next/test-results/`, `frontend-next/tsconfig.tsbuildinfo`).
