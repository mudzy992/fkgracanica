import type { Metadata } from 'next';
import Link from 'next/link';
import { LiveMatchClient } from './LiveMatchClient';
import type { LiveMatchData } from '../../../lib/live-match';
import { getApiUrl } from '../../../lib/media';
import { PublicText } from '../../../components/public/PublicText';

export const dynamic = 'force-dynamic';

async function getMatch(id: string): Promise<LiveMatchData | null> {
  try {
    const response = await fetch(`${getApiUrl()}/matches/${encodeURIComponent(id)}`, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as LiveMatchData;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const match = await getMatch(id);
  if (!match) return { title: 'Live centar — FK Gračanica', robots: { index: false, follow: true } };
  const home = match.homeClub?.name ?? 'Domaćin';
  const away = match.awayClub?.name ?? 'Gost';
  const live = match.status === 'LIVE' || match.status === 'HALFTIME';
  const scheduled = match.status === 'SCHEDULED';
  const score = live || match.status === 'FINISHED' ? ` ${match.homeScore}:${match.awayScore}` : '';
  const title = `${home} – ${away}${score}${live ? ' — LIVE' : scheduled ? ' — Uskoro' : ''}`;
  const date = new Date(match.scheduledAt);
  const kickoff = Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('bs-BA', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  const description = `${live ? 'Pratite utakmicu uživo' : match.status === 'FINISHED' ? 'Rezultat utakmice' : 'Utakmica'}: ${home} – ${away}${kickoff ? `, ${kickoff}` : ''}${match.venue ? `, ${match.venue}` : ''}.`;
  return {
    title,
    description,
    alternates: { canonical: `/live/${encodeURIComponent(match.id)}` },
    openGraph: { type: 'article', title, description, url: `/live/${encodeURIComponent(match.id)}` },
  };
}

export default async function LiveMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const match = await getMatch(id);
  if (!match) {
    return <main className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-center text-white">
      <h1 className="font-display text-3xl font-bold"><PublicText bs="Utakmica nije pronađena" en="Match not found" /></h1>
      <p className="max-w-md text-sm text-white/60"><PublicText bs="Utakmica možda više nije dostupna ili trenutno ne možemo učitati podatke." en="The match may no longer be available, or we can't load its details right now." /></p>
      <Link href="/liga" className="rounded-full bg-white/10 px-5 py-2.5 text-sm hover:bg-white/20"><PublicText bs="Nazad na ligu" en="Back to league" /></Link>
    </main>;
  }
  return <LiveMatchClient initialMatch={match} />;
}
