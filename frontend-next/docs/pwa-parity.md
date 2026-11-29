# Next.js PWA paritet — stanje i otvorene stavke

**Status: djelimično migrirano; nije gate za uklanjanje Vitea.** Izmjene u ovom koraku prenose install manifest i statičke assete u Next te dodaju servisni worker koji ne čuva HTML/personalizovane odgovore.

## Preneseno u Next

- `app/manifest.ts` služi Next manifest na `/manifest.webmanifest` sa postojećim nazivom, start/scope, bojama i icon/maskable metapodacima.
- `app/icon.svg`, `app/apple-icon.png` i `public/favicon.svg` prenose favicon/touch icon; originalne tri PNG instalacijske ikone i offline strana su u `public/`.
- `instrumentation-client.ts` registruje `/sw.js` na root scope nakon load-a; greška registracije ne blokira web aplikaciju.
- `public/sw.js` služi offline HTML samo kao odgovor na neuspjelu navigaciju; navigacije/HTML ostaju network-only. API pozivi se preskaču. Jedini runtime cache dozvoljen je za Nextove `/_next/static/` immutable javne assete, bez `Set-Cookie` odgovora. Uploadi, slike korisnika, auth/admin/payment HTML i API odgovori se ne keširaju.
- `PwaInstallBanner` je montiran samo u javnom shellu. Zadržan je legacy `fk_pwa_install_dismissed`, događaj `beforeinstallprompt`, izbor „Ne sada“ i spremanje prihvaćene instalacije; bez podrške browsera banner se ne prikazuje.
- CI pokreće statičke PWA/cache-safety provjere i standalone HTTP smoke test za manifest, service worker, offline HTML i ikone. Smoke test kopira `public/` i `.next/static/` u standalone runtime staging, jer Next standalone output ih namjerno ne uključuje sam.

## Još nije preneseno / dokazano

- Nije provedena browser Playwright provjera `beforeinstallprompt`, instalacije, update/SW activation i stvarnog offline režima na desktopu/mobilnom uređaju.
- Nije finalizirano produkcijsko Dockerfile/Compose staging za public assete; standalone image mora kopirati `frontend-next/public` i `frontend-next/.next/static` pored standalone servera. Novi HTTP test potvrđuje taj runtime raspored, ali stvarni Compose cutover ostaje zaseban deployment gate.
- Theme color/share metadata/localized manifest ponašanje i iOS/Android instalacijska provjera su još dio SEO/PWA cutover gatea.

## Cache sigurnosno pravilo

Ne dodavati API, HTML navigaciju, sesijske podatke, membership/ticket/payment, admin ili upload sadržaje u cache bez zasebne threat-model provjere. Brisanje starog cache prostora `fk-gracanica-*` dešava se tek pri aktivaciji novog `fk-gracanica-next-v1` worker-a na istom originu.
