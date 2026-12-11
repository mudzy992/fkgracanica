export type HallEntry = { id: string; name: string; years?: string | null; role?: string | null; bio?: string | null; photoPath?: string | null; imagePath?: string | null };
export function groupHallByYear(entries: HallEntry[]) {
  const groups = new Map<string, HallEntry[]>();
  for (const entry of entries) { const year = entry.years?.match(/\d{4}/)?.[0] ?? ''; const group = groups.get(year) ?? []; group.push(entry); groups.set(year, group); }
  return [...groups.entries()].map(([year, items]) => ({ year, entries: [...items].sort((a, b) => a.name.localeCompare(b.name, 'bs')) })).sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0) || b.year.localeCompare(a.year));
}
