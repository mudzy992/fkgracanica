import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getApiUrl } from '../../../lib/media';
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
  try {
    const res = await fetch(`${getApiUrl()}/matches/${encodeURIComponent(id)}`, { next: { revalidate: 60 } });
    if (res.ok) return sanitizeMatchMedia(localizeCmsValue(await res.json(), language) as LiveMatchData);
  } catch { /* Upstream unavailable; fall back cleanly. */ }
  return null;
}

async function getMatchStatistics(id: string): Promise<MatchStatisticsOverview | null> {
  try {
    const res = await fetch(`${getApiUrl()}/statistics/matches/${encodeURIComponent(id)}/overview`, {
      next: { revalidate: 60 },
    });
    if (res.ok) return (await res.json()) as MatchStatisticsOverview;
  } catch { /* Statistics optional when match has not started or backend is unavailable. */ }
  return null;
}

async function getRelatedNews(matchId: string, language: 'bs' | 'en'): Promise<RelatedMatchNewsItem[]> {
  try {
    const res = await fetch(`${getApiUrl()}/news/published`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const payload = localizeCmsValue(await res.json(), language);
    const rows = Array.isArray(payload)
      ? (payload as RelatedMatchNewsItem[])
      : Array.isArray((payload as { items?: unknown })?.items)
        ? ((payload as { items: RelatedMatchNewsItem[] }).items)
        : [];
    return filterRelatedNewsForMatch(rows, matchId);
  } catch {
    return [];
  }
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
