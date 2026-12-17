# Dijagnostika stranica — izolovani Chromium, 8f6c2be

Svaka stranica i širina poseban proces/browser na izolovanom E2E backendu. Mjeri se samo Next, od about:blank do networkidle + screenshot; ovo **ne dokazuje** gdje je raniji Vite/Next comparator zapeo niti da se kvar nikad ne desi. Listeneri bilježe `crash`, `pageerror`, console error i `requestfailed`. DOM je prije → poslije. `performance.memory` je Chromiumov zaokruženi podatak, ne precizna mjera niti dokaz o curenju. 20.000 px cap; `--disable-dev-shm-usage --disable-gpu`. Club 500 čeka korisnički serverski log, ne nagađati.

| Stranica | Viewport | crash | pageerror | DOM prije → poslije | heap used prije → poslije MB | zadnji zahtjev | HTTP |
|---|---:|---|---|---:|---:|---|---:|
| layout | 375 | NE | — | 3 → 1111 | 10.0 → 10.0 | `/_next/static/chunks/0-73_711wa_l5.js` | 200 |
| layout | 768 | NE | — | 3 → 1111 | 10.0 → 10.0 | `/_next/static/chunks/0-73_711wa_l5.js` | 200 |
| layout | 1280 | NE | — | 3 → 1114 | 10.0 → 10.0 | `/prijava` | 200 |
| home | 375 | NE | — | 3 → 1111 | 10.0 → 10.0 | `/_next/static/chunks/0-73_711wa_l5.js` | 200 |
| home | 768 | NE | — | 3 → 1111 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| home | 1280 | NE | — | 3 → 1114 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| league | 375 | NE | — | 3 → 934 | 10.0 → 10.0 | `/utakmice/cmxrw9wln004r5g3qreyrnx7x` | 200 |
| league | 768 | NE | — | 3 → 934 | 10.0 → 10.0 | `/fonts/vite-parity/inter-latin-ext-700-normal.woff2` | 200 |
| league | 1280 | NE | — | 3 → 937 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| team | 375 | NE | — | 3 → 642 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| team | 768 | NE | — | 3 → 642 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| team | 1280 | NE | — | 3 → 645 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| player | 375 | NE | — | 3 → 193 | 10.0 → 10.0 | `/_next/static/chunks/2gunwc5rr00lo.js` | 200 |
| player | 768 | NE | — | 3 → 193 | 10.0 → 10.0 | `/_next/static/chunks/2gunwc5rr00lo.js` | 200 |
| player | 1280 | NE | — | 3 → 196 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| membership | 375 | NE | — | 3 → 144 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| membership | 768 | NE | — | 3 → 144 | 10.0 → 10.0 | `/fonts/vite-parity/inter-latin-ext-700-normal.woff2` | 200 |
| membership | 1280 | NE | — | 3 → 148 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| club | 375 | NE | — | 3 → 129 | 10.0 → 10.0 | `/_next/static/chunks/2gunwc5rr00lo.js` | 500 |
| club | 768 | NE | — | 3 → 129 | 10.0 → 10.0 | `/_next/static/chunks/0-73_711wa_l5.js` | 500 |
| club | 1280 | NE | — | 3 → 130 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 500 |
| sponsors | 375 | NE | — | 3 → 292 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| sponsors | 768 | NE | — | 3 → 279 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| sponsors | 1280 | NE | — | 3 → 283 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| trophies | 375 | NE | — | 3 → 240 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| trophies | 768 | NE | — | 3 → 228 | 10.0 → 10.0 | `/_next/static/chunks/3fx8w84h_xgrv.js` | 200 |
| trophies | 1280 | NE | — | 3 → 232 | 10.0 → 10.0 | `/fonts/vite-parity/plus-jakarta-sans-latin-ext-700-normal.woff2` | 200 |

Svi snimci su završili bez crash događaja; club je zaseban HTTP 500 (console: 500 i React #441). Ostali console errori: nijedan. Svi `requestfailed` su `net::ERR_ABORTED`, puni popis u anotacijama i artifactima; ovo samo po sebi nije dokaz greške stranice. Svi heapovi prijavljuju 10 MB prije/poslije, pa ne daju pouzdan profil memorije. Stare greške `browserContext.close` su se desile pri zatvaranju/isteku grupe; gornje ne dokazuje njihov korijen. Bisect nije proveden jer se stvarni renderer crash nije reproducirao.

Runovi po redu: 50125503849, 50125508312, 50125513615, 50125520670, 50125527407, 50125532688, 50125537694, 50125543260, 50125548914.
