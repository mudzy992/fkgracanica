# Ručni funkcionalni smoke: Vite → Next

Ova lista dopunjava [funkcionalni audit](FUNCTIONAL-PARITY.md); ne zamjenjuje automatizovane testove i ne dokazuje cijeli paritet. Izvoditi **redoslijedom** u izolovanom, odobrenom stagingu sa testnom bazom, testnim računima i Monri sandboxom. Ne pokretati cutover, reset baze, masovnu odjavu, stvarne uplate ni brisanje postojećih fajlova. Ako nema izolovanog okruženja, relevantnu stavku označiti **BLOKIRANO**, ne probati na produkcijskim podacima bez posebnog odobrenja.

Za svaku stavku zabilježiti vrijeme, commit i digest slike, web/API staging domene, testnu ulogu, browser i verziju, OS/uređaj, rezultat **PASS/FAIL/BLOKIRANO**, sanitizovan screenshot ili ID prijave; ne zapisivati lozinke, tokene, kolačiće, puna QR tijela, platne podatke, `sid` ili PII. Nakon greške stati za pogođeni tok i sačuvati sigurnu dijagnostiku. Očekivani ishod nije potvrda da je korak već izveden.

## 1. Preduslovi i mreža

1. Operator potvrđuje izolovani frontend i backend, TLS certifikate, testnu bazu, red/SMTP sandbox, odobrene role i mogućnost povrata testnih podataka. **Očekivano:** testiranje ne dira produkciju, a Monri je u test modu; nema stvarne naplate.
2. Produkcijska topologija koristi frontend `https://fkgracanica.ba101.top` i backend `https://api.fkgracanica.ba101.top`, ne `/backend` ingress. Na odobrenom staging ekvivalentu provjeriti `GET /api/v1/health` i backend `CORS_ORIGINS` za tačan staging frontend origin. U produkciji, samo po odobrenju operatora: `curl -i https://api.fkgracanica.ba101.top/api/v1/health`. **Očekivano:** 200 i validan JSON, ne HTML; ispravna CORS zaglavlja, bez objave tajni.
3. Provjeriti da je build koristio odgovarajuće staging vrijednosti `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_REALTIME_URL` (`https://<staging-api>/realtime`) i `NEXT_PUBLIC_SOCKET_IO_PATH=/socket.io`; server koristi interni `INTERNAL_API_URL`. **Očekivano:** browser se ne spaja na localhost niti produkciju iz staginga. Produkcijski mobilni build ima ugrađenu produkcijsku API domenu i ne preusmjeravati ga bez izričitog odobrenja.
4. Na dva browsera, desktop i fizički telefon, otvoriti naslovnicu, vijesti, protivnički klub s nedavnom formom, ligu i galeriju. **Očekivano:** nema HTTP 500/hydration greške, postoje podaci, klub prikazuje detalje utakmice. Provjeriti dark/light, fokus i horizontalni overflow; zabilježiti nalaz bez proglašavanja pune WCAG matrice prolaznom.

## 2. Prijava i prava svake uloge

5. U zasebnim privatnim prozorima prijaviti se testnim korisnicima Administrator, Moderator, Urednik/Writer, Komentator, Redar i Član. **Očekivano:** odgovarajuća početna radna površina; član na `/moj-racun`, redar u skeneru. Stvarne dozvole naloga, ne samo ime uloge, određuju vidljive akcije.
6. Za svaki nalog pokušati jednu odobrenu akciju i jednu zabranjenu rutu/akciju: admin korisnici i postavke; moderator komunikacije bez admin postavki; urednik nacrt bez neodobrene objave; komentator live bez uređivanja korisnika; redar samo validacija; član bez admin pristupa i bez tuđih narudžbi. **Očekivano:** dozvoljeno radi, zabranjeno je odbijeno ili preusmjereno bez otkrivanja tuđih podataka. Ne mijenjati stvarne dozvole.
7. Osvježiti stranicu i koristiti dva taba; isteći testnu sesiju kontrolisanom staging procedurom i odjaviti se. **Očekivano:** sesija/odjava i zabrana pristupa dosljedni, nema tokena u localStorage; povrat poslije prijave ostaje na sigurnoj internoj ruti. Za konkurentni refresh potrebni su zasebni automatizovani testovi i staging provjera više instanci.

