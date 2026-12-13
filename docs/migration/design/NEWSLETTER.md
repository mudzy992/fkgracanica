# Odjava newslettera — ugovor

- `/newsletter/unsubscribe?token=…`: Vite hero `PageHeroHeader`, `FormShell`, loading te uspješno/nevalidno stanje. Next dinamički server koristi isti GET `/newsletter/unsubscribe` samo s potrebnim tokenom; prazan, nepostojeći, istekao i greška daju isti neutralni Vite tekst. Nikad ne prikazuje adresu.
- Token se ne logira, ne šalje analitici, odjava ruta ima `no-referrer`; nije prikazan u vidljivom markup-u; Next Flight serijalizira searchParams u odgovoru. Noindex ostaje. Testovi Vite `fe06-newsletter-unsubscribe-page` i Next SSR/analytics; browser, frontend i upstream server access log konfiguracija nisu nezavisno provjereni.
