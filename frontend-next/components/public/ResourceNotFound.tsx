import Link from 'next/link';
import { PublicText } from './PublicText';

export function ResourceNotFound({ bs, en }: { bs: string; en: string }) {
  return (
    <main className="grid min-h-[70vh] place-items-center bg-background p-8 text-text">
      <div className="max-w-lg rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light">404</p>
        <h1 className="mt-2 font-display text-h1 font-bold"><PublicText bs={bs} en={en} /></h1>
        <p className="mt-3 text-sm text-text-muted"><PublicText bs="Traženi sadržaj ne postoji ili je premješten." en="The requested content does not exist or has moved." /></p>
        <Link href="/liga" className="mt-6 inline-flex rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface-deep">
          <PublicText bs="Nazad na ligu" en="Back to league" />
        </Link>
      </div>
    </main>
  );
}