## 3. Redar: fizička kamera i QR

8. Na telefonu otvoriti `/admin/scan` preko HTTPS-a kao redar; odobriti kameru, pa zasebno uskratiti dozvolu. **Očekivano:** pregled/čitanje je dostupno uz dozvolu; pri odbijanju jasna poruka i ručni unos bez rušenja. Ne snimati QR niti podatke nosioca.
9. Koristiti izolovane testne QR kodove: neiskorišten, isti drugi put, nevažeći i sezonsku kartu; provjeriti i dva različita koda brzo jedan za drugim. **Očekivano:** valjan → dozvoljen ulaz, drugi pokušaj → već iskorišten, nevažeći → odbijen, bez dvostruke validacije; bez nepotrebnog prikaza osobnih podataka. Provjeriti offline/mrežnu grešku bez ponovnog korištenja stvarnih ulaznica.

## 4. Monri sandbox, članstvo i ulaznice

10. Kao gost, unijeti neispravne pa ispravne testne podatke u članstvo. **Očekivano:** jasna validacija, ne šalju se klijentski iznosi, greška ne otkriva postoji li račun. Koristiti isključivo testnu adresu i pristanak.
11. Kao testni član napraviti testnu narudžbu za članstvo i za pojedinačnu/sezonsku kartu, pokrenuti Monri **sandbox** i potvrditi uspjeh, cancel i neuspjeh prema dostupnim testnim metodama. **Očekivano:** prelaz samo na odobrenu Monri domenu; QR i aktivacija tek nakon backend potvrde, ne samo prema URL parametrima. Ponoviti refresh/povrat i dvostruki klik: nema duple narudžbe ili duple naplate. Provjeriti callback i webhook na backend domeni; ne koristiti stvarnu karticu.
12. Otvoriti plaćenu i neplaćenu narudžbu, zatim pokušati pristup pod drugim testnim korisnikom. **Očekivano:** QR je dostupan samo vlasniku i samo za odgovarajuću plaćenu/važeću stavku; tuđa narudžba ne otkriva QR ili podatke. Na telefonu provjeriti čitljivost testnog QR-a i zatvaranje dijaloga.

## 5. Realtime uživo i mreža

13. Sa dva nezavisna browsera otvoriti testnu utakmicu kao gledalac te live desk kao odobreni komentator. Poslati testni komentar i dozvoljenu promjenu rezultata/sata. **Očekivano:** gledalac vidi tačno jedan događaj bez reload-a, pogrešna utakmica ostaje nepromijenjena, nazivi događaja i namespace `/realtime` ostaju isti.
14. U Network tabu potvrditi vezu prema **staging backend** hostu i `/socket.io`, websocket upgrade 101; zatim kontrolisano blokirati WebSocket i provjeriti polling 200 te prekinuti/vratiti mrežu. **Očekivano:** ispravan fallback, reconnect i ponovno pridruživanje utakmici, bez CORS/CSP greške, duplih događaja ili otkrivanja sesijskog ID-a. Same-origin `/backend/socket.io` je samo izolovana E2E konfiguracija, ne produkcijski ingress.

Dodatno, uz dva testna moderatora pokrenuti newsletter kampanju u prvom dok drugi već gleda listu, te promijeniti testne postavke i izazvati testnu obavijest. **Očekivano za Vite paritet:** drugi tab dobija ažuriranja bez reload-a. Next koristi polling kampanja samo dok vidi `SENDING`, zvono svakih 30 sekundi, a listener za postavke nije pronađen; kašnjenje ili zastarjelo stanje evidentirati, ne označiti kao potvrđen push.

## 6. Media upload i galerija

