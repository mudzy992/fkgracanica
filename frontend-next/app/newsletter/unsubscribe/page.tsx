import { publicMetadata } from '@/lib/public-metadata';
import { UnsubscribeStatus } from './UnsubscribeStatus';
import { PublicText } from '@/components/public/PublicText';

export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  return { ...(await publicMetadata({ bs: 'Odjava s newslettera', en: 'Unsubscribe from newsletter' }, null, { robots: { index: false, follow: false } })), referrer: 'no-referrer' as const };
}

export default function NewsletterUnsubscribePage() {
  return <div className="pb-16"><header className="border-b border-[var(--border-subtle)] bg-[image:var(--gradient-page-hero)]"><div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm">Newsletter</p><h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-text sm:mt-3 sm:text-4xl md:text-5xl"><PublicText bs="Odjava" en="Unsubscribe" /></h1><p className="mx-auto mt-3 max-w-2xl text-base text-text-muted sm:mt-4 sm:text-lg"><PublicText bs="Upravljanje pretplatom." en="Manage your subscription." /></p></div></header><div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14"><div className="grid gap-10 lg:grid-cols-2 lg:gap-14"><div className="space-y-4"><h2 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">Newsletter</h2><p className="text-lg text-text-muted"><PublicText bs="Odjava s mailing liste FK Gračanica." en="Unsubscribe from the FK Gračanica mailing list." /></p></div><div className="glass-card overflow-visible rounded-2xl border border-[var(--border-subtle)] p-6 shadow-sm sm:p-8"><UnsubscribeStatus /></div></div></div></div>;
}
