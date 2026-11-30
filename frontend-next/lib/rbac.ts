export type AdminRoleProfile =
  | 'Administrator'
  | 'Moderator'
  | 'Writer'
  | 'Komentator'
  | 'Redar'
  | 'Član';

export type RbacUser = {
  id: string;
  email: string;
  permissions: readonly string[];
};

export type RouteRuleLike = {
  path: string;
  permissions: readonly string[];
  staffOnly?: boolean;
  featureFlag?: 'premium';
};

export type NavItemLike = {
  to: string;
  label: string;
  perms: readonly string[];
  external?: boolean;
  featureFlag?: 'premium';
};

export type NavGroupLike<T extends NavItemLike = NavItemLike> = {
  label: string;
  items: T[];
};

export type CommandPaletteItem = {
  to: string;
  label: string;
  group: string;
  keywords: string;
  external?: boolean;
};

/**
 * Exact client-side capability map matching backend @RequirePermissions / @RequireAnyPermission.
 * Every key listed here exists verbatim in backend/src/common/constants/permissions.ts.
 * UI hides controls using these keys; backend PermissionsGuard remains the sole authority.
 */
export const ADMIN_ACTION_PERMISSIONS = {
  'dashboard.view': ['dashboard.read'],
  'analytics.view': ['analytics.read'],
  'audit.view': ['audit.read'],
  'finance.view': ['finance.read'],
  'users.read': ['users.read'],
  'users.create': ['users.create'],
  'users.update': ['users.update'],
  'users.delete': ['users.delete'],
  'rbac.read': ['rbac.read'],
  'rbac.update': ['rbac.update'],
  'settings.read': ['settings.read'],
  'settings.update': ['settings.update'],
  'emailLog.read': ['settings.read'],
  'news.write': ['news.manage'],
  'news.submit': ['news.submit'],
  'news.publish': ['news.approve'],
  'gallery.write': ['gallery.manage'],
  'gallery.publish': ['gallery.approve'],
  'media.read': ['media.read', 'media.manage'],
  'media.upload': ['media.upload', 'media.manage'],
  'media.delete': ['media.manage'],
  'cms.manage': ['cms.manage'],
  'contact.read': ['contact.read'],
  'newsletter.read': ['newsletter.read'],
  'newsletter.send': ['newsletter.manage'],
  'sponsors.manage': ['sponsors.manage'],
  'trophies.manage': ['trophies.manage'],
  'timeline.manage': ['club-timeline.manage'],
  'hof.manage': ['hall-of-fame.manage'],
  'museum.manage': ['museum.manage'],
  'clubs.manage': ['clubs.manage'],
  'players.manage': ['players.manage'],
  'competitions.write': ['competitions.manage'],
  'matches.write': ['matches.manage'],
  'statistics.manage': ['statistics.manage'],
  'live.console': ['live.manage'],
  'live.approve': ['live.approve'],
  'ticketing.manage': ['ticketing.manage'],
  'tickets.scan': ['admissions.scan', 'ticketing.manage'],
  'membership.manage': ['membership.manage'],
  'shop.manage': ['shop.manage'],
  'appReleases.manage': ['app-releases.manage'],
} as const satisfies Record<string, readonly string[]>;

export type AdminActionKey = keyof typeof ADMIN_ACTION_PERMISSIONS;

const STAFF_PERMISSIONS = new Set<string>(
  Object.values(ADMIN_ACTION_PERMISSIONS).flat(),
);

export function hasAnyStaffPermission(permissions: readonly string[] | undefined | null): boolean {
  if (!permissions || permissions.length === 0) return false;
  return permissions.some((p) => STAFF_PERMISSIONS.has(p));
}

/**
 * Returns true ONLY when the user's actual runtime permissions consist exclusively of
 * `admissions.scan` (no other staff capabilities). If an Administrator extends a role
 * via RoleEditor (e.g. adds `news.manage` or `ticketing.manage`), full sidebar chrome is shown.
 */