15. Kao ovlašteni testni urednik u testnoj mapi odabrati nekoliko malih, sintetičkih slika; uploadovati, otvoriti original/medium/thumb i osvježiti. **Očekivano:** napredak i završni broj odgovaraju stvarnim fajlovima; sačuvani fajlovi se mogu otvoriti. Bez pristupa stvarnom upload volumenu.
16. Na izolovanom stagingu prekinuti mrežu za jedan fajl u batchu pa vratiti vezu; zabilježiti uspješne/neuspješne i ručno ponoviti samo neuspješne. **Očekivano:** greška je vidljiva, uspješni se ne dupliraju, nema prikrivene automatske ponovne objave. Provjeriti i file-type/size greške.
17. Testirati navigaciju ili reload tokom aktivnog uploada i promjenu testnog korisnika u drugom tabu. **Očekivano za paritet:** upozorenje na nepotpun rad i red vezan za prvobitni identitet, bez slanja preostalih fajlova kao drugog korisnika. **Ovo je poznati rizik u auditu, nije potvrđeno implementirano:** test izvoditi samo sa bezopasnim fajlovima i dvama izolovanim računima; svako odstupanje označiti FAIL i sačuvati minimalan dokaz. Ne zaključivati da promjena naloga uspijeva ili da je došlo do eksploatacije bez opažanja.
18. U testnom albumu otvoriti preglednik slika, strelice, Escape, fokus i povratak scrolla; na telefonu dodirnuti i zatvoriti. **Očekivano:** nema izlaska iz granica, fokus se vraća na okidač, bez gubitka testnog sadržaja.

## 7. Kontakt, newsletter, pretraga i CMS

19. Prijavljen i gost otvoriti kontakt; provjeriti unaprijed popunjeno ime/email, neispravnu adresu, prazno obavezno polje, pending, uspjeh i kontrolisanu grešku. **Očekivano:** validacija blokira neispravne zahtjeve, prijavljeni podaci se ne prenose drugom računu, slanje ima jedinstven rezultat i nema dvostrukog submit-a.
20. Na testnoj adresi provjeriti newsletter prijavu, ponavljanje i odjavu sa važećim i nevažećim testnim linkom. **Očekivano:** neutralne poruke ne otkrivaju privatne podatke; odjava ne šalje token u analitiku. Newsletter kampanje slati samo na kontrolisanu testnu listu.
21. Pretražiti poznati i nepostojeći izraz; promijeniti fasetu i stranice, vratiti se nazad/reload. **Očekivano:** faseta se odražava u URL-u, promjena fasete vraća prvu stranicu, granice su onemogućene i nema miješanja rezultata. Provjeriti prazne rezultate i kontrolisanu grešku backenda.
22. Urednik izradi testni nacrt sa slikom, linkom, YouTube videom i formatiranjem; spremi i ponovo učita. Moderator provjeri dozvoljene radnje. **Očekivano:** tekst i odobreni elementi se čuvaju, nesiguran HTML se ne izvršava, prava objave su po dozvoli. U CMS-u koristiti samo izolovanu testnu stranicu i provjeriti javni render, bez objave na produkciju.

## 8. PWA, analitika, završetak

23. Instalirati PWA na testni telefon, provjeriti banner i odbijanje instalacije, potom isključiti mrežu i otvoriti već posjećenu i novu rutu. **Očekivano:** statična offline stranica za navigaciju; privatni/API odgovori se ne služe iz cachea. Vite je keširao širi skup statičkih slika, dok Next kešira samo immutable Next assete; ne očekivati stare slike offline bez zasebne produkt odluke.
24. U izolovanom okruženju provjeriti testnu posjetu, novi tab/sesiju i odjavu newslettera; otvoriti analitiku kao ovlašteni administrator. **Očekivano:** nema dupliciranja posjete unutar sesije, odjava ne bilježi token, graf/filteri rade i imaju pristupačna imena. Ne skupljati stvarne IP adrese ili PII u izvještaj.
25. Provjeriti stvarne backend SEO/share URL-ove, Monri callback i frontend canonical host. **Očekivano:** javne stranice vode na web domenu, callback na API domenu. Backend trenutno izvodi site origin iz `API_PUBLIC_URL`, zato bez odobrene provjere i eventualnog backend follow-upa ova stavka može biti **NO-GO**.
26. Zabilježiti sve rezultate, neuspjele i blokirane korake i vlasnika follow-upa; ukloniti samo vlastite izolovane testne podatke po odobrenoj proceduri. **Očekivano:** nijedan FAIL/BLOKIRANO nije preimenovan u PASS i nema tvrdnje o cutoveru ili produkcijskom zdravlju samo na osnovu ovog dokumenta.
