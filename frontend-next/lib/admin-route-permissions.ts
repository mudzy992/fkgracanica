export type AdminRouteRule = {
  path: string;
  permissions: string[];
  /** When true, requires any staff permission (blocks 0-permission Član accounts). */
  staffOnly?: boolean;
  featureFlag?: 'premium';
};

// Client-side route guard rules mirror the backend PermissionsGuard decorators.
// Backend API authorization remains authoritative; this fail-closed map prevents
// unauthorized screens from rendering and guarantees unmapped /admin/* paths deny access.
export const ADMIN_ROUTE_RULES: AdminRouteRule[] = [
  { path: '/admin', permissions: [], staffOnly: true },
  { path: '/admin/stanje', permissions: ['dashboard.read'] },
  { path: '/admin/platform-status', permissions: ['dashboard.read'] },
  { path: '/admin/analitika', permissions: ['analytics.read'] },
  { path: '/admin/mediji', permissions: ['media.read', 'media.manage', 'media.upload'] },
  { path: '/admin/vijesti', permissions: ['news.manage', 'news.submit', 'news.approve'] },
  { path: '/admin/galerija', permissions: ['gallery.manage', 'gallery.approve'] },
  { path: '/admin/cms', permissions: ['cms.manage'] },
  { path: '/admin/komunikacije', permissions: ['contact.read', 'newsletter.read'] },
  { path: '/admin/sponzori', permissions: ['sponsors.manage'] },
  { path: '/admin/naslijede', permissions: ['hall-of-fame.manage', 'museum.manage'] },
  { path: '/admin/trofeji', permissions: ['trophies.manage'] },
  { path: '/admin/timeline', permissions: ['club-timeline.manage'] },
  { path: '/admin/live', permissions: ['live.manage', 'live.approve'] },
  { path: '/admin/finance', permissions: ['finance.read'] },
  { path: '/admin/clanstvo-admin', permissions: ['membership.manage'] },
  { path: '/admin/ulaznice-admin', permissions: ['ticketing.manage'] },
  { path: '/admin/scan', permissions: ['admissions.scan', 'ticketing.manage'] },
  { path: '/admin/audit', permissions: ['audit.read'] },
  { path: '/admin/notifications', permissions: [], staffOnly: true },
  { path: '/admin/app-releases', permissions: ['app-releases.manage'] },
  { path: '/admin/postavke', permissions: ['settings.read'] },
  { path: '/admin/korisnici', permissions: ['users.read', 'rbac.read'] },
  { path: '/admin/shop', permissions: ['shop.manage'], featureFlag: 'premium' },
  { path: '/admin/profil', permissions: [], staffOnly: true },
  { path: '/admin/klub', permissions: ['clubs.manage', 'players.manage'] },
  { path: '/admin/takmicenja', permissions: ['competitions.manage', 'matches.manage'] },
];

export function getAdminRouteRule(pathname: string): AdminRouteRule | undefined {
  const normalized = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const exact = ADMIN_ROUTE_RULES.find((rule) => rule.path === normalized);
  if (exact) return exact;
  if (normalized === '/admin/vijesti/novo' || /^\/admin\/vijesti\/[^/]+\/uredi$/.test(normalized)) {
    return { path: '/admin/vijesti/editor', permissions: ['news.manage'] };
  }
  if (normalized === '/admin/galerija/novo' || /^\/admin\/galerija\/[^/]+\/uredi$/.test(normalized)) {
    return { path: '/admin/galerija/editor', permissions: ['gallery.manage'] };
  }
  if (/^\/admin\/cms\/pages\/[^/]+$/.test(normalized)) {
    return { path: '/admin/cms/pages/[id]', permissions: ['cms.manage'] };
  }
  if (/^\/admin\/klub\/[^/]+$/.test(normalized)) {
    return { path: '/admin/klub/[id]', permissions: ['clubs.manage', 'players.manage'] };
  }
  if (/^\/admin\/sezone\/[^/]+(?:\/takmicenja\/[^/]+)?$/.test(normalized)) {
    return { path: '/admin/sezone/[id]', permissions: ['competitions.manage', 'matches.manage'] };
  }
  if (/^\/admin\/live\/[^/]+$/.test(normalized)) {
    return { path: '/admin/live/[id]', permissions: ['live.manage'] };
  }
  if (/^\/admin\/matches\/[^/]+\/report$/.test(normalized)) {
    return { path: '/admin/matches/[id]/report', permissions: ['live.manage'] };
  }
  return undefined;
}
