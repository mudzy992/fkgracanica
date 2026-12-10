# Paket 1: trijaža punog E2E 48136745449

Referenca: `02d3d327`, **43 prošlo, 16 palo, 2 flaky**. Poređenje sa 48124675164 (`ddaccb9`, prije ShowcaseGate, 50/5/0) i ranijim baselineom 47714227843. Klasifikacije su prema dostupnoj poruci i anotiranim statusima, ne tvrdnje o nedokazanom uzročnom commitu. A = Next-only očekivanje; B = shell regresija ili očita shell zavisnost; C = već poznat simptom. Nije dokaz da su svi C pojedinačni testovi ranije pali.

| Test | Projekt | Ranije | Poruka / HTTP i klasifikacija |
|---|---|---|---|
| contrast-all-routes | desktop | da, 48124675164 | C: postojeći axe/neskenirane admin rute; na retryju i `/` nije skeniran, mogući dodatni B gate uticaj. |
| hydration-isr UTC | desktop | da, 48124675164 | C: 45 s timeout, stvarni uzrok nije utvrđen. |
| hydration-isr Europe/Sarajevo | desktop | da, 48124675164 | C: 45 s timeout, stvarni uzrok nije utvrđen. |
| member portal QR | desktop | ovaj test prolazio, 429 obrazac poznat | C: `/api/auth/login` 429, timeout navigacije; moguće veće opterećenje od shella nije isključeno. |
| core public routes | mobile | prolazio | B: React #441 na javnim rutama nakon promjena gatea; tačan okidač treba potvrditi. |
| Q2 dark theme | mobile | prolazio | B: module flags/settings/CMS 429, Android BFF 500; ponavljanje shell dohvata i fail-closed gate su vjerovatni doprinosi, nisu jedini dokazani uzrok rate limita. |
| redar scanner | desktop | ovaj test prolazio, 429 poznat | C: login 429, timeout; veće opterećenje nije isključeno. |
| overflow 768 | desktop | ovaj test prolazio | B: `main` skriven, flags GET 429 i fail-closed gate. |
| overflow 1280 | desktop | ovaj test prolazio | B: `main` skriven, flags GET 429 i fail-closed gate. |
| public WCAG axe | desktop | flaky | B, flaky: prvi pokušaj skriven `main`, flags 429; drugi prošao. |
| overflow 375 | mobile | ovaj test prolazio | B: `main` skriven, flags/settings/CMS 429; release 500. |
| overflow 768 | mobile | ovaj test prolazio | B: `main` skriven, flags/settings/CMS 429; release 500. |
| overflow 1280 | mobile | ovaj test prolazio | B: skriven/dupliciran `main`, flags 429 i gate. |
| RBAC admin | desktop | pad ranije, 48124675164 | C, flaky: prvi pokušaj command palette nije pronađena, drugi prošao; ranije je login bio 429, nije isti simptom. |
| RBAC član | desktop | ovaj test prolazio, 429 poznat | C: login 429, timeout. |
| writer Tiptap | desktop | ovaj test prolazio, 429 poznat | C: login 429, timeout. |
| language switch | desktop-premium-on | prolazio | A: test očekuje Next-only `About the club` umjesto stvarne CMS oznake; Vite CMS oznaku ne prevodi. |
| language switch | mobile-premium-on | prolazio | A: ista zastarjela asercija. |

Novi testovi sheeta, user menija i uključenog ShowcaseGate u oba browser projekta prošli su u 48136745449. `7b13e53` mijenja A očekivanje bez brisanja asercije. `e0ba5f3` dijeli flags gatea i menija i ne ponavlja sve shell dohvate na svakom internom prelazu; time smanjuje zahtjeve, ali ne dokazuje rješenje 429, #441 ili fail-closed stanja. Za C ostaju postojeći backlog i E2E-TRIAGE; nema prikrivanja padova.

## Rerun nakon popravki

Puni [48600388074](https://github.com/mudzy992/fkgracanica/actions/runs/48600388074), `d57492b`: **57 prošlo, 5 palo, 1 flaky**. Pet padova su ista imena kao u ranijem runu 48124675164: agregatni axe/neskenirane rute, dva ISR timeouta i administrator/moderator login timeout. Javni flow je flaky: na jednom pokušaju dva `main` elementa daju strict-mode grešku, na retryju prolazi. To nije clean GREEN i nije dokaz da je svaka shell regresija uklonjena. Vite CMS label test i dodani gate/sheet/account testovi prolaze u oba projekta. Poređenje ne dokazuje da je underlying rate-limit riješen.
