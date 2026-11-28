export const SPONSOR_TIERS = ['GENERAL', 'GOLD', 'SILVER', 'BRONZE', 'PARTNER'] as const;
export type SponsorTier = (typeof SPONSOR_TIERS)[number];
export type SponsorRecord = { id: string; name: string; tier: SponsorTier; url?: string | null; logoPath?: string | null; sortOrder: number };
export type SponsorForm = { name: string; tier: SponsorTier; url: string; logoPath: string };
export const EMPTY_SPONSOR_FORM: SponsorForm = { name: '', tier: 'PARTNER', url: '', logoPath: '' };

export function sponsorRecordToForm(sponsor: SponsorRecord): SponsorForm {
  return { name: sponsor.name ?? '', tier: sponsor.tier ?? 'PARTNER', url: sponsor.url ?? '', logoPath: sponsor.logoPath ?? '' };
}

export function sponsorBodyFromForm(form: SponsorForm) {
  return { name: form.name.trim(), tier: form.tier, url: form.url.trim() || null, logoPath: form.logoPath.trim() || null };
}

export function moveSponsor(ids: string[], index: number, direction: -1 | 1): string[] {
  const next = index + direction;
  if (index < 0 || next < 0 || index >= ids.length || next >= ids.length) return ids;
  const moved = [...ids];
  [moved[index], moved[next]] = [moved[next], moved[index]];
  return moved;
}
