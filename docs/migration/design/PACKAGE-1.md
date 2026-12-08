# Shell — Paket 1 za pregled (djelimičan, nije prihvaćen)

Ovo je pregled trenutnog WIP-a, **nije tvrdnja da su segmenti 1–2 završeni**. Nema korisničkog `ZELENO`. Mjerenje ispod je raniji run na `ff5c7acc`, prije sljedeće ispravke ShowcaseGate; ne prikazuje njen efekt. Izvor slike i diff: [run 48130043862, artefakt visual-parity](https://github.com/mudzy992/fkgracanica/actions/runs/48130043862/artifacts/16200545805). Usporedba je pomoćna, korisnik odlučuje vizualno.

| Stranica / stanje | viewport | pixelmatch razlika | šum Vite/Vite |
|---|---:|---:|---:|
| zaglavlje + podnožje | 375 | 1,48% | 0% |
| zaglavlje + podnožje | 768 | 1,59% | 0% |
| zaglavlje + podnožje | 1280 | 0,49% | 0% |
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
- **2. Mobilni sheet, auth/user meni, jezik — djelimično:** native dialog, zatvaranje, Tab trap i focus-return su implementirani, ali portirani testovi za sve interakcije/scroll lock/auth/jezik nisu gotovi. Dio klasa korisničkog menija odstupa od Vitea.
- **ShowcaseGate — djelimično:** `feature.showcaseMode === 'true'` i `?showcase=1` aktiviraju postojeći Next `ShowcaseClient`; test čiste odluke postoji. Vizual i ponašanje same showcase stranice još nisu portirani niti prihvaćeni. Server fallback ostaje u HTML-u ali je skriven do provjere flagova; greška dohvata ne prikazuje javni sadržaj. Ovo sprječava vidljivi bljesak u uključenom modu, ali je fail-closed pri grešci razlika u odnosu na Vite. Ako je mod isključen, kratak prikaz javnog sadržaja prije provjere bio bi prihvatljiv prema korisničkoj odluci; ne radi se dodatni rad da se spriječi u isključenom modu. Browser test ovog slučaja još nije izvršen.
- **Analitika — djelimično:** POST i visitor/session identitet imaju unit test; `/live/:id` i ostale granice nisu potpuno browser-testirane.
- **Prijevodi — djelimično:** preuzeti Vite `bs`/`en` ključevi i test prisutnosti; pojedine CMS i postojeće Next pomoćne oznake još zahtijevaju pregled prema Viteu.
- **3–4 footer/PWA/scroll restoration — nije predmet ovog paketa:** prethodni rad ostaje WIP, ne označava se dovršenim niti prihvaćenim.
- **5–6 — nije:** nakon oba odobrenja; nema početka početne stranice.

## Nemjereno i poznate razlike

Nema validnih snimaka za scrollano zaglavlje, otvoreni sheet, fokus/hover, guest/user/staff, sa/bez grba i sa/bez Android releasea. Nema novog dokaza ponašanja ShowcaseGate na svim rutama ili direktne vizualne potvrde viewporta 1024–1279. Sirovi Vite/Next/diff gore prikazuju samo prethodni default run. Mjerenje shella je kompozicija headera i footera na neportiranoj početnoj, pa visina cijele stranice nije visina samog shella. Tabela nije odobrenje niti puna paritetna pokrivenost.

Poznati E2E padovi su navedeni u [`../E2E-TRIAGE.md`](../E2E-TRIAGE.md); storageState i dodatna mjerenja su zamrznuti. `PublicShell` ostaje djelimični port, a CMS i korisnički meni nisu potvrđeni kao potpuno 1:1.

## Preview (ne deployati)

Za korisnikov zaseban staging na ovoj grani potreban je backend sa kompatibilnim zamrznutim `/api/v1` i zasebna seedana baza s klubskim postavkama, CMS menijem/`site` sekcijom i odgovarajućim korisnicima; ne koristiti niti mijenjati produkcijsku bazu. Postaviti `NEXT_PUBLIC_SITE_URL` na javni HTTPS URL tog previewa, `NEXT_PUBLIC_REALTIME_URL` na javno dostupno Socket.IO porijeklo staginga, `NEXT_PUBLIC_SOCKET_IO_PATH=/backend/socket.io` uz proxy na backend Socket.IO, te `INTERNAL_API_URL` na backend API dostupan iz Next kontejnera, npr. servisni URL s `/api/v1`. Vrijednosti zavise od stvarne staging topologije i ovdje nisu provisionirane ni potvrđene. `NEXT_PUBLIC_FEATURE_PUBLIC_THEME` ostaviti isključen: javna tema je zadano tamna. `NEXT_PUBLIC_*` vrijednosti se ugrađuju pri buildu; pristup i konekciju backendu/bazi treba zasebno provjeriti.

## Testovi

Lokalni lint, typecheck i produkcijski build prošli na implementaciji gatea; unit suite 206/206 prošao nakon izmjena prijevoda. E2E i vizualni CI na najnovijem commitu treba provjeriti zasebno; raniji prolaz nije rezultat novog koda. Nije bilo produkcijskog deploya.
