# Migracija admin modula Ulaznice

Ruta `/admin/ulaznice-admin` je zaštićena dozvolom `ticketing.manage`; izmjene i osjetljive postavke prolaze kroz postojeće backend endpoint-e i backend dozvole ostaju mjerodavne.

Migrirani su tabovi narudžbi (statusni filteri, detalji, QR kodovi, potvrda blagajničke uplate, povrat i otkazivanje), ručna validacija QR ulaznice/sezonske karte, pregled i izdavanje sezonskih karata, osnovne postavke prodaje/kategorija/kartice te postavke online naplate i statusi pružalaca Stripe/PayPal/Monri. Online prodaja ostaje onemogućena ako backend ne prijavi `onlineReady`; PayPal/Monri se ne predstavljaju kao aktivni checkout.

Slika pozadine ulaznice koristi medijsku biblioteku samo uz `media.read` ili `media.manage`; ručni unos putanje ostaje dostupan. Validacije kategorija, popusta, kapaciteta i cijena rade prije slanja, a backend i dalje provodi svoje granice.

Provjere: `npm run test:ticketing-admin -w frontend-next`, admin navigacijski test i auth-proxy integracija za config, narudžbe, plaćanje, sezonske karte i validaciju.
