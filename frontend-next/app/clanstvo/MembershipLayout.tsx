'use client';
import { Suspense, useState } from 'react';
import { usePublicLanguage } from '@/components/public/PublicLanguageProvider';
import { MembershipClient } from './MembershipClient';

export function MembershipLayout() {
  const { language } = usePublicLanguage();
  const [account, setAccount] = useState(false);
  const en = language === 'en';
  const title = account ? (en ? 'My account' : 'Moj račun') : (en ? 'Membership' : 'Članstvo');
  const subtitle = account ? (en ? 'Membership, tickets and a review of your orders.' : 'Članstvo, ulaznice i pregled vaših narudžbi.') : (en ? 'Join the club and support FK Gračanica as a registered member.' : 'Pridružite se klubu i podržite FK Gračanica kao registrirani član.');
  const sectionTitle = account ? (en ? 'My account' : 'Moj račun') : (en ? 'Become a member' : 'Postani član');
  const sectionSubtitle = account ? (en ? 'Review your membership card and purchased tickets.' : 'Pregledajte člansku karticu i kupljene ulaznice.') : (en ? 'Exclusive benefits for club members.' : 'Ekskluzivne pogodnosti za članove kluba.');
  return <div className="pb-16">
    <header className="border-b border-[var(--border-subtle)] bg-[image:var(--gradient-page-hero)]"><div className="mx-auto max-w-6xl px-4 text-center sm:px-6 py-12 sm:py-16 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm">{en ? 'Community' : 'Zajednica'}</p><h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-text sm:mt-3 sm:text-4xl md:text-5xl">{title}</h1><p className="mx-auto mt-3 max-w-2xl text-base text-text-muted sm:mt-4 sm:text-lg">{subtitle}</p></div></header>
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14"><div className={account ? '' : 'grid gap-10 lg:grid-cols-2 lg:gap-14'}><div className={account ? 'mb-8 max-w-3xl space-y-3' : 'space-y-4'}><h1 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">{sectionTitle}</h1><p className="text-lg text-text-muted">{sectionSubtitle}</p></div><div className={`glass-card rounded-2xl border border-[var(--border-subtle)] shadow-sm overflow-visible p-6 sm:p-8 ${account ? 'lg:p-10' : ''}`}><Suspense fallback={<div className="text-center text-sm text-text-muted">{en ? 'Loading…' : 'Učitavanje…'}</div>}><MembershipClient onAuthChange={setAccount} /></Suspense></div></div></div>
  </div>;
}
