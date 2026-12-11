export type LiveMatchStatus = 'SCHEDULED' | 'LIVE' | 'HALFTIME' | 'FINISHED' | string;

export interface LiveMatchLineup {
  id: string;
  clubId: string;
  playerId: string;
  isStarter: boolean;
  positionX?: number | null;
  positionY?: number | null;
  player?: { id?: string; firstName?: string; lastName?: string; number?: number | null; position?: string | null; photoPath?: string | null; clubId?: string | null } | null;
}

export interface LiveSquadSlot {
  id: string;
  playerId?: string | null;
  slotIndex?: number;
  positionX?: number | null;
  positionY?: number | null;
  lineRole?: string | null;
  isBench?: boolean;
  player?: LiveMatchLineup['player'];
}

export interface LiveMatchEvent {
  id: string;
  type: string;
  minute: number;
  description?: string | null;
  player?: { id?: string; firstName?: string; lastName?: string; clubId?: string | null } | null;
  relatedPlayer?: { id?: string; firstName?: string; lastName?: string; clubId?: string | null } | null;
  teamSide?: 'home' | 'away' | string | null;
  playerId?: string | null;
}

export interface LiveMatchComment {
  id: string;
  message: string;
  minute?: number | null;
  createdAt?: string | null;
}

export interface LiveMatchHighlight {
  id: string;
  title: string;
  youtubeUrl: string;
  startSeconds?: number | null;
  sortOrder?: number;
}

export interface LiveMatchData {
  id: string;
  status: LiveMatchStatus;
  homeScore: number;
  awayScore: number;
  minute?: number | null;
  liveBreak?: 'REGULAR_HT' | 'ET_HT' | 'POST_REGULATION' | 'POST_EXTRA' | 'NONE' | null;
  matchPeriod?: 'FIRST_HALF' | 'SECOND_HALF' | 'EXTRA_FIRST' | 'EXTRA_SECOND' | 'PENALTIES' | null;
  clockStartedAt?: string | null;
  stoppageFirstHalf?: number;
  stoppageSecondHalf?: number;
  stoppageExtraFirst?: number;
  stoppageExtraSecond?: number;
  penaltyHomeScore?: number;
  penaltyAwayScore?: number;
  scheduledAt: string;
  venue?: string | null;
  homeClubId?: string;
  awayClubId?: string;
  reportStatus?: string | null;
  lineupConfigured?: boolean;
  lineup?: LiveMatchLineup[] | null;
  lineups?: LiveMatchLineup[] | null;
  youtubeUrl?: string | null;
  liveStreamUrl?: string | null;
  highlights?: LiveMatchHighlight[] | null;
  liveComments?: LiveMatchComment[] | null;
  roundRel?: { id?: string; number?: number | null; name?: string | null } | null;
  edition?: {
    competition?: { name?: string | null } | null;
    season?: { name?: string | null } | null;
  } | null;
  homeClub?: { id?: string; slug?: string | null; name?: string; crestPath?: string | null; logoPath?: string | null; isOwnClub?: boolean } | null;
  awayClub?: { id?: string; slug?: string | null; name?: string; crestPath?: string | null; logoPath?: string | null; isOwnClub?: boolean } | null;
  events?: LiveMatchEvent[] | null;
}

const EVENT_LABELS: Record<'bs' | 'en', Record<string, string>> = {
  bs: {
    KICKOFF: 'Početak', HALFTIME: 'Poluvrijeme', SECOND_HALF: 'Drugo poluvrijeme',
    FULL_TIME: 'Kraj', EXTRA_TIME: 'Produžeci', GOAL: 'Gol', OWN_GOAL: 'Autogol',
    PENALTY_SCORED: 'Penal izveden', PENALTY_MISSED: 'Promašen penal', CORNER: 'Korner',
    OFFSIDE: 'Zaleđe', FREE_KICK: 'Slobodan udarac', FOUL: 'Prekršaj',
    YELLOW_CARD: 'Žuti karton', RED_CARD: 'Crveni karton', SECOND_YELLOW: 'Drugi žuti karton',
    SUBSTITUTION: 'Izmjena', INJURY: 'Povreda', VAR: 'VAR', SHOT: 'Udarac',
    SHOT_ON_TARGET: 'Udarac u okvir', SAVE: 'Odbrana', COMMENT: 'Komentar',
  },
  en: {
    KICKOFF: 'Kick-off', HALFTIME: 'Half-time', SECOND_HALF: 'Second half',
    FULL_TIME: 'Full-time', EXTRA_TIME: 'Extra time', GOAL: 'Goal', OWN_GOAL: 'Own goal',
    PENALTY_SCORED: 'Penalty scored', PENALTY_MISSED: 'Penalty missed', CORNER: 'Corner',
    OFFSIDE: 'Offside', FREE_KICK: 'Free kick', FOUL: 'Foul',
    YELLOW_CARD: 'Yellow card', RED_CARD: 'Red card', SECOND_YELLOW: 'Second yellow card',
    SUBSTITUTION: 'Substitution', INJURY: 'Injury', VAR: 'VAR', SHOT: 'Shot',
    SHOT_ON_TARGET: 'Shot on target', SAVE: 'Save', COMMENT: 'Commentary',
  },
};

