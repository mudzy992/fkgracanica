export type MuseumFilterItem = { year?: number | null; category?: string | null };
export function filterMuseumItems<T extends MuseumFilterItem>(items: T[], year?: number, category?: string): T[] {
  return items.filter(item => (year == null || item.year === year) && (!category || item.category === category));
}
