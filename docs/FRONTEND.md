# Frontend (web + admin)

Aktivni kod je `frontend-next/`: Next.js 16 App Router, React 19, Tailwind 4, BFF i šest dashboard uloga. `app/` sadrži rute, `components/` UI, `lib/` zajedničku logiku, a `test/` i `e2e/` testove.

Vite kod je uklonjen s ove grane. `frontend/package.json` ostaje neizmijenjen radi zajedničkog lockfilea (MOB-09); njegove skripte nisu aktivne. Produkcija nije promijenjena.

```sh
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
```

Za izolovani real-backend Playwright vidi [E2E uputstvo](migration/E2E-RUN-GUIDE.md). Status i otvoreni nalazi su u [STATUS](migration/STATUS.md) i [E2E backlogu](migration/09-BACKLOG-E2E.md). Ne izjednačavati build ili mock test sa staging provjerom.
