# Infrastruktura

Konfiguracija na ovoj grani priprema Next-only cutover; staging i produkcijski runtime nisu ovim potvrđeni. Coolify upravlja dvjema domenama: `https://fkgracanica.ba101.top` → frontend i `https://api.fkgracanica.ba101.top` → backend (oba interni port 3000); produkcijski `/backend` ingress ne postoji; konkretna imena proxy mreža, entrypointa i cert resolvera se ne pretpostavljaju. Vidi [staging checklistu](migration/STAGING-CHECKLIST.md).

## Build i servisi

`docker-compose.yml` gradi iz root konteksta: `backend/Dockerfile` za backend, migrator i worker, te `frontend-next/Dockerfile` za frontend. Oba koriste root `package-lock.json` i workspace manifeste, uključujući privremeni `frontend/package.json`; Vite aplikacijski kod i `frontend/Dockerfile` ne postoje na ovoj grani. `scripts/sync-docker-locks.sh` je zadržani no-op, ne regeneriše lockfile.

Backend slika instalira zavisnosti putem `npx --yes npm@11 ci --legacy-peer-deps --no-audit --no-fund`, a u runner fazi radi `npm prune --omit=dev`. Next javne varijable `NEXT_PUBLIC_*` ugrađuju se pri buildu; `INTERNAL_API_URL` je interni server-side backend URL. Produkcijski build: `NEXT_PUBLIC_SITE_URL=https://fkgracanica.ba101.top`, `NEXT_PUBLIC_REALTIME_URL=https://api.fkgracanica.ba101.top/realtime`, `NEXT_PUBLIC_SOCKET_IO_PATH=/socket.io`. Server koristi `INTERNAL_API_URL=http://backend:3000/api/v1`. Backend `CORS_ORIGINS` mora sadržavati `https://fkgracanica.ba101.top`. Mobilni API je `https://api.fkgracanica.ba101.top/api/v1`, realtime `https://api.fkgracanica.ba101.top/realtime`, transport `/socket.io`. Mapiranje starih varijabli je u [ENV-MAPPING](migration/ENV-MAPPING.md). Tajne se ne stavljaju u build args.

Compose eksplicitno prosljeđuje runtime varijable; vrijednosti iz Coolifyja trebaju biti povezane s odgovarajućim Compose poljima. `localhost` u kontejneru označava taj kontejner. Provjeriti stvarne DB/Redis adrese, certifikate i dostupnost prije deploya, bez ispisa tajni. Konfiguracija mreže, TLS-a i ruta na Coolifyju zahtijeva zasebnu provjeru.

## Lokalni rad i dijagnostika

- `npm run dev:frontend`, `npm run dev:backend`, `npm run dev:mobile` pokreću pojedinačne workspace aplikacije; frontend i backend mogu zahtijevati različite portove.
- `./scripts/docker-prod-build.sh` gradi slike, ne potvrđuje deploy.
- `./scripts/diag-deploy.sh` pomaže pri dijagnostici backend kontejnera; ne objavljivati tajne.
- `./scripts/setup-upload-dir.sh` priprema host direktorij za uploade.

Historijski Vite React dedupe guard nije Next CI garancija. Zamjena legacy provjera, staging test, monitoring i provjera rollbacka ostaju otvoreni poslovi.
