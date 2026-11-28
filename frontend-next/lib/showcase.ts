export type ShowcaseBadge = 'ready' | 'in_progress' | 'after_launch' | 'web_only';
export type ShowcaseSurface = 'web' | 'admin' | 'mobile';

export interface ShowcaseModule {
  id: string;
  title: string;
  percent: number;
  badge: ShowcaseBadge;
  surfaces: ShowcaseSurface[];
  summary: string;
}

export interface ShowcaseSection {
  id: string;
  title: string;
  body: string;
  bullets?: string[];
  moduleIds?: string[];
}

export interface ShowcaseRole {
  id: string;
  title: string;
  who: string;
  tasks: string[];
  home: string[];
}

export interface ShowcaseClub {
  name: string;
  tagline: string;
  crestUrl: string;
  email: string;
  phone: string;
  address: string;
  launchNote: string;
}

export interface ShowcasePayload {
  modeOn: boolean;
  overallPercent: number;
  club: ShowcaseClub;
  modules: ShowcaseModule[];
  sections: ShowcaseSection[];
  roles: ShowcaseRole[];
}

export function clampPercent(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0;
}

export function showcaseBadgeLabel(badge: ShowcaseBadge): string {
  return ({ ready: 'Spremno', in_progress: 'U toku', after_launch: 'Poslije lansiranja', web_only: 'Web admin' })[badge];
}
