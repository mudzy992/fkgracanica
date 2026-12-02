# F6-3 — audit prethodnih 15 promocija (radni dokaz, ne ažurira matricu)

Osnova je puni Playwright JSON run [46757027350](https://github.com/mudzy992/fkgracanica/actions/runs/46757027350), pregled trenutnih specifikacija i prethodno promovisanih redova u matrici 03. Testovi su u tom JSON-u prošli u navedenim projektima; ciljani runovi nisu zamjena za puni run pri promociji. Stara automatska oznaka ne dokazuje staging niti puni funkcionalni paritet. Matrica i njen updater moraju biti izmijenjeni tako da load-only tag ne promoviše rutu, a zatim ažurirani samo iz JSON-a narednog punog runa.

| Legacy red (Next) | Šta prošli test zaista dokazuje | Odluka i potrebna dodatna asercija |
|---|---|---|
| `/vijesti` (`/vijesti`) | Desktop/mobile `public-flows`: HTTP <400, vidljiv `main`, bez console/page greške. | Democija: provjeriti stvarne članke, filter i navigaciju na detalj. |
| `/utakmice` (`/liga`) | Isti load-only test. | Democija: provjeriti mečeve, rezultat i navigaciju. |
| `/tabela` (`/liga`) | Isti load-only test; zajednički Next URL ne dokazuje tabelu. | Democija: provjeriti redove, redoslijed i oznake kolona. |
| `/ekipa` (`/tim`) | Isti load-only test. | Democija: provjeriti roster i otvaranje igrača. |
| `/historija` (`/muzej` + `/trofeji`) | Obje stranice samo učitane s `main`. | Democija: provjeriti muzejski sadržaj i trofeje, oba toka. |
| `/stadion` (`/o-klubu`) | `main` stranice kluba je vidljiv; nema asercije o stadionu. | Democija: provjeriti sadržaj stadiona i pripadajuću navigaciju. |
| `/galerija` (`/galerija`) | Isti load-only test. | Democija: provjeriti album i otvaranje detalja. |
| `/sponzori` (`/sponzori`) | Isti load-only test. | Democija: provjeriti podatke sponzora i sigurne linkove. |
| `/kontakt` (`/kontakt`) | Isti load-only test. | Democija: provjeriti validaciju i uspješno slanje na izolovani backend. |
| `/pretraga` (`/pretraga`) | Isti load-only test. | Democija: pretražiti seed podatak i provjeriti rezultat/navigaciju. |
| `/aplikacija` (`/aplikacija`) | Isti load-only test. | Democija: provjeriti stvarnu verziju i ispravan link preuzimanja. |
| `/clanstvo` (`/clanstvo`) | Članski Monri tok, validacija potpisanog zahtjeva i QR nakon potvrde; vanjski Monri endpoint je mockiran, Nest/backend i DB stvarni. | CI dokaz za konkretni mock-gateway tok; nije stvarni sandbox/staging ni dokaz svih članarina. Potreban staging checklist i preostali tokovi. |
| `/ulaznice` (`/ulaznice`) | Odabir kategorije, potpis, narudžba, potvrda i QR; vanjski Monri endpoint mockiran, Nest/backend i DB stvarni. | CI dokaz za konkretni mock-gateway tok; nije stvarni sandbox/staging ni dokaz svih načina prodaje. Potreban staging checklist i preostali tokovi. |
| `/admin/vijesti` (`/admin/vijesti`) | Writer login, vidljiv `main`, odbijanje `/admin/live` i `/admin/postavke`. | Democija: za samu listu provjeriti podatke i Writer akcije; draft round-trip trenutno zasebno pada. |
| `/admin/newsletter` (`/admin/komunikacije`) | Moderator login, vidljiv `main`, odbijanje admin postavki/korisnika. | Democija: provjeriti konkretan sadržaj i dozvoljeni komunikacijski tok bez zabranjenih poziva. |

**Važno:** 13 predloženih democija i dvije CI-kandidat oznake nisu promjene statusa matrice niti validan konačni strogi procenat. Potrebni su promjena/updater testovi, konzistentno razdvajanje CI i staging, novi puni JSON i dokaz da updater ne vraća load-only promocije. Nema zapisa o završenom staging checklistu; ne izjednačavati nedostatak dokaza s dokazanim staging prolazom.
