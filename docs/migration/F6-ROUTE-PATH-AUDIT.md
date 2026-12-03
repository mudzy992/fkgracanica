# F6 — audit pogrešnih putanja matrice

Korisnik je odobrio korekciju dokazano pogrešnih putanja **prije** novog punog JSON-a, bez promjene statusa i bez uklanjanja nepokrivenih redova. Ovo nije promocija i ne dokazuje funkcionalni paritet. Izvori: `frontend/src/router/app-routes.tsx`, `frontend-next/lib/legacy-route-redirects.mjs`, stvarni `frontend-next/app/admin/**/page.tsx` i implementacije hubova. Isti Next cilj može predstavljati više legacy redirecta; zato route inventory deduplicira isti cilj, ali redovi matrice ostaju.

| Stari red u matrici | Stvarni Vite ulaz | Next cilj | Osnova / ograničenje |
|---|---|---|---|
| `/admin/utakmice` | `/admin/matches` | `/admin/takmicenja` | Vite redirect u competitions, Next redirect; lista utakmica nije sama po sebi dokazana. |
| `/admin/klubovi` | `/admin/clubs` | `/admin/klub` | oba clubs lista; CRUD i prava nepromovisani. |
| `/admin/igraci` | `/admin/players` | `/admin/klub` | Vite players redirect u clubs i Next redirect; player detalj nije dokazan. |
| `/admin/galerija/:id` | `/admin/gallery/:id/edit` | `/admin/galerija/[id]/uredi` | oba editor albuma; funkcionalnost nepromovisana. |
| `/admin/stranice` | `/admin/cms` | `/admin/cms` | CMS hub, podrazumijevani tab Stranice; menu treba zasebno pokriti. |
| `/admin/stranice/:id` | `/admin/cms/pages/:id` | `/admin/cms/pages/[id]` | oba CMS page buildera. |
| `/admin/historija` | `/admin/club-timeline` | `/admin/timeline` | oba upravljaju club timeline. |
| `/admin/clanstvo` | `/admin/membership` | `/admin/clanstvo-admin` | oba membership admin. |
| `/admin/ulaznice` | `/admin/ticketing` | `/admin/ulaznice-admin` | oba ticketing admin. |
| `/admin/poruke` | `/admin/contact` | `/admin/komunikacije?tab=contact` | Vite contact redirect; Next `CommunicationsAdmin` čita tab query. |
| `/admin/aplikacija` | `/admin/app-releases` | `/admin/app-releases` | oba APK release admin. |

## Nejasni / nepokriveni, nisu uklonjeni

`/admin/ankete`, `/admin/audio`, `/admin/clanovi`, `/admin/ekipe`, `/admin/igraci/[id]`, `/admin/kategorije`, `/admin/navigacija`, `/admin/osoblje`, `/admin/sezone`, `/admin/stadion`, `/admin/tabela`, `/admin/utakmice/[id]`, `/admin/video`: ovi doslovni ciljevi ostaju u matrici i testu, iako im nedostaje `page.tsx`. Za neke postoje dijelovi u hubovima, ali nisu automatski ekvivalentni zasebnoj ruti, detalju ili tabu. Treba istražiti svaki izvorni zahtjev i ponašanje; ne prijavljivati 404 shell kao skenirani funkcionalni ekran i ne zatvarati poznati bug ako se potvrdi da funkcionalnost nedostaje.

CI [47153937756](https://github.com/mudzy992/fkgracanica/actions/runs/47153937756) prethodi ovoj korekciji, i imao je 48 404 ruta-tema. Novo stanje mora potvrditi naredni ciljani axe run. Statusi i zbir 70 redova ostali su nepromijenjeni; konačno ažuriranje statusa radi samo updater na novom punom JSON-u.
