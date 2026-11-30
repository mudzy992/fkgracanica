import { Suspense } from 'react';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { PublicText } from '../../components/public/PublicText';
import { MembershipClient } from './MembershipClient';

export const revalidate = 60;

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Članstvo', en: 'FK Gračanica — Membership' },
  { bs: 'Učlani se u FK Gračanica', en: 'Join FK Gračanica' },
  { alternates: { canonical: '/clanstvo' } },
);

export default function ClanstvoPage() {
  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold">
            <PublicText bs="Članstvo" en="Membership" />
          </h1>
          <p className="mt-2 text-text-muted">
            <PublicText
              bs="Postani dio kluba — podrži FK Gračanica i ostvari članske pogodnosti."
              en="Become part of the club — support FK Gračanica and unlock member benefits."
            />
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5 text-center">
            <p className="text-2xl font-bold text-primary-light">50 KM</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-text-muted">
              <PublicText bs="Godišnje" en="Per year" />
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 text-center">
            <p className="text-2xl font-bold text-primary-light">20%</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-text-muted">
              <PublicText bs="Popust na ulaznice" en="Ticket discount" />
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 text-center">
            <p className="text-2xl font-bold text-primary-light">QR</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-text-muted">
              <PublicText bs="Digitalna kartica" en="Digital card" />
            </p>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
              <PublicText bs="Učitavanje…" en="Loading…" />
            </div>
          }
        >
          <MembershipClient />
        </Suspense>
      </div>
    </main>
  );
}