export function isExclusiveGateScanner(permissions: readonly string[] | undefined | null): boolean {
  if (!permissions || permissions.length === 0) return false;
  const staffPerms = permissions.filter((p) => STAFF_PERMISSIONS.has(p));
  return staffPerms.length > 0 && staffPerms.every((p) => p === 'admissions.scan');
}

export function canPerformAdminAction(
  permissions: readonly string[] | undefined | null,
  action: AdminActionKey,
): boolean {
  if (!permissions || permissions.length === 0) return false;
  const required = ADMIN_ACTION_PERMISSIONS[action];
  return required.some((perm) => permissions.includes(perm));
}

/**
 * Derives the display role profile purely from existing backend permission keys
 * (no new roles or permissions). Never use this for authorization checks —
 * always check exact backend permission keys.
 */
export function resolveAdminRoleProfile(
  permissions: readonly string[] | undefined | null,
): AdminRoleProfile {
  if (!hasAnyStaffPermission(permissions)) return 'Član';
  const perms = permissions ?? [];
  const has = (key: string) => perms.includes(key);

  if (
    has('users.read') ||
    has('rbac.read') ||
    has('settings.read') ||
    has('audit.read') ||
    has('finance.read')
  ) {
    return 'Administrator';
  }
  if (has('dashboard.read') || has('news.approve') || has('gallery.approve') || has('live.approve')) {
    return 'Moderator';
  }
  if (has('live.manage') || has('matches.manage')) {
    return 'Komentator';
  }
  if (has('news.manage') || has('news.submit') || has('gallery.manage') || has('media.upload')) {
    return 'Writer';
  }
  if (has('admissions.scan')) {
    return 'Redar';
  }
  return 'Moderator';
}

export function computeRoleFallbackPath(permissions: readonly string[]): string {
  if (!hasAnyStaffPermission(permissions)) return '/moj-racun';
  const has = (key: string) => permissions.includes(key);
  if (has('dashboard.read')) return '/admin';
  if (has('live.manage') || has('live.approve')) return '/admin/live';
  if (has('admissions.scan')) return '/admin/scan';
  if (has('news.manage') || has('news.submit') || has('news.approve')) return '/admin/vijesti';
  if (has('gallery.manage') || has('gallery.approve')) return '/admin/galerija';
  if (has('media.read') || has('media.upload') || has('media.manage')) return '/admin/mediji';
  if (has('ticketing.manage')) return '/admin/ulaznice-admin';
  if (has('membership.manage')) return '/admin/clanstvo-admin';
  if (has('finance.read')) return '/admin/finance';
  if (has('analytics.read')) return '/admin/analitika';
  if (has('audit.read')) return '/admin/audit';
  if (has('settings.read')) return '/admin/postavke';
  if (has('users.read') || has('rbac.read')) return '/admin/korisnici';
  return '/admin/profil';
}

export type AdminAccessDecision =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'unauthenticated'; redirectTo: string }
  | { status: 'member-denied'; redirectTo: string }
  | {
      status: 'forbidden';
      reason: 'unmapped' | 'missing-permission' | 'feature-disabled';
      redirectTo: string;
    }
  | {
      status: 'allowed';
      profile: AdminRoleProfile;
      landingPath: string;
    };

/**
 * Strictly fail-closed admin route access evaluator:
 * 1. Auth loading -> loading (never render protected UI)
 * 2. Auth fetch/server error -> error (fail-closed, never assume access)
 * 3. No authenticated user -> unauthenticated (/prijava?next=...)
 * 4. 0 staff permissions (Član) -> member-denied (blocked from ALL /admin/* routes)
 * 5. Unmapped /admin/* route -> forbidden (reason: 'unmapped', fail-closed)
 * 6. Disabled feature flag -> forbidden (reason: 'feature-disabled')
 * 7. Missing required permission -> forbidden (reason: 'missing-permission')
 * 8. Otherwise -> allowed
 */
