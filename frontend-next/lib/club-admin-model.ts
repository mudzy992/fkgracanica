export type ClubRecord = { id: string; name: string; slug?: string; shortName?: string | null; city?: string | null; description?: string | null; crestPath?: string | null; logoPath?: string | null; isOwnClub?: boolean; formationDef?: number; formationMid?: number; formationFwd?: number; _count?: { players: number } };
export type ClubForm = { name: string; shortName: string; city: string; description: string; crestPath: string; isOwnClub: boolean };
export const EMPTY_CLUB_FORM: ClubForm = { name: '', shortName: '', city: '', description: '', crestPath: '', isOwnClub: false };
export type PlayerForm = { firstName: string; lastName: string; position: string; number: string; photoPath: string; bio: string; isActive: boolean };
export const EMPTY_PLAYER_FORM: PlayerForm = { firstName: '', lastName: '', position: 'MID', number: '', photoPath: '', bio: '', isActive: true };

export function clubRecordToForm(club: ClubRecord): ClubForm {
  return { name: club.name ?? '', shortName: club.shortName ?? '', city: club.city ?? '', description: club.description ?? '', crestPath: club.crestPath ?? club.logoPath ?? '', isOwnClub: !!club.isOwnClub };
}
export function clubBodyFromForm(form: ClubForm) {
  return { name: form.name.trim(), shortName: form.shortName.trim() || null, city: form.city.trim() || null, description: form.description.trim() || null, crestPath: form.crestPath.trim() || null, isOwnClub: form.isOwnClub };
}
export function playerBodyFromForm(form: PlayerForm, clubId: string) {
  return { firstName: form.firstName.trim(), lastName: form.lastName.trim(), clubId, position: form.position, number: form.number ? Number(form.number) : null, photoPath: form.photoPath.trim() || null, bio: form.bio.trim() || null, isActive: form.isActive };
}
export function isValidFormation(def: string, mid: string, fwd: string): boolean {
  const counts = [def, mid, fwd].map(Number);
  return counts.every((count) => Number.isInteger(count) && count >= 1) && counts.reduce((sum, count) => sum + count, 0) === 10;
}
export function isValidShirtNumber(value: string): boolean {
  if (!value) return true;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 99;
}
