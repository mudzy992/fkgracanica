# Arhiva starih agent pravila

**Datum arhiviranja:** 2026-11-29  
**Razlog:** Neutralizacija konfliktnih i zastarjelih AI instrukcija prije pokretanja nove faze Vite → Next.js migracije (Faza 1 iz `PROMPT_nextjs_migracija.md`). Aktivni izvor istine za sve AI agente je root [`AGENT.md`](../../../AGENT.md).

## Arhivirani fajlovi

| Fajl | Originalna putanja | Odluka | Razlog arhiviranja |
|---|---|---|---|
| `.cursorrules` | `.cursorrules` | `KONFLIKT` → `ARHIVIRAJ` | Sadržavalo je dvofazno traženje potvrde za svaki korak, zabranu čitanja cijelih fajlova, chat handoff trigger i tvrdi limit od 200 linija koji je direktno podstakao code-golfing u `frontend-next/` (23 fajla sa linijama do 8.697 znakova). |
| `STRICT-ARCHITECTURE-CONTEXT-BUDGET-RULES.mdc` | `.cursor/rules/STRICT-ARCHITECTURE-CONTEXT-BUDGET-RULES.mdc` | `KONFLIKT` → `ARHIVIRAJ` | Duplikat `.cursorrules` sa `alwaysApply: true`. |
| `responsive-public-web.mdc` | `.cursor/rules/responsive-public-web.mdc` | `PRILAGODI` → `ARHIVIRAJ` | `globs` gađao stari Vite (`frontend/src/**`) uz `alwaysApply: true`. Korisna responsive pravila (375/768/1280px bez overflowa, formacija, grbovi, touch targeti) prenesena su u [`AGENT.md`](../../../AGENT.md) (§11) i [`docs/migration/02-IMPLEMENTATION-PLAN.md`](../../migration/02-IMPLEMENTATION-PLAN.md). |

## Šta NIJE dirano

- `mobile/AGENTS.md`, `mobile/CLAUDE.md`, `mobile/.claude/settings.json` — dio produkcijskog `mobile/` (strogo READ-ONLY).
- `.githooks/pre-commit`, `.githooks/pre-push` — neaktivni (`core.hooksPath` nije postavljen) i ne blokiraju rad.

## Kako vratiti fajlove (rollback)

```bash
git mv docs/archive/agent-rules/.cursorrules .cursorrules
git mv docs/archive/agent-rules/STRICT-ARCHITECTURE-CONTEXT-BUDGET-RULES.mdc .cursor/rules/STRICT-ARCHITECTURE-CONTEXT-BUDGET-RULES.mdc
git mv docs/archive/agent-rules/responsive-public-web.mdc .cursor/rules/responsive-public-web.mdc
```
