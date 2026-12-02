# F6 — otvoreni E2E nalazi i uslovi završetka

**Stanje:** F6 nije zatvoren. Ovo je radni backlog, ne prihvatanje aplikacijskih bugova ili sigurnosnih nalaza. Nijedna ruta nije unaprijeđena na osnovu ciljanog runa; konačnu matricu generisati iz JSON-a narednog **punog** runa pomoću auditiranog updatera. Staging potvrde su odvojene: [`STAGING-CHECKLIST.md`](./STAGING-CHECKLIST.md), naročito §1 (CSP/WS/HTTPS), §2 (Monri/404/teme/overflow), §3 (role i fizička kamera).

## Poznati aplikacijski bugovi / sigurnost — prije zatvaranja

| ID | Nalaz i dokaz | Uslov završetka |
|---|---|---|
| E2E-APP-01 | Seedovani klub vraćao 404 zbog pogrešnog API endpointa i oblika odgovora; lokalni RED/GREEN i pravi CI [46982518780](https://github.com/mudzy992/fkgracanica/actions/runs/46982518780) 1/1 nakon ispravke. | Potvrditi u sljedećem punom runu; nije matrica promocija. |
| E2E-APP-02 | Nepostojeće club/player/match/live rute imale su generički umjesto specifičnog lokalizovanog 404 naslova; standalone RED/GREEN, lokalno validni HTTP 404. | Potvrditi BS/EN na stvarnom backendu i u punom runu; `STAGING-CHECKLIST` §2. |
| E2E-SEC-01 | Otvoreni `F-SEC-010`: izolovani npm workspace production audit prijavljuje 3 high u istom `socket.io-client → engine.io-client → ws` lancu za GHSA-37g9-w4hg-h9qr. Nije dokazana stvarna iskoristivost ovog puta, niti je audit čist. | Sigurno ukloniti ranjivi paket iz Next produkcijskog grafa bez nenamjernih backend/mobile promjena, provesti audit i realtime regresiju; ne zatvarati F6 dok postoji otvoren sigurnosni nalaz. |

## Preostala istraga i mjerenja

| ID | Nalaz / uzrok | Zatvaranje i staging |
|---|---|---|
| E2E-404-01 | All-route axe [46979955425](https://github.com/mudzy992/fkgracanica/actions/runs/46979955425): 56 ruta-tema nije skenirano; matrica sadrži legacy admin nazive koji ne odgovaraju stvarnim Next fajlovima. Nisu dokazani samo problemi testa niti su sve rute implementirane. | Za svaki red provjeriti legacy semantiku, Next route, RBAC i fixture, ispraviti stvarne app bugove ili dokazati ispravnu mapu, bez uklanjanja rute; ponoviti axe i staging §2–3. |
| E2E-404-02 | `/p/privatnost` i `/p/uslovi` vratili 404; nepoznato da li su CMS sadržaj ili fixture odsutni odnosno API nesklad. | Istražiti stvarne CMS/API podatke i očekivani ugovor, popraviti app ako je bug, dokumentovati seed ako je samo fixture; staging §2 404/SEO. |
| E2E-LANG-01 | CI [46984930870](https://github.com/mudzy992/fkgracanica/actions/runs/46984930870) 2/2 language toka pada na premium: test traži uključeni premium, a isti E2E stack i `public-flows` zahtijevaju Q1 default-off 404. | Izolovati dodatni enabled stack/konfiguraciju bez slabljenja ijedne postojeće asercije; provjeriti nastavak BS/EN toka i staging §2. |
| E2E-AUTH-01 | Raniji puni run imao je autentifikacijske padove axe/RBAC; ciljani member i commentator tokovi prolaze, ali ne klasifikuju sve role. | Izolovati svaki pad pomoću testa i dostupnih tragova; ispraviti app ako je problem prijava/sesija, dokazati sve role, staging §3. |
| E2E-WRITER-01 | Writer Tiptap pada u realnom stacku; okruženje nije dokazano kao uzrok. | Reproducirati, uhvatiti grešku i klasificirati app/test/okruženje; app bug popraviti prije zatvaranja, eventualno odgoditi samo dokazano okolišni problem; staging §3 Writer. |
| E2E-AXE-01 | All-route run: 17 ruta-tema `color-contrast`, 2 `select-name`, 2 `label`, 1 `aria-prohibited-attr` na prvom pokušaju. Prvi token popravljen lokalno, ostale boje i accessibility greške otvorene; detalji i omjeri u `E2E-TRIAGE.md`. | Popraviti sistemski, uključujući label/ARIA, bez isključivanja axe pravila; ponoviti obje teme za sve mapirane javne/admin rute uz realne fixture i uporediti prije/poslije. Staging §2. |
| E2E-OVERFLOW-01 | Prvobitni full run imao flaky overflow; uzrok nije dokazan kao ispravljen. | Dokazati uzrok, popraviti bez samog povećanja timeouta i ponoviti isti test **pet puta uzastopno**; staging §2 na uređajima. |
| E2E-HYDRATION-01 | Dvije detail rute ciljano prošle UTC/Sarajevo; svi ISR putevi i jedinstveni fixed-locale/Sarajevo helper/guard još nisu završeni. | Potpun inventar ISR ruta, test hidratacije uključujući #418/#423 i svaki put koji zaista radi sa odgovarajućom fixture, u obje vremenske zone; staging browser §1–2. |
| E2E-SOCKET-01 | Snapshot mock ima real-client i izmijenjeni snapshot RED/GREEN test, ali još nije integrisan u postojeći browser E2E; outbound snapshot sadrži `unknown`. | Dodati stvarni browser tok s mockom i ponoviti contract provjere bez izmišljanja nepoznatog schema; staging WS 101 §1. |
| E2E-FULL-01 | Zadnji puni JSON 46757027350: 28/11/0; novi puni run još nije izvršen. | Nakon svih F6-A koraka iskoristiti odobreni jedan puni run, objaviti ID/JSON sažetak i stroge procente iz updatera. |

Monri: ciljano [46718449732](https://github.com/mudzy992/fkgracanica/actions/runs/46718449732) falsifikovani digest stvarne narudžbe je **odbijen**, nije dokazana prihvaćena prevara. Pravi sandbox je zasebna staging provjera (§2).
