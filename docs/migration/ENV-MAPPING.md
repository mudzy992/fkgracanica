# Vite → Next env mapping

| Vite build varijabla | Next ekvivalent | Napomena |
|---|---|---|
| `VITE_API_URL` | `INTERNAL_API_URL` (server) | BFF koristi backend `/api/v1`; browser koristi relativne `/api/auth` i `/api/backend` rute. Nije javna varijabla. |
| `VITE_REALTIME_URL` | `NEXT_PUBLIC_REALTIME_URL` | Javni same-origin URL s namespaceom `/realtime`, ugrađuje se pri buildu. |
| `VITE_SOCKET_IO_PATH` | `NEXT_PUBLIC_SOCKET_IO_PATH` | Socket.IO transport path; Compose BUILD default `/backend/socket.io`; Coolify uklanja `/backend`, backend koristi `/socket.io`. |

`NEXT_PUBLIC_SITE_URL` je dodatna kanonska javna URL vrijednost za Next; ne postoji direktna stara Vite varijabla. `EXPO_PUBLIC_*` pripadaju mobilnoj aplikaciji i ne preimenuju se. Ne stavljati tajne u `NEXT_PUBLIC_*`.

Ove tri `VITE_*` varijable uklonjene su iz `.env.example`: aktivni Next/backend/mobile kod ih ne čita. Preostale reference u neizmijenjenom `frontend/package.json` su legacy, a visual-parity workflow eksplicitno postavlja `VITE_API_URL` za historijski checkout; to ne predstavlja aktivnu Vite aplikaciju na ovoj grani. `VITE_BACKEND_PROXY_PORT` koristi samo sačuvani visual-parity alat kao lokalni testni override, nije aplikacijska env varijabla.
