# Članstvo — Vite ugovor

- `/clanstvo`: MembershipPage, PageHeroHeader, FormShell; gost registracija/učlanjenje, prijavljeni profil, članstvo i ulaznice. Podaci auth/me, ticketing/config, membership/me i postojeći payment endpoints.
- Hero i forma mijenjaju tekst prema autentifikaciji; potvrda povrata samo preko backend potvrde, bez povjerenja URL-u; otkaz, retry, loader, prazno, greška, QR i postojeći ticketing flag.
- SEO gost/račun, tastatura i validacija, siguran povratak na prijavu i provider redirect, mobilni raspored. Ne unositi klijentski iznos ili podatke o kartici.
