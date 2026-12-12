import type { FormMatchEntry } from '../public/cms/league/shared';
export type PlayerStats = { appearances: number; goals: number; assists: number; yellowCards: number; redCards: number; minutes: number };
export type ClubSeasonStats = {
  season: { id: string; name: string } | null;
  standing: { clubName: string; points: number; goalsFor: number; goalsAgainst: number; played: number; won: number; drawn: number; lost: number; form: string; formMatches?: FormMatchEntry[] } | null;
  totals: PlayerStats;
  players: { id: string; firstName: string; lastName: string; stats: PlayerStats | null }[];
};
