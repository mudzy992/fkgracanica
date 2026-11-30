const hasOneOf = (permissions: readonly string[], required: readonly string[]) =>
  required.some((permission) => permissions.includes(permission));

const STAFF_CHECK_PERMISSIONS = [
  'dashboard.read',
  'news.manage',
  'news.submit',
  'news.approve',
  'gallery.manage',
  'gallery.approve',
  'sponsors.manage',
  'trophies.manage',
  'club-timeline.manage',
  'contact.read',
  'newsletter.read',
  'newsletter.manage',
  'cms.manage',
  'media.read',
  'media.upload',
  'media.manage',
  'matches.manage',
  'statistics.manage',
  'live.approve',
  'live.manage',
  'hall-of-fame.manage',
  'museum.manage',
  'settings.read',
  'settings.update',
  'users.read',
  'users.create',
  'users.update',
  'users.delete',
  'rbac.read',
  'rbac.update',
  'audit.read',
  'analytics.read',
  'players.manage',
  'clubs.manage',
  'competitions.manage',
  'finance.read',
  'ticketing.manage',
  'admissions.scan',
  'membership.manage',
  'app-releases.manage',
  'shop.manage',
] as const;

/** Select the most actionable landing route for a signed-in user (staff or Član). */
export function roleLanding(permissions: readonly string[]): string {
  if (!hasOneOf(permissions, STAFF_CHECK_PERMISSIONS)) return '/moj-racun';
  if (permissions.includes('dashboard.read')) return '/admin';
  if (hasOneOf(permissions, ['live.manage', 'live.approve'])) return '/admin/live';
  if (hasOneOf(permissions, ['admissions.scan', 'ticketing.manage'])) return '/admin/scan';
  if (hasOneOf(permissions, ['news.approve', 'news.manage', 'news.submit'])) return '/admin/vijesti';
  if (hasOneOf(permissions, ['gallery.approve', 'gallery.manage'])) return '/admin/galerija';
  if (hasOneOf(permissions, ['media.read', 'media.manage', 'media.upload'])) return '/admin/mediji';
  if (permissions.includes('finance.read')) return '/admin/finance';
  if (permissions.includes('analytics.read')) return '/admin/analitika';
  if (permissions.includes('audit.read')) return '/admin/audit';
  if (permissions.includes('shop.manage')) return '/admin/shop';
  return '/admin/profil';
}
