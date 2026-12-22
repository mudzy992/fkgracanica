# CI

Aktivna grana: `arena/00df26dc-fkgracanica`. Workflowi u `.github/workflows/` koriste root lockfile i `npx npm@11 ci --legacy-peer-deps --no-audit --no-fund`.

`ci.yml` pokreće backend provjere i Next lint, typecheck, build, Node testove i API contract guard; odvojeni job gradi backend i Next Docker slike bez pusha. `next-e2e.yml` pokreće izolovani puni real-backend Playwright paket te objavljuje artefakte. Runtime i staging nisu automatski dokazani Docker buildom.

Vite build, Vite browser i coverage poslovi su uklonjeni jer njihov kod više ne postoji; ovo nije tvrdnja da Next ima istu coverage provjeru. Manifest `frontend/package.json` ostaje radi stabilnosti root lockfilea (MOB-09). Historijski auditi i stari planovi ostaju u arhivi.

Istorijski audit matrica i `check:all` nisu aktivni CI gate na ovoj grani; neke zadržane provjere odnose se na legacy izvore. Uklonjeni legacy token/component guardovi ne zamjenjuju se Next provjerama ovim cleanupom. Njihova zamjena za Next nije dokazana; pre-push izvodi Next lint, typecheck, unit i API contract guard.