export function liveStatusLabel(status: LiveMatchStatus, language: 'bs' | 'en' = 'bs'): string {
  const labels = {
    bs: { LIVE: 'Uživo', HALFTIME: 'Poluvrijeme', SCHEDULED: 'Uskoro', FINISHED: 'Završeno' },
    en: { LIVE: 'Live', HALFTIME: 'Half-time', SCHEDULED: 'Upcoming', FINISHED: 'Finished' },
  };
  return labels[language][status as keyof typeof labels.bs] ?? status.replaceAll('_', ' ').toLocaleLowerCase(language === 'bs' ? 'bs-BA' : 'en');
}

export function liveEventLabel(type: string, language: 'bs' | 'en' = 'bs'): string {
  return EVENT_LABELS[language][type] ?? type.replaceAll('_', ' ');
}

export function liveEventPeople(event: LiveMatchEvent): string {
  const name = (player?: LiveMatchEvent['player']) => [player?.firstName, player?.lastName].filter(Boolean).join(' ');
  const primary = name(event.player);
  const related = name(event.relatedPlayer);
  return [primary, related && related !== primary ? related : ''].filter(Boolean).join(' · ');
}

export function formatKickoffCountdown(ms: number, language: 'bs' | 'en' = 'bs'): string {
  if (!Number.isFinite(ms)) return '--:--:--';
  if (ms <= 0) return language === 'en' ? 'The match is about to start' : 'Utakmica uskoro počinje';
  const seconds = Math.floor(ms / 1000);
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  const remainder = seconds % 60;
  const time = [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
  return days ? `${days} d · ${time}` : time;
}

export function canShowMatchTicketCta(input: {
  status: LiveMatchStatus;
  ownHomeClub?: boolean;
  moduleSetting?: string;
  modulesTicketing?: boolean;
  boxOffice?: boolean;
  online?: boolean;
}): boolean {
  return input.status === 'SCHEDULED' && input.ownHomeClub === true && input.moduleSetting !== 'false' &&
    input.modulesTicketing !== false && (input.boxOffice === true || input.online === true);
}

export function resolvePrematchLineup(
  match: Pick<LiveMatchData, 'lineup' | 'lineups' | 'lineupConfigured' | 'homeClubId' | 'awayClubId'>,
  homeSquad: LiveSquadSlot[] = [],
  awaySquad: LiveSquadSlot[] = [],
): LiveMatchLineup[] {
  const saved = match.lineup ?? match.lineups ?? [];
  if (saved.some((row) => row.isStarter && row.player) || match.lineupConfigured) return saved;
  const fromSquad = (slots: LiveSquadSlot[], clubId?: string) => slots
    .filter((slot) => !slot.isBench && slot.playerId && slot.player)
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0))
    .map((slot, index) => ({
      id: `squad-${slot.id || index}`,
      clubId: clubId ?? '',
      playerId: slot.playerId!,
      isStarter: true,
      positionX: slot.positionX,
      positionY: slot.positionY,
      player: slot.player,
    }));
  return [...fromSquad(homeSquad, match.homeClubId), ...fromSquad(awaySquad, match.awayClubId)];
}

export function liveYouTubeVideoId(value?: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    let videoId: string | null = null;
    if (url.hostname === 'youtu.be' || url.hostname === 'www.youtu.be') {
      videoId = /^\/([\w-]{11})\/?$/.exec(url.pathname)?.[1] ?? null;
    } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
      videoId = /^\/(?:live|embed)\/([^/?#]{11})\/?$/.exec(url.pathname)?.[1] ?? null;
      if (url.pathname === '/watch' || url.pathname === '/live') videoId = url.searchParams.get('v');
    }
    return videoId && /^[\w-]{11}$/.test(videoId) ? videoId : null;
  } catch {
    return null;
  }
}

export function liveStreamEmbedUrl(value?: string | null): string | null {
  const videoId = liveYouTubeVideoId(value);
  return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1` : null;
}
