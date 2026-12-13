# Aplikacija — ugovor

- `/aplikacija`, javni GET `/public/app-releases/android/latest`, 404 znači nema objavljenog izdanja; ostale greške nisu prazno stanje. Vite `AppDownloadPage` → `PageHeroHeader`, `PremiumCard` s verzijom, MB, opisom, APK linkom i QR-om; `InstallGuide` sa šest koraka, ilustracijama i napomenama. Skeleton pri učitavanju, neutralno prazno stanje; SEO naslov/opis.
- Link i QR moraju koristiti relativni `/api/backend/public/app-releases/android/latest/download` odnosno isti javni origin u QR-u, ne interni URL. QR je javni APK, ne osjetljivi ticket QR. Testovi `fe06-app-download-page` i dijelovi vodiča: prazno, veličina, opis, siguran link, QR i koraci.
- Hero/release portirani; vodič slijedi. Browser/QR skeniranje, axe i vizual nisu provjereni.