export function evaluateAdminAccess(input: {
  user: RbacUser | null;
  authError: string | null;
  isLoading: boolean;
  pathname: string;
  rule: RouteRuleLike | undefined;
  premiumEnabled: boolean;
}): AdminAccessDecision {
  if (input.isLoading) {
    return { status: 'loading' };
  }
  if (input.authError) {
    return { status: 'error', message: input.authError };
  }
  if (!input.user) {
    return {
      status: 'unauthenticated',
      redirectTo: `/prijava?next=${encodeURIComponent(input.pathname || '/admin')}`,
    };
  }
  if (!hasAnyStaffPermission(input.user.permissions)) {
    return { status: 'member-denied', redirectTo: '/moj-racun' };
  }

  const fallback = computeRoleFallbackPath(input.user.permissions);

  if (!input.rule) {
    return { status: 'forbidden', reason: 'unmapped', redirectTo: fallback };
  }
  if (input.rule.featureFlag === 'premium' && !input.premiumEnabled) {
    return { status: 'forbidden', reason: 'feature-disabled', redirectTo: fallback };
  }
  if (
    input.rule.permissions.length > 0 &&
    !input.rule.permissions.some((perm) => input.user!.permissions.includes(perm))
  ) {
    return { status: 'forbidden', reason: 'missing-permission', redirectTo: fallback };
  }

  return {
    status: 'allowed',
    profile: resolveAdminRoleProfile(input.user.permissions),
    landingPath: fallback,
  };
}

export function filterNavGroupsForPermissions<T extends NavItemLike>(
  groups: readonly NavGroupLike<T>[],
  permissions: readonly string[] | undefined | null,
  options: { premiumEnabled: boolean; allowedRoutes?: ReadonlySet<string> },
): NavGroupLike<T>[] {
  if (!hasAnyStaffPermission(permissions)) return [];
  const perms = permissions ?? [];

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (options.allowedRoutes && !item.external && !options.allowedRoutes.has(item.to)) {
          return false;
        }
        if (item.featureFlag === 'premium' && !options.premiumEnabled) {
          return false;
        }
        if (item.perms.length === 0) return true;
        return item.perms.some((perm) => perms.includes(perm));
      }),
    }))
    .filter((group) => group.items.length > 0);
}

export function buildCommandPaletteItems<T extends NavItemLike>(
  groups: readonly NavGroupLike<T>[],
  permissions: readonly string[] | undefined | null,
  options: { premiumEnabled: boolean; allowedRoutes?: ReadonlySet<string> },
): CommandPaletteItem[] {
  const visible = filterNavGroupsForPermissions(groups, permissions, options);
  return visible.flatMap((group) =>
    group.items.map((item) => ({
      to: item.to,
      label: item.label,
      group: group.label,
      keywords: `${item.label} ${group.label} ${item.to}`.toLowerCase(),
      external: item.external,
    })),
  );
}

export function filterCommandPaletteItems(
  items: readonly CommandPaletteItem[],
  query: string,
): CommandPaletteItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...items];
  return items.filter((item) => item.keywords.includes(normalized));
}

export function shouldRevalidateSessionOnStatus(
  httpStatus: number | undefined | null,
): 'logout' | 'refresh-me' | 'none' {
  if (httpStatus === 401) return 'logout';
  if (httpStatus === 403) return 'refresh-me';
  return 'none';
}

export function extractHttpStatusFromError(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  if ('status' in error && typeof (error as { status: unknown }).status === 'number') {
    return (error as { status: number }).status;
  }
  const msg = 'message' in error && typeof (error as { message: unknown }).message === 'string'
    ? (error as { message: string }).message
    : '';
  if (/\b401\b|Unauthorized|Neautorizovan|Sesija je istekla/i.test(msg)) return 401;
  if (/\b403\b|Forbidden|Nedovoljna dozvola|Nemate dozvolu/i.test(msg)) return 403;
  return null;
}
