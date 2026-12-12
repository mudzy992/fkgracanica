/** Positive means the club has moved up the standings. */
export function leaguePositionChanges(current: { clubId: string }[], previous: { clubId: string }[]): Map<string, number> {
  const ranks = new Map(previous.map((row, index) => [row.clubId, index + 1]));
  const changes = new Map<string, number>();
  current.forEach((row, index) => { const old = ranks.get(row.clubId); if (old != null) changes.set(row.clubId, old - index - 1); });
  return changes;
}
