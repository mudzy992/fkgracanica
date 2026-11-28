export type TimelineRecord = {
  id: string; year: number; title: string; description?: string | null; imagePath?: string | null; sortOrder?: number;
};
export type TimelineForm = { year: string; title: string; description: string; imagePath: string };
export const EMPTY_TIMELINE_FORM: TimelineForm = { year: '', title: '', description: '', imagePath: '' };

export function timelineRecordToForm(item: TimelineRecord): TimelineForm {
  return { year: String(item.year ?? ''), title: item.title ?? '', description: item.description ?? '', imagePath: item.imagePath ?? '' };
}

export function timelineBodyFromForm(form: TimelineForm) {
  return { year: Number(form.year), title: form.title.trim(), description: form.description.trim() || null, imagePath: form.imagePath.trim() || null };
}

export function isValidTimelineYear(value: string): boolean {
  const year = Number(value);
  return Number.isInteger(year) && year >= 1850 && year <= 2200;
}

export function moveTimelineEvent(ids: string[], index: number, direction: -1 | 1): string[] {
  const target = index + direction;
  if (index < 0 || target < 0 || index >= ids.length || target >= ids.length) return ids;
  const moved = [...ids];
  [moved[index], moved[target]] = [moved[target], moved[index]];
  return moved;
}
