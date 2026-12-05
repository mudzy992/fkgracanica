# 09 — Indeks istorijske dokumentacije, starih planova i audita

**Datum:** 2026-11-29  
**Status:** `VERIFIKOVANO (dokaz: pregled docs/, AUDIT/, frontend-next/docs/, .cursor/)`  
**Sažetak:** Katalog svih starih planova, audita i dokumentacije u repozitoriju (§2.3). Svi fajlovi navedeni ispod označeni su kao **`ISTORIJSKI — nije aktivan izvor istine`** za statuse migracije kako ne bi vukli posao ili uvodili proturječne tvrdnje. Jedini aktivni izvori istine su [`AGENT.md`](../../AGENT.md) i [`docs/migration/*`](./STATUS.md).

---

## 1. Aktivni i zamijenjeni korijenski dokumenti

| Putanja | Status | Napomena |
|---|---|---|
| [`AGENT.md`](../../AGENT.md), [`AGENTS.md`](../../AGENTS.md), [`CLAUDE.md`](../../CLAUDE.md) | **AKTIVNO (Izvor istine)** | Kreirano 2026-11-29 u Fazi 2. Jedina važeća pravila za AI agente. |
| [`ACTIVE_WORK.md`](../../ACTIVE_WORK.md) | **AKTIVNO (Ažurirano)** | Pokazivač na `AGENT.md` i `docs/migration/*`. |
| [`docs/archive/ACTIVE_WORK-2026-11-27-legacy.md`](../archive/ACTIVE_WORK-2026-11-27-legacy.md) | **ISTORIJSKI — nije aktivan izvor istine** | Stari `ACTIVE_WORK.md`; preoptimistične tvrdnje bez P0 BFF nalaza. |
| [`docs/archive/agent-rules/`](../archive/agent-rules/README.md) | **ARHIVIRANO / KONFLIKTNO** | `.cursorrules`, `STRICT-ARCHITECTURE-CONTEXT-BUDGET-RULES.mdc`, `responsive-public-web.mdc` (korisna responsive pravila prenesena u `AGENT.md`). |
| [`PROMPT_nextjs_migracija.md`](../../PROMPT_nextjs_migracija.md) | **REFERENTNI NALOG** | Master prompt vlasnika za Faze 1–4 i protokol rada. |

---

## 2. Referentna tehnička dokumentacija (`docs/`)

| Dokument | Klasifikacija | Napomena (provjereno 2026-11-29) |
|---|---|---|
| [`docs/README.md`](../README.md) | **Ažurirano** | Centralni indeks; pokazuje na `docs/migration/` kao izvor istine. |
| [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md) | Referenca (Vite+Nest+Expo) | Ažurirati na Next.js nakon faze `F8`. |
| [`docs/BACKEND.md`](../BACKEND.md) | Referenca (Tačno u osnovi) | NestJS 11 + Prisma 7 + BullMQ/Redis pregled; za tačne ugovore vidi [`05-API-CONTRACT-INVENTORY.md`](./05-API-CONTRACT-INVENTORY.md). |
| [`docs/MOBILE.md`](../MOBILE.md) | Referenca (READ-ONLY) | Kontekst Expo 57 aplikacije; za zamrznute ugovore vidi [`06-MOBILE-IMPACT-AND-FOLLOWUP.md`](./06-MOBILE-IMPACT-AND-FOLLOWUP.md). |
| [`docs/FRONTEND.md`](../FRONTEND.md) | Referenca (Vite SPA) | Korisno za Vite paritet do uklanjanja u `F9`. |
| [`docs/INFRASTRUCTURE.md`](../INFRASTRUCTURE.md) | Djelimično zastarjelo (Vite compose) | Operativni plan prelaska je u [`07-CUTOVER-AND-ROLLBACK.md`](./07-CUTOVER-AND-ROLLBACK.md). |
| [`docs/CI.md`](../CI.md) | Zastarjelo | Referiše staru granu `arena/3eb0256c-fkgracanica`; ažurira se u `F7-2`. |
| [`docs/CONVENTIONS.md`](../CONVENTIONS.md) | Djelimično zastarjelo | Za migraciju važe pravila iz [`AGENT.md`](../../AGENT.md) (200L kao smjernica, bez code-golfinga). |
| [`docs/DECISIONS.md`](../DECISIONS.md) | Istorijski kontekst | Ranije BE/FE odluke (`D-001`–`D-007`); nove odluke u [`08-DECISIONS-AND-OPEN-QUESTIONS.md`](./08-DECISIONS-AND-OPEN-QUESTIONS.md). |
| [`docs/TESTING.md`](../TESTING.md) | Djelimično zastarjelo | Pokriva Vite i backend; Next E2E strategija je u `02-IMPLEMENTATION-PLAN.md` (`F5`). |

