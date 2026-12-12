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
  return <div className="pb-16">
    <header className="border-b border-[var(--border-subtle)] bg-[image:var(--gradient-page-hero)]"><div className="mx-auto max-w-6xl px-4 text-center sm:px-6 py-12 sm:py-16 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm"><PublicText bs="Zajednica" en="Community" /></p><h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-text sm:mt-3 sm:text-4xl md:text-5xl"><PublicText bs="Članstvo" en="Membership" /></h1><p className="mx-auto mt-3 max-w-2xl text-base text-text-muted sm:mt-4 sm:text-lg"><PublicText bs="Pridružite se klubu i podržite FK Gračanica kao registrirani član." en="Join the club and support FK Gračanica as a registered member." /></p></div></header>
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6"><Suspense fallback={<div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted"><PublicText bs="Učitavanje…" en="Loading…" /></div>}><MembershipClient /></Suspense></div>
  </div>;
}
