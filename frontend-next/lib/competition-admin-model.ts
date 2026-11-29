export type CompetitionRecord = { id: string; name: string; slug?: string; isLeague?: boolean };
export type CalendarSeason = { id: string; name: string; yearStart: number; yearEnd: number; isActive?: boolean; competitions?: SeasonEdition[] };
export type ClubOption = { id: string; name: string; isOwnClub?: boolean };
export type SeasonEdition = { id: string; competitionId: string; competition?: CompetitionRecord; participants?: { clubId: string; club?: ClubOption }[] };
export type RoundForm = { number: string; name: string; startsAt: string; endsAt: string };
export type MatchForm = { homeClubId: string; awayClubId: string; venue: string; scheduledAt: string; homeScore: string; awayScore: string; status: string };
export function isValidSeasonYears(start: string, end: string): boolean {
  const a = Number(start); const b = Number(end);
  return Number.isInteger(a) && Number.isInteger(b) && a >= 1800 && b <= 2200 && a <= b;
}
export function isValidRoundNumber(value: string): boolean { const n = Number(value); return Number.isInteger(n) && n >= 1; }
export function isValidFixture(form: MatchForm): boolean {
  const home = Number(form.homeScore); const away = Number(form.awayScore);
  return !!form.homeClubId && !!form.awayClubId && form.homeClubId !== form.awayClubId && !!form.scheduledAt && !Number.isNaN(Date.parse(form.scheduledAt)) && Number.isInteger(home) && home >= 0 && Number.isInteger(away) && away >= 0;
}
export function normalizeParticipantIds(ids: string[]): string[] { return [...new Set(ids.filter(Boolean))]; }
export function toMatchIso(local: string): string | null { const date = new Date(local); return local && !Number.isNaN(date.getTime()) ? date.toISOString() : null; }
