'use client';
import { Suspense, useState } from 'react';
import { usePublicLanguage } from '@/components/public/PublicLanguageProvider';
import { TicketsClient } from './TicketsClient';

export function TicketsLayout() {
  const { language } = usePublicLanguage();
  const [account, setAccount] = useState(false);
  const en = language === 'en';
  return <div className="pb-16"><header className="border-b border-[var(--border-subtle)] bg-[image:var(--gradient-page-hero)]"><div className="mx-auto max-w-6xl px-4 text-center sm:px-6 py-12 sm:py-16 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm">{en ? 'Stadium' : 'Stadion'}</p><h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-text sm:mt-3 sm:text-4xl md:text-5xl">{en ? 'Tickets' : 'Ulaznice'}</h1><p className="mx-auto mt-3 max-w-2xl text-base text-text-muted sm:mt-4 sm:text-lg">{en ? 'Secure your seat at the match.' : 'Osigurajte svoje mjesto na utakmici.'}</p></div></header>
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14"><div className={account ? '' : 'grid gap-10 lg:grid-cols-2 lg:gap-14'}><div className={account ? 'mb-8 max-w-3xl space-y-3' : 'space-y-4'}><h1 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">{en ? 'Tickets' : 'Ulaznice'}</h1><p className="text-lg text-text-muted">{en ? 'Reserve tickets and review your orders.' : 'Rezervacija i pregled vaših narudžbi.'}</p></div><div className={`glass-card rounded-2xl border border-[var(--border-subtle)] shadow-sm overflow-visible p-6 sm:p-8 ${account ? 'lg:p-10' : ''}`}><Suspense fallback={<div className="text-center text-sm text-text-muted">{en ? 'Loading…' : 'Učitavanje…'}</div>}><TicketsClient onAuthChange={setAccount} /></Suspense></div></div></div>
  </div>;
}
