# 09 — Backlog van opsega ove migracije (Out of Scope)

**Datum:** 2026-11-29  
**Status:** `VERIFIKOVANO (dokaz: granice opsega iz PROMPT_nextjs_migracija.md §0 i audit koda)`  
**Sažetak:** Evidencija svih dobrih ideja i zatečenih eksperimenata koji su **strogo izvan opsega** trenutne inicijative (Vite → Next.js migracija + refaktor 6 dashboarda + web unapređenja unutar ta dva cilja). Ove stavke se **samo zapisuju, ne rade se** tokom faza `F0`–`F9`, kako se ne bi širio scope niti ugrozio produkcijski `mobile/`. (Odložena API unapređenja vezana za mobilnu nalaze se zasebno u [`06-MOBILE-IMPACT-AND-FOLLOWUP.md`](./06-MOBILE-IMPACT-AND-FOLLOWUP.md).)

---

## 1. Izričito van opsega (zabrana rada u `F0`–`F9`)

| Kategorija | Stavka | Zatečeno stanje u repou | Zašto je van opsega / preporuka poslije `F8` |
|---|---|---|---|
| **Lokalizacija / i18n** | Proširenje prijevoda, dodavanje novih jezika, popunjavanje EN sadržaja u CMS-u, `/en/...` rute (`app/[lang]/...` prijedlog iz `F-NXT-006`) | `frontend-next` već ima osnovni BS/EN mehanizam; 8 ISR ruta u `F2-0b` renderuju BS server HTML (`F-NXT-006`, bez SEO regresije vs Vite). | Vlasnik je izričito zabranio širenje lokalizacije (§0). Eventualno uvođenje locale route segmenta (`/en/...` sa `generateStaticParams` bez root `cookies()`) ide tek poslije `F8`. |
| **Web Shop / E-Commerce** | `/premium`, `/premium/korpa`, `/premium/placanje`, `/admin/shop`, `CartProvider` | Ne postoji u Viteu (`frontend/`); djelimično dodano u `frontend-next` i `backend/src/shop/`. | Nova funkcionalnost koje nema u Viteu. Sakriti iza feature-flaga po odluci `Q1`; razvijati kao posebnu inicijativu poslije cutovera. |
| **Loyalty program** | `/admin/loyalty` (mrtvi 404 link u `AdminLayout.tsx`), bodovi, nagrade | Ne postoji u Viteu ni Next UI-ju. | Ukloniti mrtvi link u `F1-2`; planirati zasebno poslije `F8`. |
| **Mobilna aplikacija (`mobile/`)** | Bilo kakve izmjene u `mobile/` (Expo 57 / RN 0.86) | U produkciji; zavisi od 33 `MOBILE-CRITICAL` domena. | Stroga zabrana izmjena u `mobile/` (§1.1); budući plan u `06-MOBILE-IMPACT-AND-FOLLOWUP.md`. |
| **Backend refaktoring** | Refaktor NestJS modula, izmjena Prisma šeme, mijenjanje `/api/v1` DTO-a ili auth mehanizma | NestJS 11 + Prisma 7 stabilan i zamrznut. | API ugovor je zamrznut (§1.1); eventualne v2 ideje su u `06-MOBILE-IMPACT-AND-FOLLOWUP.md`. |
| **Nove web funkcionalnosti** | OAuth/Google login, novi platni gateway mimo Monrija, novi CMS widgeti izvan postojećih 17, AI alati za pisanje, Web Push (VAPID) | Nije postojalo u Viteu. | Održati strog fokus na paritetu Vitea i 6 role dashboarda. |
| **Admin `⌘K` Command Palette (`F5-0`)** | `AdminCommandPalette` u Next admin zaglavlju | Postojala je u Viteu; ranija odluka o isključivanju povučena je na izričit zahtjev vlasnika. | Uključena po defaultu, filtriranje po stvarnim dozvolama ostaje; browser E2E potrebna. |

---

## 2. Održavanje za poseban sprint POSLIJE `F8`

1. **Puna `npm audit` nadogradnja za `backend/` i root alate** (`nodemailer`, `prisma 7.x` lanac) — mimo izolovanih `frontend-next` paketa u `F6-2`, da se ne remeti backend/mobile ugovor.
2. **Čišćenje 398 polomljenih linkova u arhivi `docs/archive/plans/*.plan.md`** (ili isključenje `docs/archive/` iz `scripts/standards/docs-links.mjs`).
3. **Node 24 nadogradnja** za cijeli monorepo (`geoip-lite@2.0.3` upozorava na `engine >=24` pod Node 22).

### Post-paritet: navigacija na 1024–1279

Vite sakriva desktop navigaciju do `xl` (1280 px), a hamburger od `lg` (1024 px): između 1024 i 1279 px nijedna nije prikazana. Tokom pariteta zadržati 1:1; razmotriti poboljšanje tek nakon prihvatanja pariteta kao zasebnu odluku, bez implicitnog redizajna.
