# Testiranje

Na rootu `npm run test` pokreće sve `frontend-next/test/*.test.mjs` preko Node test runnera. `npm run lint`, `npm run typecheck`, `npm run build` i `npm run check:api-contracts` dopunjuju lokalni gate. Backend Jest unit i e2e se pokreću odvojeno; backend e2e treba PostgreSQL i Redis.

CI provjerava Next i backend te gradi obje Docker slike bez pusha. Puni Playwright real-backend tok radi u izolovanom Compose stacku: [E2E vodič](migration/E2E-RUN-GUIDE.md). Staging, Monri i fizička kamera zahtijevaju [staging listu](migration/STAGING-CHECKLIST.md). Rezultati i poznate greške: [status](migration/STATUS.md) i [backlog](migration/09-BACKLOG-E2E.md).

Raniji Vite testovi su uklonjeni s aplikacijskim kodom; samo workspace manifest ostaje (MOB-09). Ovo nije dokaz pariteta ili završenog cutovera.
