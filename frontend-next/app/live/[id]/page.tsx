import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LiveMatchClient } from './LiveMatchClient';
import type { LiveMatchData } from '../../../lib/live-match';
import { dynamicPublicOptionalData } from '@/lib/public-data';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';

export const dynamic = 'force-dynamic';

async function getMatch(id: string): Promise<LiveMatchData | null> {
  const value = await dynamicPublicOptionalData(`/matches/${encodeURIComponent(id)}`, '/matches/:id',
    (v): v is LiveMatchData => !!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string');
  return value ? localizeCmsValue(value, await getRequestPublicLanguage()) as LiveMatchData : null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const match = await getMatch(id);
  const language = await getRequestPublicLanguage();
  if (!match) return { title: language === 'en' ? 'Live centre — FK Gračanica' : 'Live centar — FK Gračanica', robots: { index: false, follow: true } };
  const home = match.homeClub?.name ?? (language === 'en' ? 'Home' : 'Domaćin');
  const away = match.awayClub?.name ?? (language === 'en' ? 'Away' : 'Gost');
  const live = match.status === 'LIVE' || match.status === 'HALFTIME';
  const scheduled = match.status === 'SCHEDULED';
  const score = live || match.status === 'FINISHED' ? ` ${match.homeScore}:${match.awayScore}` : '';
  const title = `${home} – ${away}${score}${live ? ' — LIVE' : scheduled ? (language === 'en' ? ' — Upcoming' : ' — Uskoro') : ''}`;
  const date = new Date(match.scheduledAt);
  const kickoff = Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'bs-BA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Sarajevo' }).format(date);
  const description = language === 'en'
    ? `${live ? 'Follow the match live' : match.status === 'FINISHED' ? 'Match result' : 'Match'}: ${home} – ${away}${kickoff ? `, ${kickoff}` : ''}${match.venue ? `, ${match.venue}` : ''}.`
    : `${live ? 'Pratite utakmicu uživo' : match.status === 'FINISHED' ? 'Rezultat utakmice' : 'Utakmica'}: ${home} – ${away}${kickoff ? `, ${kickoff}` : ''}${match.venue ? `, ${match.venue}` : ''}.`;
  return {
    title,
    description,
    alternates: { canonical: `/live/${encodeURIComponent(match.id)}` },
    openGraph: { type: 'article', locale: 'bs_BA', siteName: 'FK Gračanica', title, description, url: `/live/${encodeURIComponent(match.id)}` },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function LiveMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const match = await getMatch(id);
  if (!match) notFound();
  return <LiveMatchClient initialMatch={match} />;
}