---

## 3. Stari nacrti i `frontend-next/docs/` (`ISTORIJSKI — nije aktivan izvor istine`)

| Lokacija / Fajl | Klasifikacija | Zašto nije izvor istine |
|---|---|---|
| `docs/active/2026-11-27-nextjs-dashboard.md` | **ISTORIJSKI** | Ne bilježi fail-open `AdminLayout`, 403 za Moderatora na newsletteru ni nedostatak 4 role dashboarda. |
| `docs/active/2026-11-27-route-parity.md` | **ISTORIJSKI** | Mjeri samo prisustvo fajlova (`70/70`), a ne funkcionalni paritet (`0/70 VERIFIKOVANO`, 3 prazne ljuske). Zamijenjeno sa [`03-ROUTE-PARITY-MATRIX.md`](./03-ROUTE-PARITY-MATRIX.md). |
| `frontend-next/docs/vite-to-next-cutover.md` | **ISTORIJSKI (korisne bilješke)** | Dopunjeno potpunim planom u [`07-CUTOVER-AND-ROLLBACK.md`](./07-CUTOVER-AND-ROLLBACK.md). |
| `frontend-next/docs/admin-*-migration.md` (8 fajlova), `cms-bilingual-content.md`, `public-cms-renderer-migration.md`, `pwa-parity.md` | **ISTORIJSKI** | Ranije bilješke migracije; ne odražavaju P0 nalaze iz [`01-FINDINGS.md`](./01-FINDINGS.md). |

---

## 4. Stari auditi (`AUDIT/` → `docs/audits/`) i arhive (`ISTORIJSKI — nije aktivan izvor istine`)

| Grupa | Broj fajlova | Napomena |
|---|---:|---|
| `docs/audits/STATE.md`, `README.md`, `FINAL_AUDIT_2026-11-26.md`, `00_PROJECT_UNDERSTANDING.md`, `01_DOCS_VS_REALITY.md`, `02_MASTER_AUDIT_PLAN.md`, `TRANSITION_PLAN.md`, `IMPLEMENTATION_GUIDE.md` | 11 | Ranije iteracije prije revizije 2026-11-29; zastarjeli statusi i procenti. |
| `docs/audits/COVERAGE_MATRIX.csv` | 1 | Zastarjelo — nedostaje 123 Next fajla (ruši `scripts/audit/check-coverage.mjs`; ažurira se u `F7-2`). |
| `docs/audits/segments/*.md` | 49 | Istorijski segmenti (`BE-*`, `FE-*`, `DASH-*`, `NEXT-*`, `PREMIUM-*`, `SEC-*`). |
| `docs/audits/admin/*.md`, `docs/audits/dashboard/DASHBOARD_PLAN_2026-11-17.md` | 21 | Istorijski planovi starog Vite admina. |
| `docs/archive/plans/*.plan.md` | 21 | Penzionisani Cursor planovi (uzrok 398 polomljenih relativnih linkova u `docs-links.mjs`). |
| `docs/archive/legacy/*` | 4 | Rana dokumentacija i stari compose fajl — nikad ne koristiti. |
| `docs/matrices/README.md` | 1 | Zamijenjeno matricama `03`, `04` i `05` u `docs/migration/`. |

## Nadgrobni workspace (ova grana)

Vite aplikacijski kod je uklonjen; `frontend/package.json` ostaje radi root lockfilea (MOB-09). Dokumenti `docs/archive/`, `docs/audits/`, `AUDIT/`, `docs/active/` i raniji migracijski planovi/snimci opisuju istorijsko stanje i ne predstavljaju upute za aktivni build.
