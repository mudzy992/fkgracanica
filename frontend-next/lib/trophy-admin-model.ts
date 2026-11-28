export type TrophyRecord = {
  id: string; name: string; year: number; competition?: string | null; description?: string | null;
  imagePath?: string | null; featured: boolean; createdAt?: string;
};
export type TrophyForm = { name: string; year: string; competition: string; description: string; imagePath: string; featured: boolean };
export const EMPTY_TROPHY_FORM: TrophyForm = {
  name: '', year: String(new Date().getFullYear()), competition: '', description: '', imagePath: '', featured: false,
};

export function trophyRecordToForm(trophy: TrophyRecord): TrophyForm {
  return {
    name: trophy.name ?? '', year: String(trophy.year ?? new Date().getFullYear()), competition: trophy.competition ?? '',
    description: trophy.description ?? '', imagePath: trophy.imagePath ?? '', featured: Boolean(trophy.featured),
  };
}

export function trophyBodyFromForm(form: TrophyForm) {
  return {
    name: form.name.trim(), year: Number(form.year), competition: form.competition.trim() || null,
    description: form.description.trim() || null, imagePath: form.imagePath.trim() || null, featured: form.featured,
  };
}

export function isValidTrophyYear(value: string): boolean {
  const year = Number(value);
  return Number.isInteger(year) && year >= 1850 && year <= 2200;
}
