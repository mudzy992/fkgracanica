import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { dynamicPublicOptionalData as publicOptionalData, dynamicPublicList as publicList } from '@/lib/public-data';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';
import type { LiveMatchData } from '../../../lib/live-match';
import { matchDateLabels } from '../../../lib/match-date-server';
import {
  filterRelatedNewsForMatch,
  highlightEmbedUrl,
  matchCenterShareMeta,
  type MatchStatisticsOverview,
  type RelatedMatchNewsItem,
} from '../../../lib/match-center';
import { MatchCenterClient } from './MatchCenterClient';

export const revalidate = 60;
export const dynamicParams = true;

function sanitizeMatchMedia(match: LiveMatchData): LiveMatchData {
  return {
    ...match,
    youtubeUrl: highlightEmbedUrl(match.youtubeUrl),
    liveStreamUrl: highlightEmbedUrl(match.liveStreamUrl),
    highlights: (match.highlights ?? []).filter((clip) => Boolean(highlightEmbedUrl(clip.youtubeUrl, clip.startSeconds))),
  };
}

async function getMatch(id: string, language: 'bs' | 'en'): Promise<LiveMatchData | null> {
  const value = await publicOptionalData(`/matches/${encodeURIComponent(id)}`, '/matches/:id', (v): v is LiveMatchData => !!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string');
  return value ? sanitizeMatchMedia(localizeCmsValue(value, language) as LiveMatchData) : null;
}

async function getMatchStatistics(id: string): Promise<MatchStatisticsOverview | null> {
  return publicOptionalData(`/statistics/matches/${encodeURIComponent(id)}/overview`, '/statistics/matches/:id/overview', (v): v is MatchStatisticsOverview => !!v && typeof v === 'object' && !Array.isArray(v));
}

async function getRelatedNews(matchId: string, language: 'bs' | 'en'): Promise<RelatedMatchNewsItem[]> {
  const rows = await publicList<RelatedMatchNewsItem>('/news/published', '/news/published');
  return filterRelatedNewsForMatch(localizeCmsValue(rows, language) as RelatedMatchNewsItem[], matchId);
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const language = await getRequestPublicLanguage();
  const match = await getMatch(id, language);
  if (!match) {
    return {
      title: language === 'en' ? 'Match — FK Gračanica' : 'Utakmica — FK Gračanica',
      robots: { index: false, follow: true },
    };
  }
  const { title, description } = matchCenterShareMeta(match, language);
  const canonical = `/utakmice/${encodeURIComponent(match.id)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { type: 'article', locale: 'bs_BA', siteName: 'FK Gračanica', title, description, url: canonical },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const language = await getRequestPublicLanguage();
  const match = await getMatch(id, language);

  if (!match) notFound();

  const [stats, relatedNews] = await Promise.all([
    getMatchStatistics(match.id),
    getRelatedNews(match.id, language),
  ]);

  return <MatchCenterClient initialMatch={match} initialStats={stats} relatedNews={relatedNews} dateLabels={matchDateLabels(match.scheduledAt)} />;
}
