'use client';

import Link from 'next/link';
import { usePublicLanguage } from './PublicLanguageProvider';

export function RouteErrorFallback({
  reset,
  backHref = '/',
  backLabelBs = 'Početna stranica',
  backLabelEn = 'Homepage',
}: {
  reset: () => void;
  backHref?: string;
  backLabelBs?: string;
  backLabelEn?: string;
}) {
  const { language } = usePublicLanguage();

  return (
    <main className="grid min-h-[65vh] place-items-center bg-background p-6 text-text">
      <div
        role="alert"
        className="w-full max-w-lg rounded-2xl border border-border bg-surface p-8 text-center"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-400">
          {language === 'en' ? 'Something went wrong' : 'Došlo je do greške'}
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold">
          {language === 'en'
            ? 'We could not load this section right now.'
            : 'Trenutno ne možemo učitati ovaj sadržaj.'}
        </h1>
        <p className="mt-3 text-sm text-text-muted">
          {language === 'en'
            ? 'Please try again or return to the main portal.'
            : 'Pokušajte ponovo ili se vratite na početnu stranicu.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
          >
            {language === 'en' ? 'Try again' : 'Pokušaj ponovo'}
          </button>
          <Link
            href={backHref}
            className="inline-flex min-h-11 items-center rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-text transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
          >
            {language === 'en' ? backLabelEn : backLabelBs}
          </Link>
        </div>
      </div>
    </main>
  );
}
