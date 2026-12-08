# Vizualno mjerenje: šum i poređenje

Izvor izgleda i ponašanja je `vite-final`; stvarno prihvatanje ostaje korisnikov pregled i `ZELENO`, a brojke nisu same odobrenje.

Za svako stanje i viewport napraviti tri nezavisna pokretanja; u svakom snimiti Vite dvaput i razliku označiti **šum**. Evidentirati procenat tačno različitih piksela, visinu, bounding box i broj razlika po trakama od 100 px. Ista podešavanja važe za Vite i Next: Chromium, viewport, deviceScaleFactor 1, locale i vremenska zona, reduced motion, CSS bez animacija/prijelaza, fiksirani sat i `Math.random`; čekati fontove, dekodiranje slika, mrežnu tišinu i dva identična uzastopna snimka. Isti uski semantički maskirani dinamični elementi primjenjuju se na oba; velike površine se ne maskiraju.

**Kriterij poređenja:** Vite→Next razlika ≤ izmjereni šum + **1,5 postotnih poena**, uz podudaranje DOM landmarkova, razmaka, fontova i boja. Za tri mjerenja koristiti najveći opaženi šum konkretnog stanja i viewporta, uz prikaz sva tri rezultata. Ako je šum > 0,05%, istražiti i dokumentovati koordinate i opažanja, ne uklanjati stanje niti pripisati uzrok bez dokaza. Ispunjen numerički prag nije korisničko vizualno odobrenje. Ako je snimanje ili priprema podataka neuspješna, označiti kao nedostupno, ne kao nulu.

Sadašnji workflow još ne pokriva sve shell fixture/stanja i readiness: njegovi postojeći rezultati ne dokazuju Paket 1. Stanje i viewport moraju se označavati zasebno, uključujući scroll, dialog, auth i release varijante; interakcije se ne simuliraju promjenom CSS-a.
