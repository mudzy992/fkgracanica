# FK Gračanica

Digitalna platforma za FK Gračanica — javni portal, admin CMS, live centar, članstvo i ulaznice.

## Struktura

```
backend/   NestJS + Prisma 7 + PostgreSQL + Socket.IO
frontend-next/  Next.js + React + Tailwind
frontend/       privremeni workspace manifest (bez Vite aplikacijskog koda)
mobile/    Expo (React Native)
```

## Preduvjeti

- Node.js 24 i npm 11 (kao CI)
- PostgreSQL (dev/prod: `sql.ba101.top`, baza `fkgracanica`)
- Redis (opciono, `docker compose up -d`)

> Projekat je migriran sa MySQL na PostgreSQL. MySQL konfiguracija je
> sačuvana kao backup u `backend/prisma-mysql-backup/` (nije aktivna).
> Detalji: [`docs/archive/legacy/docs/mysql-to-postgres-migration.md`](docs/archive/legacy/docs/mysql-to-postgres-migration.md)
> (penzionisano — historijski zapis migracije).

## Setup

```bash
cp .env.example .env
# Uredi DATABASE_URL i admin kredencijale u .env

cd backend && npm run prisma:migrate && npm run prisma:seed
```

## Docker (konfiguracija za Coolify)

Konfiguracija na ovoj grani priprema Next cutover; staging i produkcijski deployment nisu potvrđeni. Coolify upravlja domenama i `/backend` strip-prefix rutama.

### Komande

```bash
./scripts/setup-upload-dir.sh   # jednom na hostu (sudo ako treba)
./scripts/docker-prod-build.sh
docker compose up -d
```

- Javni sajt: https://fkgracanica.ba101.top
- API: https://fkgracanica.ba101.top/backend/api/v1
- Swagger: https://fkgracanica.ba101.top/backend/api/docs
- Health: https://fkgracanica.ba101.top/backend/api/v1/health
- Uploadi na hostu: `/mnt/shared-app-files/fkgracanica` → `/app/uploads` u backend kontejneru

## Pokretanje (lokalni dev)

```bash
npm run dev:backend   # http://localhost:3000
npm run dev:frontend  # Next.js, http://localhost:3000 (ili drugi slobodni port)
npm run dev:mobile    # Expo
```

- Swagger: http://localhost:3000/api/docs
- Admin login: vrijednosti iz `ADMIN_EMAIL` / `ADMIN_PASSWORD` u `.env`

## Dokumentacija

Centralni katalog dokumentacije nalazi se u [`docs/README.md`](docs/README.md). Jedini aktivni posao je naveden u [`ACTIVE_WORK.md`](ACTIVE_WORK.md); auditi i planovi su razvrstani u `docs/` po direktorijima.

- [Aktivni poslovi](ACTIVE_WORK.md) · [Aktivni plan](docs/migration/02-IMPLEMENTATION-PLAN.md)
- [Auditi](docs/audits/README.md) · [Penzionisani planovi i arhiva](docs/archive/README.md)
- [Arhitektura](docs/ARCHITECTURE.md) · [Infrastruktura](docs/INFRASTRUCTURE.md)
- [Backend](docs/BACKEND.md) / [Frontend](docs/FRONTEND.md) / [Mobile](docs/MOBILE.md)
- [Testiranje](docs/TESTING.md) · [CI](docs/CI.md) · [Konvencije](docs/CONVENTIONS.md) · [Odluke](docs/DECISIONS.md)
