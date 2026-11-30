export type UserAdminTab = 'users' | 'roles';
export const SYSTEM_ROLE_NAMES = new Set(['Administrator', 'Moderator', 'Writer', 'Komentator', 'Redar', 'Član']);

export type PermissionLike = {
  id: string;
  key: string;
  description?: string | null;
};

export type PermissionDomainGroup<T extends PermissionLike = PermissionLike> = {
  id: string;
  label: string;
  description: string;
  permissions: T[];
};

type DomainRule = {
  id: string;
  label: string;
  description: string;
  prefixes: readonly string[];
};

export const PERMISSION_DOMAIN_RULES: readonly DomainRule[] = [
  {
    id: 'system',
    label: 'Sistem i pristup',
    description: 'Korisnici, uloge, postavke, kontrolna tabla, audit i Android izdanja',
    prefixes: ['dashboard.', 'users.', 'rbac.', 'settings.', 'audit.', 'app-releases.'],
  },
  {
    id: 'editorial',
    label: 'Redakcija i CMS',
    description: 'Vijesti, galerije, CMS stranice i medijska biblioteka',
    prefixes: ['news.', 'gallery.', 'cms.', 'media.'],
  },
  {
    id: 'club',
    label: 'Klub i naslijeđe',
    description: 'Klubovi, igrači, sponzori, trofeji, historija, Kuća slavnih i muzej',
    prefixes: ['clubs.', 'players.', 'sponsors.', 'trophies.', 'club-timeline.', 'hall-of-fame.', 'museum.'],
  },
  {
    id: 'competitions',
    label: 'Takmičenja i Live',
    description: 'Takmičenja, utakmice, statistike i live konzola',
    prefixes: ['competitions.', 'matches.', 'statistics.', 'live.'],
  },
  {
    id: 'commerce',
    label: 'Monetizacija i ulaz',
    description: 'Članstvo, ulaznice, skeniranje na ulazu, finansije i shop',
    prefixes: ['membership.', 'ticketing.', 'admissions.', 'finance.', 'shop.'],
  },
  {
    id: 'communications',
    label: 'Komunikacije i analitika',
    description: 'Kontakt poruke, newsletter kampanje i analitika posjeta',
    prefixes: ['contact.', 'newsletter.', 'analytics.'],
  },
] as const;

export function groupPermissionsByDomain<T extends PermissionLike>(
  permissions: readonly T[],
): PermissionDomainGroup<T>[] {
  const buckets = new Map<string, PermissionDomainGroup<T>>();
  for (const rule of PERMISSION_DOMAIN_RULES) {
    buckets.set(rule.id, {
      id: rule.id,
      label: rule.label,
      description: rule.description,
      permissions: [],
    });
  }
  const other: PermissionDomainGroup<T> = {
    id: 'other',
    label: 'Ostale dozvole',
    description: 'Dodatne sistemske dozvole',
    permissions: [],
  };

  for (const perm of permissions) {
    const matched = PERMISSION_DOMAIN_RULES.find((rule) =>
      rule.prefixes.some((prefix) => perm.key.startsWith(prefix)),
    );
    if (matched) {
      buckets.get(matched.id)!.permissions.push(perm);
    } else {
      other.permissions.push(perm);
    }
  }

  const ordered = [...buckets.values()].filter((g) => g.permissions.length > 0);
  if (other.permissions.length > 0) ordered.push(other);
  return ordered;
}

export function visibleUserAdminTabs(permissions: string[] | undefined): UserAdminTab[] {
  const tabs: UserAdminTab[] = [];
  if (permissions?.includes('users.read')) tabs.push('users');
  if (permissions?.includes('rbac.read')) tabs.push('roles');
  return tabs;
}

export function userAdminTabFor(permissions: string[] | undefined, requested: string | null): UserAdminTab | null {
  const tabs = visibleUserAdminTabs(permissions);
  if (requested === 'roles' && tabs.includes('roles')) return 'roles';
  if (requested === 'users' && tabs.includes('users')) return 'users';
  return tabs[0] ?? null;
}
