# Shell — Paket 1 za pregled (djelimičan, nije prihvaćen)

Ovo je pregled trenutnog WIP-a, **nije tvrdnja da su segmenti 1–2 završeni**. Nema korisničkog `ZELENO`. Mjerenje ispod je raniji run na `02d3d327`, trenutni kod shella u trenutku snimanja. Izvor slike i diff: [run 48136745392, artefakt visual-parity](https://github.com/mudzy992/fkgracanica/actions/runs/48136745392/artifacts/16202319934). Usporedba je pomoćna, korisnik odlučuje vizualno.

| Stranica / stanje | viewport | pixelmatch razlika | šum Vite/Vite |
|---|---:|---:|---:|
| zaglavlje + podnožje | 375 | 1,48% | 0% |
| zaglavlje + podnožje | 768 | 1,59% | 0% |
| zaglavlje + podnožje | 1280 | 0,49% | 0% |
| scrollano zaglavlje + podnožje | 375 | 1,55% | 0% |
| scrollano zaglavlje + podnožje | 768 | 1,72% | 0% |
| scrollano zaglavlje + podnožje | 1280 | 0,44% | 0% |
| otvoren sheet | 375 | 8,85% | 0% |
| otvoren sheet | 768 | 40,44% | 0% |
| početna (neportirana) | 375 | 54,03% | 0% |
| početna (neportirana) | 768 | 52,79% | 0% |
| početna (neportirana) | 1280 | 47,15% | 0% |
| vijesti | 375 | 6,44% | 0% |
| vijesti | 768 | 8,28% | 0% |
| vijesti | 1280 | 6,64% | 0% |
| članak | 375 | 6,60% | 0% |
| članak | 768 | 11,00% | 0% |
| članak | 1280 | 9,62% | 0% |

Referentni run je mjerio tri ponavljanja za postojeće rute i viewportove, ne sve interaktivne fixturee; tabela prikazuje objavljeni posljednji rezultat. Nedavni vizualni runovi su pokrenuti na kasnijim commitovima; bez završenog dostupnog rezultata ne pripisivati im ove brojke.

## SHELL.md §J: status stavki paketa 1

- **1. Zaglavlje, logo, CMS/modul navigacija, scroll i favicon — djelimično:** fiksni header, prag scrolla, fallback labeli, prefix filter i favicon postoje; ponašanje pojedinih CMS labela, podataka, grešaka i sve Vite test varijante još nisu dokazani. Dohvat je klijentski; bez uspjeha prikazuje fallback, nakon neuspjeha zadržava prethodni rezultat, ali nema potpunog behaviour testa.
- **2. Mobilni sheet, auth/user meni, jezik — djelimično:** native dialog, zatvaranje, Tab trap i focus-return su implementirani, dodani browser testovi dialog fokusa, Escape i zaključavanja te staff/non-staff menija prolaze u desktop i mobile projektu, ali portirani testovi za sve interakcije/auth/jezik nisu gotovi. Dio klasa korisničkog menija odstupa od Vitea.
- **ShowcaseGate — djelimično:** `feature.showcaseMode === 'true'` i `?showcase=1` aktiviraju postojeći Next `ShowcaseClient`; test čiste odluke postoji. Vizual i ponašanje same showcase stranice još nisu portirani niti prihvaćeni. Server fallback ostaje u HTML-u ali je skriven do provjere flagova; greška dohvata ne prikazuje javni sadržaj. Ovo sprječava vidljivi bljesak u uključenom modu, ali je fail-closed pri grešci razlika u odnosu na Vite. Ako je mod isključen, kratak prikaz javnog sadržaja prije provjere bio bi prihvatljiv prema korisničkoj odluci; ne radi se dodatni rad da se spriječi u isključenom modu. Browser test odgođenog odgovora flags za uključen mod prošao je u desktop i mobile projektu; ne dokazuje sve prelaze i greške.
- **Analitika — djelimično:** POST i visitor/session identitet imaju unit test; `/live/:id` i ostale granice nisu potpuno browser-testirane.
- **Prijevodi — djelimično:** preuzeti Vite `bs`/`en` ključevi i test prisutnosti; pojedine CMS i postojeće Next pomoćne oznake još zahtijevaju pregled prema Viteu.
- **3–4 footer/PWA/scroll restoration — nije predmet ovog paketa:** prethodni rad ostaje WIP, ne označava se dovršenim niti prihvaćenim.
- **5–6 — nije:** nakon oba odobrenja; nema početka početne stranice.

## Nemjereno i poznate razlike

Nema snimaka za sheet na 1280 jer Vite tu nema mobilno dugme, ni zasebnih fokus/hover, guest/user/staff, sa/bez grba i sa/bez Android release fixturea. Otvoreni sheet snima cijeli vidljivi viewport, uključujući nepodudarnu neportiranu početnu u pozadini; postotak zato nije izolovana razlika samog sheeta. Nema novog dokaza ponašanja ShowcaseGate na svim rutama ili direktne vizualne potvrde viewporta 1024–1279. Sirovi Vite/Next/diff gore uključuju vrh, scroll i sheet (375/768). Mjerenje shella je kompozicija headera i footera na neportiranoj početnoj, pa visina cijele stranice nije visina samog shella. Tabela nije odobrenje niti puna paritetna pokrivenost.

Poznati E2E padovi su navedeni u [`../E2E-TRIAGE.md`](../E2E-TRIAGE.md); storageState i dodatna mjerenja su zamrznuti. `PublicShell` ostaje djelimični port, a CMS i korisnički meni nisu potvrđeni kao potpuno 1:1.

## Preview (ne deployati)

**URL još nije poznat niti potvrđen.** Zasebni staging koji korisnik priprema nije kreiran u ovom okruženju; bez odgovarajućeg backend servisa i baze ne izmišljati preglednu adresu.


Za korisnikov zaseban staging na ovoj grani potreban je backend sa kompatibilnim zamrznutim `/api/v1` i zasebna seedana baza s klubskim postavkama, CMS menijem/`site` sekcijom i odgovarajućim korisnicima; ne koristiti niti mijenjati produkcijsku bazu. Postaviti `NEXT_PUBLIC_SITE_URL` na javni HTTPS URL tog previewa, `NEXT_PUBLIC_REALTIME_URL` na javno dostupno Socket.IO porijeklo staginga, `NEXT_PUBLIC_SOCKET_IO_PATH=/backend/socket.io` uz proxy na backend Socket.IO, te `INTERNAL_API_URL` na backend API dostupan iz Next kontejnera, npr. servisni URL s `/api/v1`. Vrijednosti zavise od stvarne staging topologije i ovdje nisu provisionirane ni potvrđene. `NEXT_PUBLIC_FEATURE_PUBLIC_THEME` ostaviti isključen: javna tema je zadano tamna. `NEXT_PUBLIC_*` vrijednosti se ugrađuju pri buildu; pristup i konekciju backendu/bazi treba zasebno provjeriti.

## Testovi

Lokalni lint, typecheck i produkcijski build prošli na implementaciji gatea; unit suite 206/206 prošao nakon izmjena prijevoda. Vizualni CI 48136745392 uspješan na `02d3d327`. Puni E2E [48136745449](https://github.com/mudzy992/fkgracanica/actions/runs/48136745449): 43 prošlo, 16 palo, 2 flaky; novi dialog, user-menu i gate testovi prošli u oba projekta. Više neuspjelih public overflow testova vidi skriveni `main`, a public core mobile bilježi React #441 nakon gate promjena; uzročnost i popravka nisu još dokazani. Test jezika očekuje Nextov `About the club`, dok Vite fallback koristi `About`, a CMS label zavisi od podataka. CI [48136745383](https://github.com/mudzy992/fkgracanica/actions/runs/48136745383) prošao. Nije spremno tvrditi da su ponašanja u cjelini dovršena. Nije bilo produkcijskog deploya.
