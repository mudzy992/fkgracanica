# Grupisani vizualni presjek — afad99c

Pixelmatch Vite → Next, tamna tema, 375/768/1280 px; mjerenje nije vizualno odobrenje. Rezultati su prije kasnijeg SSR shell popravka. Ponovljeni Vite snimci ispod 0,05% u zabilježenim rezultatima; prazna pretraga i Monri bez sesije nisu dokaz svih stanja. Broj runa je grupni workflow.

| Stranica | 375 | 768 | 1280 | Run |
|---|---:|---:|---:|---:|
| layout | Browser/context zatvoren | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365060968 |
| layout-scrolled | Grupa prekinuta/timeout | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365060968 |
| layout-menu | Grupa prekinuta/timeout | Grupa prekinuta/timeout | N/A | 49365060968 |
| home | Grupa prekinuta/timeout | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365060968 |
| news | 3.310% | 2.503% | 1.569% | 49365068698 |
| article | 0.019% | 0.020% | 0.062% | 49365068698 |
| match | 1.012% | 0.781% | 1.959% | 49365068698 |
| live | 1.229% | 0.646% | 0.385% | 49365068698 |
| league | Browser/context zatvoren | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365076534 |
| team | Grupa prekinuta/timeout | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365076534 |
| player | Grupa prekinuta/timeout | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365076534 |
| membership | Grupa prekinuta/timeout | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365076534 |
| tickets | 0.060% | 0.016% | 0.200% | 49365083854 |
| contact | 4.447% | 2.487% | 2.473% | 49365083854 |
| museum | 2.702% | 4.725% | 1.736% | 49365083854 |
| hall | Browser/context zatvoren | 0.001% | Grupa prekinuta/timeout | 49365083854 |
| club | Grupa prekinuta/timeout | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365089424 |
| story | Browser/context zatvoren | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365089424 |
| sponsors | Grupa prekinuta/timeout | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365089424 |
| trophies | Grupa prekinuta/timeout | Grupa prekinuta/timeout | Grupa prekinuta/timeout | 49365089424 |
| gallery | 0.001% | 0.001% | 0.173% | 49365096053 |
| gallery-detail | 0.027% | 0.021% | 0.064% | 49365096053 |
| search | 19.784% | 15.520% | 15.383% | 49365096053 |
| app | 0.001% | 0.000% | 0.173% | 49365096053 |
| login | 0.776% | 0.393% | 0.234% | 49365106444 |
| monri | 0.213% | 0.107% | 0.272% | 49365106444 |
| unsubscribe | 0.000% | 0.002% | 0.190% | 49365106444 |
| cms | 0.001% | 0.000% | 0.208% | 49365106444 |
| showcase | 10.531% | 7.729% | 5.213% | 49365113444 |

„Grupa prekinuta/timeout“ je oznaka runnera za nedostajući rezultat, ne dokazuje uzrok. Pojedinačni pad context.close je sačuvan; preostale rute iste grupe nisu snimljene. Pun izvještaj u artifactima navedenih runova.
