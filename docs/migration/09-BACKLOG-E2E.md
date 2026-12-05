# F6 — otvoreni E2E nalazi i uslovi završetka

**Stanje:** F6 administrativno zatvoren prema odluci vlasnika; ovo nije potvrda da su backlog ili staging čisti. Ovo je radni backlog, ne prihvatanje aplikacijskih bugova; vlasnik je zasebno prihvatio `RISK-02` za Next compiled/ws, uz uslovne mitigacije. Nijedna ruta nije unaprijeđena na osnovu ciljanog runa; matrica je iz posljednjeg punog JSON-a 47428336880 pomoću auditiranog updatera. Staging potvrde su odvojene: [`STAGING-CHECKLIST.md`](./STAGING-CHECKLIST.md), naročito §1 (CSP/WS/HTTPS), §2 (Monri/404/teme/overflow), §3 (role i fizička kamera).

## Poznati aplikacijski bugovi / sigurnost — prije zatvaranja

| ID | Nalaz i dokaz | Uslov završetka |
|---|---|---|
| E2E-APP-01 | Seedovani klub vraćao 404 zbog pogrešnog API endpointa i oblika odgovora; lokalni RED/GREEN i pravi CI [46982518780](https://github.com/mudzy992/fkgracanica/actions/runs/46982518780) 1/1 nakon ispravke. | Potvrditi u sljedećem punom runu; nije matrica promocija. |
| E2E-APP-02 | Nepostojeće club/player/match/live rute imale su generički umjesto specifičnog lokalizovanog 404 naslova; standalone RED/GREEN, lokalno validni HTTP 404. | Potvrditi BS/EN na stvarnom backendu i u punom runu; `STAGING-CHECKLIST` §2. |
| E2E-SEC-01 | Odvojeni npm klijentski lanac (`F-SEC-010`): production audit 3 high u jednom `socket.io-client → engine.io-client → ws` lancu. Browser alias je uklonio klijentski Node `ws` iz SSR chunka; Next vlastiti compiled fallback ostaje; aplikacijska `io()` pozivanja su unutar client-only efekata. Probani root scoped override mijenja dijeljeni mobile dependency; root lock i backend/mobile nisu promijenjeni. Detalji i ograničenja dokaza u `01-FINDINGS.md`. | Korisnik zabranjuje promjenu zajedničkog mobile grafa i izdvojeni lockfile; lanac `ws@8.21.1` nije zakrpljen, ostaje MOB-08 za budući upgrade i ponovni audit. Browser alias uklanja taj Node klijent iz Next SSR outputa; ne znači da je npm lanac zakrpljen. |

## Preostala istraga i mjerenja

| ID | Nalaz / uzrok | Zatvaranje i staging |
|---|---|---|
| E2E-404-01 | All-route axe [47153937756](https://github.com/mudzy992/fkgracanica/actions/runs/47153937756): **48** ruta-tema nisu skenirane zbog HTTP 404 na 24 Next putanje: `/admin/ankete`, `/admin/aplikacija`, `/admin/audio`, `/admin/clanovi`, `/admin/clanstvo`, `/admin/ekipe`, `/admin/galerija/[id]`, `/admin/historija`, `/admin/igraci`, `/admin/igraci/[id]`, `/admin/kategorije`, `/admin/klubovi`, `/admin/navigacija`, `/admin/osoblje`, `/admin/poruke`, `/admin/sezone`, `/admin/stadion`, `/admin/stranice`, `/admin/stranice/[id]`, `/admin/tabela`, `/admin/ulaznice`, `/admin/utakmice`, `/admin/utakmice/[id]`, `/admin/video`. Za više redova ni navodna Vite putanja ne postoji u `frontend/src/router/app-routes.tsx`; neki stvarni ekvivalenti su u `legacy-route-redirects.mjs`. Zadnjih 13 auditirano po korisničkoj uputi u `E2E-TRIAGE.md`: dva mapiranja ispravljena na postojeće hubove, 11 ostaje nejasno i democirano (F-PAR-006-A–K). | Dokazati funkciju, zasebne tabove i RBAC ili potvrditi da nije Vite zahtjev; ne uklanjati redove i ne predstavljati 404 kao skeniran ekran; ponoviti axe i staging §2–3. Konačni sažetak i promocije updaterom iz punog JSON-a. |
| E2E-404-02 | `/p/privatnost` i `/p/uslovi` vratili 404 jer demo seed nema te CMS stranice; izdvojeni sintetički fixture u [47153937756](https://github.com/mudzy992/fkgracanica/actions/runs/47153937756) potvrdio oba backend/UI toka, a axe ih je skenirao u obje teme. | Pravi pravni sadržaj i objavljenost još provjeriti na stagingu §2; sintetički tekst nije produkcijski sadržaj. |
| E2E-LANG-01 | CI [46984930870](https://github.com/mudzy992/fkgracanica/actions/runs/46984930870) 2/2 language toka pada na premium: test traži uključeni premium, a `public-flows` zahtijeva Q1 default-off 404. Dodani odvojeni Playwright projekti i drugi izolovani runtime iste slike; lokalni standalone Chromium flag test **4/4**, CI nije pokrenut nakon promjene zbog STOP u E2E-SEC-01. | Na realnom izolovanom CI stacku provjeriti oba stanja i puni BS/EN tok bez slabljenja asercija, pa staging §2. |
| E2E-AUTH-01 | Raniji puni run imao je autentifikacijske padove axe/RBAC; ciljani member i commentator tokovi prolaze, ali ne klasifikuju sve role. | Izolovati svaki pad pomoću testa i dostupnih tragova; ispraviti app ako je problem prijava/sesija, dokazati sve role, staging §3. |
| E2E-WRITER-01 | Writer Tiptap pada u realnom stacku; okruženje nije dokazano kao uzrok. | Reproducirati, uhvatiti grešku i klasificirati app/test/okruženje; app bug popraviti prije zatvaranja, eventualno odgoditi samo dokazano okolišni problem; staging §3 Writer. |
| E2E-AXE-01 | All-route run: 17 ruta-tema `color-contrast`, 2 `select-name`, 2 `label`, 1 `aria-prohibited-attr` na prvom pokušaju. Prvi token popravljen lokalno, ostale boje i accessibility greške otvorene; detalji i omjeri u `E2E-TRIAGE.md`. | Popraviti sistemski, uključujući label/ARIA, bez isključivanja axe pravila; ponoviti obje teme za sve mapirane javne/admin rute uz realne fixture i uporediti prije/poslije. Staging §2. |
| E2E-OVERFLOW-01 | Prvobitni full run imao flaky overflow; uzrok nije dokazan kao ispravljen. | Dokazati uzrok, popraviti bez samog povećanja timeouta i ponoviti isti test **pet puta uzastopno**; staging §2 na uređajima. |
| E2E-HYDRATION-01 | Dvije detail rute ciljano prošle UTC/Sarajevo; svi ISR putevi i jedinstveni fixed-locale/Sarajevo helper/guard još nisu završeni. | Potpun inventar ISR ruta, test hidratacije uključujući #418/#423 i svaki put koji zaista radi sa odgovarajućom fixture, u obje vremenske zone; staging browser §1–2. |
| E2E-SOCKET-01 | Snapshot mock ima real-client i izmijenjeni snapshot RED/GREEN test, ali još nije integrisan u postojeći browser E2E; outbound snapshot sadrži `unknown`. | Dodati stvarni browser tok s mockom i ponoviti contract provjere bez izmišljanja nepoznatog schema; staging WS 101 §1. |
| E2E-FULL-01 | Zadnji puni JSON 46757027350: 28/11/0; novi puni run još nije izvršen. | Nakon svih F6-A koraka iskoristiti odobreni jedan puni run, objaviti ID/JSON sažetak i stroge procente iz updatera. |

Monri: ciljano [46718449732](https://github.com/mudzy992/fkgracanica/actions/runs/46718449732) falsifikovani digest stvarne narudžbe je **odbijen**, nije dokazana prihvaćena prevara. Pravi sandbox je zasebna staging provjera (§2).

## E2E-AXE-01 — pojedinačni preostali nalazi po ruti

Iz prvog pokušaja [47153937756](https://github.com/mudzy992/fkgracanica/actions/runs/47153937756); isti uzrok može se javiti na više ruta. Nisu označeni kao popravljeni niti kao odobreni za produkciju. Tačni HTML/selektori i oba pokušaja su u CI JSON prilogu; ponovni run je obavezan. `E2E-AXE-C06` i `C12` mogu zahtijevati komponentne zakrpe, dok zajednički button ili theme token može riješiti grupu C01–C09 bez kopiranja zakrpa.

| ID | Ruta | Nalaz u light ako nije drugačije navedeno |
|---|---|---|
| E2E-AXE-C01 | `/admin` | button tekst 3,35:1, ispitati stanje i zajednički button token |
| E2E-AXE-C02 | `/admin/galerija` | button 3,35:1; status objave bijelo na zelenom dark 2,69:1 i light 2,11:1 |
| E2E-AXE-C03 | `/admin/komunikacije` | button 3,35:1 |
| E2E-AXE-C04 | `/admin/korisnici` | button 3,34:1 |
| E2E-AXE-C05 | `/admin/korisnici?tab=roles` | button 3,34:1 |
| E2E-AXE-C06 | `/admin/analitika` | aktivni tab 1,72:1, plus select bez pristupačnog imena u obje teme |
| E2E-AXE-C07 | `/admin/mediji` | button 3,35:1 |
| E2E-AXE-C08 | `/admin/sponzori` | button 3,35:1 |
| E2E-AXE-C09 | `/admin/trofeji` | button 3,35:1 |
| E2E-AXE-C10 | `/admin/vijesti` | button 3,35:1 |
| E2E-AXE-C11 | `/platforma` | broj `text-white/40` 3,82:1 i plavi button 3,76:1 u obje teme |
| E2E-AXE-C12 | `/vijesti` | filteri light 1,48:1 i 1,07:1 |
| E2E-AXE-C13 | `/admin/audit` | dva date inputa bez labela u obje teme |
| E2E-AXE-C14 | `/admin/vijesti/[id]/uredi` | `aria-prohibited-attr` na loading divu u obje teme; provjeriti stanje editora |
| E2E-AXE-C15 | `/admin/postavke` | dark warning 3,63:1 prije token ispravke, lokalno 10,96:1 poslije; CI retest potreban |
| E2E-AXE-C16 | `/admin/live/[id]` | light status 2,06:1 prije token ispravke, lokalno 5,47:1 poslije; CI retest potreban |

### Rezultati punog runa 47175826630 — dodatni otvoreni poslovi

- **E2E-12 / F-PAR-006-A–K:** razriješiti 11 administrativnih 404 zahtjeva i dokazati hub podtabove, RBAC i fixture. Ne brisati retke.
- **E2E-13:** axe kontrast `/vijesti` light i ostali agregirani `color-contrast`, `select-name`, `label`, `aria-prohibited-attr`, `scrollable-region-focusable`; istražiti i `/live/[id]` light theme-mismatch. Zadržati sve WCAG provjere.
- **E2E-14:** trace/console za auth navigaciju (`waitForURL` administrator, authenticated axe, mobile overflow), RBAC moderator/writer denial i writer editor skraćeni tekst; utvrditi stvarni app/test uzrok bez slabljenja asercija.
- **E2E-15:** public overflow flaky desktop/mobile; ispraviti uzrok i dokazati pet uzastopnih prolaza istog testa (ne samo veći timeout). Dodatno istražiti flaky komentator RBAC i premium mobile language.
- **E2E-16 / F-SEC-010:** Next standalone i dalje isporučuje `next/dist/compiled/ws`; vlasnik je prihvatio `RISK-02` uz obaveznu izolaciju/proxy kontrole i staging reviziju. `MOB-08` za kasniju nadogradnju mobilnog engine.io-client/ws.
- **E2E-17:** punom CI obuhvatiti sve ISR rute, očitati tačne hydration mismatch DOM čvorove iz trace/console i rangirati hipoteze; uključiti #418/#423 kada se taj posao obavlja.
- **E2E-18:** izvršiti konkretan `docker history --no-trunc` i analizu slojeva završne produkcijske slike na Docker hostu; izmjeriti prije/poslije svake buduće optimizacije. Sandbox nema Docker, zato sada nije urađena mjerena redukcija.

#### `E2E-SEC-01` — neispunjen upgrade/security dokaz (ponovna provjera)

Next 16.4.6 source `ws` 8.2.3; nema dostupnog novijeg 16.4 patcha. Lokalni standalone test u `frontend-next/test/f6-standalone-websocket.integration.mjs` prolazi prema prihvaćenom uslovu da se 101 ne opazi: zahtjevi završe zatvaranjem ili timeoutom, bez dokazanog HTTP non-101 odgovora; Node 24 image nije pokrenut lokalno. Ne poistovjećivati odsustvo inbound 101 s dokazom za outbound peer. Vlasnik je prihvatio `RISK-02` uz izolaciju Nexta, proxy ograničenja i staging provjeru; kontrole još nisu implementirane ili potvrđene. Odvojeni npm klijentski lanac nije zakrpljen.

#### Razloženi flaky ID-ovi iz punog runa 47175826630

- `E2E-15-A` desktop 1280 i `E2E-15-B` mobile-projekt 1280: `/o-klubu` 1287/1280 pa retry PASS; hipoteza prolaznog layouta/fonta/hydrationa naspram stvarnog app overflowa. U traceu naći element i dokazati app ili test uzrok prije promjene; pet uzastopnih prolaza bez retryja.
- `E2E-15-C` komentator RBAC: denial tekst nedostaje pa retry PASS; hipoteza auth/session/hydration ili permission/redirect race, ne potvrđeno. Prikupiti URL, response i trace; očuvati aserciju i nakon popravke 5 uzastopnih prolaza.
- `E2E-15-D` mobile language: dokazani test race nepreciznog `Tickets` locatora, popravljen `exact: true, level: 1`; do dokaza pet ponavljanja bez retryja ostaje otvoren. Ciljani run ne promoviše matricu.

`E2E-15-D` **ZATVOREN** za popravljene neodređene locatore: [47394025319](https://github.com/mudzy992/fkgracanica/actions/runs/47394025319), pet uzastopnih ponavljanja bez retryja za svaki od dva language testa na desktop/mobile premium-on projektima; 20/20. `E2E-15-A/B/C` ostaju otvoreni.

#### Svaki neuspjeh punog runa 47175826630

| ID | Projekt/test | Status / hipoteza |
|---|---|---|
| E2E-13-A | desktop matrix contrast | 11 404 ciljeva × teme i WCAG nalazi; pogrešna mapiranja + kontrast/labels u postojećim ekranima, vidi klasifikaciju. |
| E2E-13-B | desktop public axe | `/vijesti` light contrast; izmjeriti konkretne čvorove i kontrast. |
| E2E-13-C | mobile public axe | isto; zaseban projekt. |
| E2E-14-A | desktop authenticated axe | login `waitForURL` timeout; hipoteza auth/session race, treba trace. |
| E2E-14-B | mobile authenticated axe | isti timeout; treba trace. |
| E2E-14-C | mobile scanner/member overflow | login `waitForURL` timeout; overflow nije ispitan. |
| E2E-14-D | desktop administrator role | login `waitForURL` timeout; hipoteza auth/session race. |
| E2E-14-E | desktop moderator RBAC | denial tekst nije nađen; mogući app RBAC/redirect ili test/session race, treba trace. |
| E2E-14-F | desktop writer RBAC | isto; ne pretpostavljati app bug bez tracea. |
| E2E-14-G | desktop writer Tiptap | poslije reloada H2 skraćen (`štaj sa utakmice`); hipoteza unos prije spremnosti editora ili app state race; treba trace. |

U najnovijem punom [47395405640](https://github.com/mudzy992/fkgracanica/actions/runs/47395405640), 8 padova su upravo `E2E-13-A`, `E2E-13-B`, `E2E-13-C`, `E2E-14-A`, `E2E-14-B`, `E2E-14-D`, `E2E-14-E`, `E2E-14-G`; ostali ranije pali testovi sada prolaze, ali nema dokaza koji razrješava njihove prethodne uzroke. Nema flaky u ovom pojedinačnom runu; `E2E-15-A/B/C` ne zatvarati bez pet uzastopnih prolaza nakon stvarne popravke.

- **E2E-19 / auth axe flaky:** [47411565787](https://github.com/mudzy992/fkgracanica/actions/runs/47411565787) desktop prvi pokušaj dugme `hover:bg-surface ... tracking-[-0.01em]`, contrast 3,34:1 (`#878b95` / `#fcfdfe`), retry prolaz. Hipoteze privremeni render/stanje ili stvarni token; trace i identifikacija elementa potrebni prije zatvaranja.
- **E2E-14-G / Writer:** test fokusiranje poslije toolbar komande prošlo 5/5 bez retryja [47412599583](https://github.com/mudzy992/fkgracanica/actions/runs/47412599583); fokus race je mogući uzrok ali raniji gubitak nije uzročno dokazan, ostaje za dalju provjeru. Sanitizer je očuvao tačan H2.
- **E2E-14-A/B/D / auth:** [47404921373](https://github.com/mudzy992/fkgracanica/actions/runs/47404921373) 429 za 7–22 ms iza zajedničkog proxy IP-a, `10/60s` backend limit; dodatni RBAC dijagnostički login uklonjen. Potreban raspored prijava / ponovna provjera full-suite pritiska bez mijenjanja produkcijskog throttlinga.

- **APP-BUG-SUSPECT / E2E-14-G:** hipoteza toolbar mousedown preuzme fokus i početni karakteri završe izvan editora. Komponenta sada sprečava promjenu fokusa na format dugmadima, a test neposrednog tipkanja, stvarno spremljen H2 i mobile parser prolaze [47427202742](https://github.com/mudzy992/fkgracanica/actions/runs/47427202742) 5/5 bez retryja; uzrok starih incidenata nije definitivno dokazan. Staging touch/tipkovnica/reload/mobile ostaje obavezan; ne označavati ovaj suspect zatvorenim.
- **E2E-15-A/B i E2E-19:** bez dodatnih ciljanih runova prema odluci vlasnika; uz hipoteze gore prebačeni na staging provjere §F7-4. Flaky responsive rezultat u punom JSON-u vetoira označene rute; dokaz u `scripts/e2e/update-matrix-from-playwright.test.mjs` (6/6).

### Konačni puni run 47428336880 — svaki neuspjeh i flaky

[47428336880](https://github.com/mudzy992/fkgracanica/actions/runs/47428336880) 45 expected, 4 unexpected, 2 flaky, 0 skipped. Prvi i retry su prikazani odvojeno; nema novih testnih ciljeva u ovoj iteraciji.

| ID | Projekt / rezultat | Dokaz / hipoteza i naredni korak |
|---|---|---|
| E2E-13-A | desktop all-route axe **failed** | Oba pokušaja 22 neskernirane ruta-tema (11 doslovno nepostojećih ciljeva), plus select-name, label, contrast, aria; retry i scrollable-region-focusable. Vidjeti po-ruti E2E-AXE i F-PAR-006-A–K; popraviti stvarne a11y probleme i riješiti inventar, ne označiti 404 skeniranom. |
| E2E-14-A / E2E-20 | desktop authenticated axe **failed** | Prvi pokušaj QR loading `div` sa `aria-label` bez dozvoljene role (`frontend-next/components/member/QrCodeImage.tsx:49`) — stvarni axe nalaz; retry Redar login 429 u 6 ms. Hipoteza loading state timing za QR, a 429 zajednički IP bucket. Ispraviti semantiku i staging provjera; ne tvrditi da je retry bio čist axe. |
| E2E-14-B / E2E-19 | mobile authenticated axe **failed** | Prvi pokušaj tekst 3,34:1 na dugmetu; retry Redar login 429 u 9 ms. Hipoteza state/transition ili token; identificirati komponentu i provjeriti u stagingu, bez ukidanja axe pravila. |
| E2E-14-D | desktop administrator RBAC **failed** | Oba login pokušaja 429 (9/13 ms), URL ostao `/prijava`. Zajednički CI proxy IP i tvrdi 10/60s limit su dokazani; nema E2E env postavke u backendu. Planirati izolovano raspoređivanje bez izmjene produkcijskog limita i provjeriti XFF/NAT u stagingu. |
| E2E-15-B | mobile projekt, 1280 overflow **flaky** | `/o-klubu` 1287/1280 pa retry prošao; hipoteza font/hydration/prolazni layout ili stvarni overflow. Preneseno na staging, ne mijenjati aserciju. |
| E2E-21 | desktop moderator RBAC **flaky** | Prvi login 429 u 11 ms, retry prošao; hipoteza zajednički CI rate-limit prozor, ne dokaz izloženosti zabranjenih ruta. Ranije direktni backend 403 i autorizovani fallback potvrđeni. |

QR loading ARIA i contrast nisu proglašeni popravljenim; `APP-BUG-SUSPECT` za Tiptap ostaje otvoren. `F-SEC-001` staging i `RISK-02` mrežne kontrole su GO uslovi, ne odrađeni staging.

- **E2E-20 i E2E-19 — A4 napredak:** QR status semantika i zajednički disabled button token popravljeni uz lokalni RED→GREEN; ciljani [47531071982](https://github.com/mudzy992/fkgracanica/actions/runs/47531071982) 12/12 bez flaky (authenticated axe desktop/mobile). Staging test loading state i provjera relevantnog dugmeta ostaju otvoreni; run nije dokaz da je axe baš uhvatio QR placeholder niti definitivan dokaz uzroka starog 3,34:1.

## CI rupe nakon uklanjanja Vite koda

- **CI-GAP-01:** izraditi i verificirati Next-ekvivalent istorijskog audit coverage inventara bez prepisivanja istorijske matrice.
- **CI-GAP-02:** odvojeno portovati i dokazati Next file-size, console, secrets, layer, docs-link, token/component i bundle-budget/React provjere; ne smatrati ESLint istovjetnom zamjenom.
- **CI-GAP-03:** definisati mjerljiv Next unit coverage instrument i opravdan prag, te odlučiti o ekvivalentu Vite dead-guards ratcheta. Nijedan prag nije trenutno dokazan.
- **CI-GAP-04:** istražiti informativni Next production `npm audit` (lokalno 3 high: `engine.io-client`, `socket.io-client`, `ws`), procijeniti stvarnu izloženost i kompatibilno rješenje bez izmjene zamrznutog lockfilea/API-ja u ovoj fazi.

Detaljna mapa uklonjenih provjera i inventar operativnih/legacy skripti: [CI-GAP-AND-SCRIPT-INVENTORY.md](CI-GAP-AND-SCRIPT-INVENTORY.md).

- **E2E-INGRESS-01 (NOV, NEPROVJERENO):** puni run [47561381934](https://github.com/mudzy992/fkgracanica/actions/runs/47561381934) nakon promjene prefiksa: spectator u oba pokušaja ima WebSocket 101 na `/backend/socket.io`, potvrđen `/realtime` namespace i match join, ali commentator nema opaženi 101 i test ističe. Retry trace pokazuje login 200 i navigaciju preko `/admin/live`, `/admin` i `/prijava`; uzrok nije potvrđen, moguće preusmjeravanje/role ili transport. Istražiti kao moguću regresiju ingressa i aplikacije; ne pripisivati bez dokaza. E2E nginx nije Coolify. Staging/cutover NO-GO dok se ne razjasni.
