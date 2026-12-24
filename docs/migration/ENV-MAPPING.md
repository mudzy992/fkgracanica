# Vite → Next env mapping

| Vite build varijabla | Next ekvivalent | Napomena |
|---|---|---|
| `VITE_API_URL` | `INTERNAL_API_URL` (server) | BFF koristi backend `/api/v1`; browser koristi relativne `/api/auth` i `/api/backend` rute. Nije javna varijabla. |
| `VITE_REALTIME_URL` | `NEXT_PUBLIC_REALTIME_URL` | BUILD: `https://api.fkgracanica.ba101.top/realtime`; namespace `/realtime` na zasebnoj backend domeni. E2E može koristiti relativni `/realtime`. |
| `VITE_SOCKET_IO_PATH` | `NEXT_PUBLIC_SOCKET_IO_PATH` | BUILD: `/socket.io` direktno na backend domeni; izolovani E2E proxy koristi `/backend/socket.io`. |

`NEXT_PUBLIC_SITE_URL` je dodatna kanonska javna URL vrijednost za Next; ne postoji direktna stara Vite varijabla. `EXPO_PUBLIC_*` pripadaju mobilnoj aplikaciji i ne preimenuju se. Ne stavljati tajne u `NEXT_PUBLIC_*`.

Ove tri `VITE_*` varijable uklonjene su iz `.env.example`: aktivni Next/backend/mobile kod ih ne čita. Preostale reference u neizmijenjenom `frontend/package.json` su legacy, a visual-parity workflow eksplicitno postavlja `VITE_API_URL` za historijski checkout; to ne predstavlja aktivnu Vite aplikaciju na ovoj grani. `VITE_BACKEND_PROXY_PORT` koristi samo sačuvani visual-parity alat kao lokalni testni override, nije aplikacijska env varijabla.

Produkcijski `NEXT_PUBLIC_SITE_URL=https://fkgracanica.ba101.top`, `INTERNAL_API_URL=http://backend:3000/api/v1` (server-only), backend `CORS_ORIGINS` mora sadržavati `https://fkgracanica.ba101.top`. Mobile koristi `https://api.fkgracanica.ba101.top/api/v1`, `https://api.fkgracanica.ba101.top/realtime` i `/socket.io`. Produkcijska `/backend` ingress ruta ne postoji; Next BFF `/api/backend/*` ostaje druga, interna web ruta.
