import { Suspense } from 'react';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { PublicText } from '../../components/public/PublicText';
import { TicketsClient } from './TicketsClient';

export const revalidate = 60;

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Ulaznice', en: 'FK Gračanica — Tickets' },
  { bs: 'Kupovina ulaznica za utakmice FK Gračanica', en: 'Buy tickets for FK Gračanica matches' },
  { alternates: { canonical: '/ulaznice' } },
);

export default function UlaznicePage() {
  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold">
            <PublicText bs="Ulaznice" en="Tickets" />
          </h1>
          <p className="mt-2 text-text-muted">
            <PublicText
              bs="Rezerviši ili kupi ulaznicu online i dobij QR kartu za ulaz na Stadion Luke."
              en="Reserve or buy tickets online and get your QR ticket for Luke Stadium."
            />
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
              <PublicText bs="Učitavanje…" en="Loading…" />
            </div>
          }
        >
          <TicketsClient />
        </Suspense>

        <div className="rounded-2xl border border-border bg-surface p-5 text-sm">
          <p className="font-semibold text-text">
            <PublicText bs="Stadion Luke · Blagajna" en="Luke Stadium · Box office" />
          </p>
          <p className="mt-1 text-text-muted">
            <PublicText
              bs="Gračanica · Radno vrijeme blagajne: 10:00–18:00, na dan utakmice do početka susreta."
              en="Gračanica · Box office hours: 10:00–18:00, until kick-off on match days."
            />
          </p>
        </div>
      </div>
    </main>
  );
}
