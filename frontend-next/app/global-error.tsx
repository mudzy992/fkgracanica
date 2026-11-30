'use client';

import Link from 'next/link';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="bs">
      <body className="grid min-h-dvh place-items-center bg-[#050a14] p-6 font-sans text-white">
        <main
          role="alert"
          className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0c1424] p-8 text-center"
        >
          <h1 className="text-2xl font-bold">FK Gračanica — Privremena greška</h1>
          <p className="mt-3 text-sm text-slate-300">
            Stranica se trenutno ne može prikazati. Pokušajte ponovo za nekoliko trenutaka.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-full bg-[#1f56b8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3b82f6]"
            >
              Pokušaj ponovo
            </button>
            <Link
              href="/"
              className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Početna
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
