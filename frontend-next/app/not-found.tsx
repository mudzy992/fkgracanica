import Link from 'next/link';
import { PublicText } from '../components/public/PublicText';

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center bg-background p-8 text-text">
      <div className="max-w-lg rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light">404</p>
        <h1 className="mt-2 font-display text-h1 font-bold">
          <PublicText bs="Stranica nije pronađena" en="Page not found" />
        </h1>
        <p className="mt-3 text-sm text-text-muted">
          <PublicText
            bs="Tražena stranica ili sadržaj više ne postoji ili je premješten."
            en="The page or content you requested no longer exists or has moved."
          />
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
          >
            <PublicText bs="Početna stranica" en="Homepage" />
          </Link>
          <Link
            href="/vijesti"
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-text transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
          >
            <PublicText bs="Vijesti" en="News" />
          </Link>
          <Link
            href="/liga"
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-text transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
          >
            <PublicText bs="Liga i utakmice" en="League & matches" />
          </Link>
        </div>
      </div>
    </main>
  );
}
