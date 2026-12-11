# Preostale razlike javnog pariteta

| Stranica | Razlika | Uzrok | Gdje u kodu |
|---|---|---|---|
| Shell | Otvoren meni 768: 40,45% pixelmatch, 18 landmarkova bez para (run 48732818710) | Potrebna usporedba Vite strukture i navigacijskog sheeta; uzrok nije dokazan | `frontend-next/components/public/PublicShell.tsx` |
| Početna | 47–54%, 18 landmarkova bez para, visina 5213 vs 7989 px na 1280 | Nepotpuno portirani CMS widgeti; detalj tek treba utvrditi | `frontend-next/components/public/CmsPageSections.tsx` |
