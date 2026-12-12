import type { LiveMatchData, LiveMatchLineup } from './live-match';
import { toSafeVideoEmbedUrl } from './video-embed.mjs';

export interface TeamMatchStats {
  clubId: string;
  goals: number;
  shots: number;
  shotsOn: number;
  corners: number;
  fouls: number;
  offsides: number;
  yellowCards: number;
  redCards: number;
  saves: number;
  penaltiesScored: number;
  penaltiesMissed: number;
  possession: number | null;
}

export interface PlayerMatchStat {
  playerId: string;
  firstName: string;
  lastName: string;
  isStarter: boolean;
  goals: number;
  ownGoals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  shots: number;
  shotsOn: number;
}

export interface MatchStatisticsOverview {
  team: { home: TeamMatchStats; away: TeamMatchStats };
  players: { home: PlayerMatchStat[]; away: PlayerMatchStat[] };
}

export interface RelatedMatchNewsItem {
  id: string;
  slug: string;
  title: string;
  publishedAt?: string | null;
  relatedMatches?: Array<{ matchId?: string | null; match?: { id?: string | null } | null }> | null;
}

export function splitMatchLineup(
  match: Pick<LiveMatchData, 'lineup' | 'lineups' | 'homeClubId' | 'awayClubId'>,
) {
  const all = (match.lineup ?? match.lineups ?? []).filter(Boolean);
  const forClub = (clubId?: string) => {
    if (!clubId) return { starters: [] as LiveMatchLineup[], subs: [] as LiveMatchLineup[] };
    const rows = all.filter((row) => row.clubId === clubId || row.player?.clubId === clubId);
    return {
      starters: rows.filter((row) => row.isStarter),
      subs: rows.filter((row) => !row.isStarter),
    };
  };
  return {
    total: all.length,
    home: forClub(match.homeClubId),
    away: forClub(match.awayClubId),
  };
}

export function hasTeamMatchStats(home: TeamMatchStats, away: TeamMatchStats): boolean {
  const metrics = [
    home.shots + away.shots,
    home.shotsOn + away.shotsOn,
    home.corners + away.corners,
    home.fouls + away.fouls,
    home.offsides + away.offsides,
    home.yellowCards + away.yellowCards,
    home.redCards + away.redCards,
    home.saves + away.saves,
    home.penaltiesScored + away.penaltiesScored,
    home.penaltiesMissed + away.penaltiesMissed,
    home.possession != null || away.possession != null ? 1 : 0,
    home.goals + away.goals,
  ];
  return metrics.some((value) => value > 0);
}

export function filterRelatedNewsForMatch(
  items: RelatedMatchNewsItem[],
  matchId: string,
): RelatedMatchNewsItem[] {
  if (!matchId) return [];
  return items.filter((item) =>
    Boolean(item.relatedMatches?.some((rel) => rel.matchId === matchId || rel.match?.id === matchId)),
  );
}

export function highlightEmbedUrl(rawUrl?: string | null, startSeconds?: number | null): string | null {
  const safe = toSafeVideoEmbedUrl(rawUrl);
  if (!safe) return null;
  if (
    safe.startsWith('https://www.youtube-nocookie.com/embed/') &&
    typeof startSeconds === 'number' &&
    Number.isFinite(startSeconds) &&
    startSeconds > 0
  ) {
    return `${safe}?start=${Math.floor(startSeconds)}`;
  }
  return safe;
}

const STATUS_LABELS: Record<'bs' | 'en', Record<string, string>> = {
  bs: { LIVE: 'Uživo', HALFTIME: 'Poluvrijeme', SCHEDULED: 'Zakazano', FINISHED: 'Završeno' },
  en: { LIVE: 'Live', HALFTIME: 'Half-time', SCHEDULED: 'Scheduled', FINISHED: 'Full-time' },
};

export function matchCenterShareMeta(
  match: Pick<LiveMatchData, 'homeClub' | 'awayClub' | 'homeScore' | 'awayScore' | 'status' | 'scheduledAt' | 'venue'>,
  language: 'bs' | 'en' = 'bs',
): { title: string; description: string } {
  const home = match.homeClub?.name ?? (language === 'en' ? 'Home' : 'Domaćin');
  const away = match.awayClub?.name ?? (language === 'en' ? 'Away' : 'Gost');
  const title = `${home} ${match.homeScore ?? 0}:${match.awayScore ?? 0} ${away}`;
  const status = STATUS_LABELS[language][match.status] ?? match.status;
  const date = new Date(match.scheduledAt);
  const formattedDate = Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'bs-BA', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Europe/Sarajevo',
      }).format(date);
  const description = [status, formattedDate, match.venue].filter(Boolean).join(' · ');
  return { title, description };
}
