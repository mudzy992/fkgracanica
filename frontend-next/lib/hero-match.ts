export type HeroMatch = {
  id: string;
  status: string;
  scheduledAt: string;
  homeScore?: number | null;
  awayScore?: number | null;
  venue?: string | null;
  homeClub?: { name: string; shortName?: string | null } | null;
  awayClub?: { name: string; shortName?: string | null } | null;
  roundRel?: { number: number; name?: string | null } | null;
};

// The Vite dock picks the nearest upcoming scheduled and latest finished match.
export function pickHeroMatches(matches: HeroMatch[], now = Date.now()) {
  const timestamp = (match: HeroMatch) => Date.parse(match.scheduledAt);
  return {
    next: matches.filter(match => match.status === 'SCHEDULED' && timestamp(match) > now).sort((a, b) => timestamp(a) - timestamp(b))[0],
    last: matches.filter(match => match.status === 'FINISHED').sort((a, b) => timestamp(b) - timestamp(a))[0],
  };
}
