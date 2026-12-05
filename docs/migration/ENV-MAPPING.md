# Vite → Next env mapping

| Vite build varijabla | Next ekvivalent | Napomena |
|---|---|---|
| `VITE_API_URL` | `INTERNAL_API_URL` (server) | BFF koristi backend `/api/v1`; browser koristi relativne `/api/auth` i `/api/backend` rute. Nije javna varijabla. |
| `VITE_REALTIME_URL` | `NEXT_PUBLIC_REALTIME_URL` | Javni same-origin URL s namespaceom `/realtime`, ugrađuje se pri buildu. |
| `VITE_SOCKET_IO_PATH` | `NEXT_PUBLIC_SOCKET_IO_PATH` | Socket.IO transport path; Compose BUILD default `/backend/socket.io`; Coolify uklanja `/backend`, backend koristi `/socket.io`. |

`NEXT_PUBLIC_SITE_URL` je dodatna kanonska javna URL vrijednost za Next; ne postoji direktna stara Vite varijabla. `EXPO_PUBLIC_*` pripadaju mobilnoj aplikaciji i ne preimenuju se. Ne stavljati tajne u `NEXT_PUBLIC_*`.
