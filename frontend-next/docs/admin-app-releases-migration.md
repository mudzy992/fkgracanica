# Migracija Android izdanja admina

Migrirana je ruta `/admin/app-releases`, zaštićena `app-releases.manage` dozvolom. Admin prikazuje historiju Android izdanja i podržava APK upload, izradu nacrta i objavu. Upload šalje `FormData` s browser-generisanim multipart boundaryjem na postojeći backend endpoint; backend ostaje odgovoran za validaciju tipa/veličine, checksum i sigurno čuvanje. UI odbija datoteke koje nisu `.apk` ili prelaze backend limit od 200 MB.

Sačuvani su API endpointi `GET/POST /app-releases`, `POST /app-releases/upload` i `PATCH /app-releases/:id`. Objavljivanje koristi postojeće backend ponašanje koje prethodnu objavljenu verziju povlači.

Provjere uključuju app-release model testove i auth-proxy integraciju za listu, multipart upload, kreiranje i objavu.
