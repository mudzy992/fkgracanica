# CI rupe i inventar skripti — Next-only grana

Ažurirano 2026-12-05. Statusi se odnose na stvarnu trenutnu konfiguraciju, ne na prihvatanje rizika. Istorijske matrice ne mijenjati ručno.

## Uklonjene provjere

| Provjera | Bila | Zamjena | Status |
|---|---|---|---|
| Audit coverage matrica `scripts/audit/check-coverage.mjs` | Svaki izvor/matrični red, status i zatvoreni segment | Nema validirane Next matrice | `CI-GAP-01` otvoren; stara matrica je istorijska. |
| `check:all` file-size / console / secrets / layer / docs-links / docker-context | Zbir raznih statičkih provjera | Next ESLint/typecheck; dio pojedinačnih skripti postoji, ali nije ekvivalent i nije CI gate | `CI-GAP-02` otvoren; nema tvrdnje o ekvivalenciji. |
| `check:all` token i component pravila | Vite CSS tokeni, ratchet palete, admin UI kit | Nema portovanog Next ratcheta | `CI-GAP-02` otvoren. |
| React bundle i budget | Vite manifest, duplikati Reacta i veličina | Docker image build, nije bundle budget | `CI-GAP-02` otvoren. |
| Vite unit V8 coverage, baseline i dead-guards | Pragovi + nepokrivene linije i registar | Next `node --test` postoji, ali ne prati prag ili dead-guards | `CI-GAP-03` otvoren; prag se ne izmišlja. |
| Dependency security audit | Nije bio zamjena za navedene gateove | `npm audit --workspace frontend-next --omit=dev`, CI informativno | `CI-GAP-04` otvoren: lokalni npm audit 3 high (`engine.io-client`, `socket.io-client`, `ws`); zaključavanje API-ja/lockfilea zabranjuje samovoljnu nadogradnju. CI ne označavati sigurnim zbog `continue-on-error`. |
| Dockerfile/Compose | Docker-context i posebne slike | Build oba imagea; `docker compose config` bez deploya u CI | Konfiguracija mora proći CI; runtime/edge i staging ostaju odvojeni. |

## Skripte s referencama

Grep `git grep -I -n -E 'frontend/|[Vv]ite|5173|VITE_' -- scripts` je prethodno dao 56 podudarnih linija; broj predstavlja linije, ne broj skripti. Ovdje su grupisane po fajlu. Upozorenje označava da se legacy alat ne smije predstavljati kao Next gate; nijedan shell deploy/diagnostic alat nije pokretan protiv servera.

| Skripta | Namjena | Cilja Vite kod? | Akcija / status |
|---|---|---|---|
| `audit/dead-guards.test.mjs` | dev / test istorijskog audit alata | fixture `frontend/src` | Ostaviti kao istorijski fixture; **NEPROVJERENO** kao Next gate (`CI-GAP-03`). |
| `audit/inventory.mjs` | dev / audit | istorijski komentar i stari audit scope | Ostaviti uz upozorenje; **NEPROVJERENO**, `CI-GAP-01`. |
| `docker-prod-build.sh` | build / deploy priprema | manifest zbog locka, ne Vite kod | Ažuriran za Next i zajedničke manifeste; sintaksa provjerena, Docker runtime **NEPROVJERENO**. |
| `e2e/update-matrix-from-playwright.mjs` | CI / dijagnostika | istorijski naslov matrice | Opravdano: format matrice i updater; ne prepisivati matricu ručno. |
| `standards/baselines/file-size.txt` | dev / istorijski ratchet | stari Vite putovi | Ostaviti uz upozorenje; **NEPROVJERENO** za Next, `CI-GAP-02`. |
| `standards/bundle-budget-measure.mjs` | build dijagnostika | Vite manifest | Ostaviti uz upozorenje, ne koristiti za Next; `CI-GAP-02`. |
| `standards/bundle-budget.mjs` | build dijagnostika | Vite dist | Ostaviti uz upozorenje, nije Next budget; `CI-GAP-02`. |
| `standards/bundle-budget.test.mjs` | dev test | Vite manifest fixture | Istorijski fixture, nije Next gate; `CI-GAP-02`. |
| `standards/bundle-react.mjs` | build dijagnostika | Vite dist | Ne koristiti za Next; `CI-GAP-02`. |
| `standards/component-check.mjs` | dev standard | Vite admin src | Ne koristiti kao Next dokaz; `CI-GAP-02`. |
| `standards/docker-context.mjs` | build sigurnost | istorijski komentar, frontend manifest zbog locka | Ažuriran za Next Dockerfile, lokalna statička provjera prošla; Compose runtime **NEPROVJERENO**. |
| `standards/frontend-coverage.mjs` | dev / coverage | Vite Vitest/baseline | Ne koristiti za Next; `CI-GAP-03`. |
| `standards/layer-deps.mjs` | dev statički | komentar o frontend sloju; aktivni sloj `frontend-next` | Ažurirano; potpuni CI gate **NEPROVJERENO** (`CI-GAP-02`). |
| `standards/token-rules.mjs` | dev standard | Vite src i CSS | Ne koristiti kao Next dokaz; `CI-GAP-02`. |
| `sync-docker-locks.sh` | deploy pomoćni | istorijske putanje | Namjerni no-op, ostaviti uz deprecation upozorenje; lock ne mijenja. |

Dodatno provjerene operativne skripte bez grep nalaza: `menu.sh` sada gradi bez automatskog `compose up`; `diag-deploy.sh` upozorava na Next gateway i ostaje samo backend dijagnostika; `qa-live-commentator.mjs` koristi Next realtime env i pravi `/socket.io`. Sintaksa je provjerena, ali stvarni Docker/edge i aktivni QA tok **NEPROVJERENO**. QA skripte mijenjaju podatke i ne pokretati ih bez posebne komande.
