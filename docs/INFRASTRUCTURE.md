# Infrastruktura

Konfiguracija na ovoj grani priprema Next-only cutover; staging i produkcijski runtime nisu ovim potvrđeni. Coolify upravlja javnim domenama i rutiranjem, uključujući `/backend` strip-prefix; konkretna imena proxy mreža, entrypointa i cert resolvera se ne pretpostavljaju. Vidi [staging checklistu](migration/STAGING-CHECKLIST.md).

## Build i servisi

`docker-compose.yml` gradi iz root konteksta: `backend/Dockerfile` za backend, migrator i worker, te `frontend-next/Dockerfile` za frontend. Oba koriste root `package-lock.json` i workspace manifeste, uključujući privremeni `frontend/package.json`; Vite aplikacijski kod i `frontend/Dockerfile` ne postoje na ovoj grani. `scripts/sync-docker-locks.sh` je zadržani no-op, ne regeneriše lockfile.

Backend slika instalira zavisnosti putem `npx --yes npm@11 ci --legacy-peer-deps --no-audit --no-fund`, a u runner fazi radi `npm prune --omit=dev`. Next javne varijable `NEXT_PUBLIC_*` ugrađuju se pri buildu; `INTERNAL_API_URL` je interni server-side backend URL. Mapiranje starih varijabli je u [ENV-MAPPING](migration/ENV-MAPPING.md). Tajne se ne stavljaju u build args.

Compose eksplicitno prosljeđuje runtime varijable; vrijednosti iz Coolifyja trebaju biti povezane s odgovarajućim Compose poljima. `localhost` u kontejneru označava taj kontejner. Provjeriti stvarne DB/Redis adrese, certifikate i dostupnost prije deploya, bez ispisa tajni. Konfiguracija mreže, TLS-a i ruta na Coolifyju zahtijeva zasebnu provjeru.

## Lokalni rad i dijagnostika

- `npm run dev:frontend`, `npm run dev:backend`, `npm run dev:mobile` pokreću pojedinačne workspace aplikacije; frontend i backend mogu zahtijevati različite portove.
- `./scripts/docker-prod-build.sh` gradi slike, ne potvrđuje deploy.
- `./scripts/diag-deploy.sh` pomaže pri dijagnostici backend kontejnera; ne objavljivati tajne.
- `./scripts/setup-upload-dir.sh` priprema host direktorij za uploade.

Historijski Vite React dedupe guard nije Next CI garancija. Zamjena legacy provjera, staging test, monitoring i provjera rollbacka ostaju otvoreni poslovi.
