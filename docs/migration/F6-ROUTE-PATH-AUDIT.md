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

## Ponovna provjera 11 ranijih mapiranja

Svaki Vite red ispod je vidljiv u `frontend/src/router/app-routes.tsx`; `redirects` znači konkretnu deklaraciju u `frontend-next/lib/legacy-route-redirects.mjs`, ne automatsku pretpostavku o sadržaju. Ovo je dokaz postojanja/rutiranja, ne odobrenje funkcionalnog pariteta.

| Red | Vite dokaz | Next dokaz |
|---|---|---|
| matches | `path="matches"` → Navigate competitions | redirects `/admin/matches` → `/admin/takmicenja`; `app/admin/takmicenja/page.tsx` |
| clubs | `path="clubs"` → `ClubsListPage` | redirects `/admin/clubs` → `/admin/klub`; `app/admin/klub/page.tsx` |
| players | `path="players"` → Navigate `/admin/clubs` | redirects `/admin/players` → `/admin/klub`; `app/admin/klub/page.tsx` |
| gallery editor | `path="gallery/:id/edit"` → `GalleryEditorPage` | redirects `/admin/gallery/:id/edit` → `/admin/galerija/:id/uredi`; istoimeni Next `page.tsx` |
| CMS list | `path="cms"` → `CmsHubPage` | `app/admin/cms/page.tsx`, `CmsAdmin` početni tab Stranice |
| CMS detail | `path="cms/pages/:id"` → `CmsPageBuilderPage` | `app/admin/cms/pages/[id]/page.tsx`, `CmsPageAdmin` |
| timeline | `path="club-timeline"` → `TimelineAdminPage` | redirects `/admin/club-timeline` → `/admin/timeline`; `app/admin/timeline/page.tsx` |
| membership | `path="membership"` → `MembershipAdminPage` | redirects `/admin/membership` → `/admin/clanstvo-admin`; `app/admin/clanstvo-admin/page.tsx` |
| ticketing | `path="ticketing"` → `TicketingAdminPage` | redirects `/admin/ticketing` → `/admin/ulaznice-admin`; `app/admin/ulaznice-admin/page.tsx` |
| contact | `path="contact"` → Navigate `/admin/comms?tab=contact` | redirects `/admin/contact` → `/admin/komunikacije?tab=contact`; `CommunicationsAdmin` čita query |
| releases | `path="app-releases"` → `AppReleasesAdminPage` | `app/admin/app-releases/page.tsx` → `AppReleasesAdmin` |

Naknadno su još dva pogrešna cilja (`/admin/clanovi`, `/admin/sezone`) mapirana na dokazani članstvo/takmičenja hub. Za preostalih 11 iz 13 početnih 404 zapisa sada postoje ID nalazi i statusne democije prema novoj korisničkoj uputi; historijska napomena iznad o nepromijenjenim statusima odnosi se isključivo na prvi audit 11 mapiranja.
