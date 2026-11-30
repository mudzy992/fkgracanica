const STAFF_LANDING_RULES: ReadonlyArray<{ perm: string; path: string }> = [
  { perm: 'dashboard.read', path: '/admin' },
  { perm: 'news.approve', path: '/admin' },
  { perm: 'news.manage', path: '/admin' },
  { perm: 'news.submit', path: '/admin' },
  { perm: 'live.manage', path: '/admin' },
  { perm: 'matches.manage', path: '/admin' },
  { perm: 'admissions.scan', path: '/admin/scan' },
  { perm: 'ticketing.manage', path: '/admin/ulaznice-admin' },
  { perm: 'gallery.manage', path: '/admin/galerija' },
  { perm: 'media.read', path: '/admin/mediji' },
  { perm: 'media.upload', path: '/admin/mediji' },
  { perm: 'media.manage', path: '/admin/mediji' },
  { perm: 'membership.manage', path: '/admin/clanstvo-admin' },
  { perm: 'cms.manage', path: '/admin/cms' },
  { perm: 'users.read', path: '/admin/korisnici' },
  { perm: 'rbac.manage', path: '/admin/korisnici' },
  { perm: 'settings.read', path: '/admin/postavke' },
  { perm: 'audit.read', path: '/admin/audit' },
  { perm: 'finance.read', path: '/admin/finance' },
  { perm: 'analytics.read', path: '/admin/analitika' },
  { perm: 'newsletter.read', path: '/admin/komunikacije' },
  { perm: 'contact.read', path: '/admin/komunikacije' },
];

const REVEALABLE_TICKET_STATUSES = new Set(['PAID', 'PAID_AT_BOX_OFFICE', 'USED']);

/**
 * Q4 post-login destination resolver:
 * - Member (`Član`, 0 staff permissions) NEVER enters `/admin*` → lands on `/moj-racun`
 *   (while preserving intentional public return paths such as `/clanstvo` or `/ulaznice`).
 * - Staff users with default `next='/admin'` land directly on their role home
 *   (e.g. `Redar` → `/admin/scan`).
 */
export function resolvePostLoginDestination(
  permissions: readonly string[] | undefined,
  safeNext: string,
): string {
  const perms = permissions ?? [];
  const hasStaffAccess = perms.length > 0;

  if (!hasStaffAccess) {
    if (!safeNext || safeNext === '/admin' || safeNext.startsWith('/admin/')) {
      return '/moj-racun';
    }
    return safeNext;
  }

  if (safeNext && safeNext !== '/admin') {
    return safeNext;
  }

  const permSet = new Set(perms);
  for (const rule of STAFF_LANDING_RULES) {
    if (permSet.has(rule.perm)) return rule.path;
  }
  return '/admin';
}

/**
 * Ticket QR codes are ONLY rendered when the backend confirms a paid/valid ticket status.
 * Unpaid (`RESERVED`), `CANCELLED`, and `REFUNDED` tickets never reveal a scannable QR code.
 */
export function canRevealMemberTicketQr(status: string | undefined, qrCode: string | undefined): boolean {
  if (!status || !qrCode || !qrCode.trim()) return false;
  return REVEALABLE_TICKET_STATUSES.has(status);
}
