const hasOneOf = (permissions: readonly string[], required: readonly string[]) =>
  required.some((permission) => permissions.includes(permission));

/** Select the most actionable landing route for a signed-in staff role. */
export function roleLanding(permissions: readonly string[]): string {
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
