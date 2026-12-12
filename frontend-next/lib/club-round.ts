export type ClubRound = { id: string; number: number; name?: string | null };
export type RoundMatch = { roundId?: string | null; roundRel?: { number: number } | null; status: string };
export function roundLabel(round: ClubRound): string { return round.name?.trim() || `${round.number}. kolo`; }
export function matchIsInRound(match: RoundMatch, round: ClubRound): boolean {
  return match.roundId && round.id ? match.roundId === round.id : match.roundRel?.number === round.number;
}
export function defaultClubRound(rounds: ClubRound[], matches: RoundMatch[]): number | null {
  const sorted = [...rounds].sort((a, b) => a.number - b.number);
  const played = sorted.filter((round) => matches.some((match) => (match.roundId === round.id || match.roundRel?.number === round.number) && (match.status === 'FINISHED' || match.status === 'LIVE')));
  return (played.at(-1) ?? sorted.at(-1))?.number ?? null;
}
