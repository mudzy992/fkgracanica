export type AdminRouteRule = { path: string; permissions: string[] };

// Client-side route guard rules mirror the backend permission checks. API
// authorization remains authoritative; this map prevents protected screens
// from briefly rendering for users whose role cannot access them.
const ADMIN_ROUTE_RULES: AdminRouteRule[] = [
  { path: '/admin', permissions: [] },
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
  { path: '/admin/notifications', permissions: ['dashboard.read'] },
  { path: '/admin/app-releases', permissions: ['app-releases.manage'] },
  { path: '/admin/postavke', permissions: ['settings.read'] },
  { path: '/admin/korisnici', permissions: ['users.read', 'rbac.read'] },
  { path: '/admin/shop', permissions: ['shop.manage'] },
  { path: '/admin/profil', permissions: [] },
  { path: '/admin/klub', permissions: ['clubs.manage', 'players.manage'] },
  { path: '/admin/takmicenja', permissions: ['competitions.manage', 'matches.manage'] },
];

export function getAdminRouteRule(pathname: string): AdminRouteRule | undefined {
  const exact = ADMIN_ROUTE_RULES.find((rule) => rule.path === pathname);
  if (exact) return exact;
  if (pathname === '/admin/vijesti/novo' || /^\/admin\/vijesti\/[^/]+\/uredi$/.test(pathname)) {
    return { path: '/admin/vijesti/editor', permissions: ['news.manage'] };
  }
  if (pathname === '/admin/galerija/novo' || /^\/admin\/galerija\/[^/]+\/uredi$/.test(pathname)) {
    return { path: '/admin/galerija/editor', permissions: ['gallery.manage'] };
  }
  if (pathname.startsWith('/admin/cms/pages/')) {
    return { path: '/admin/cms/pages/[id]', permissions: ['cms.manage'] };
  }
  if (/^\/admin\/klub\/[^/]+$/.test(pathname)) {
    return { path: '/admin/klub/[id]', permissions: ['clubs.manage', 'players.manage'] };
  }
  if (/^\/admin\/sezone\/[^/]+(?:\/takmicenja\/[^/]+)?$/.test(pathname)) {
    return { path: '/admin/sezone/[id]', permissions: ['competitions.manage', 'matches.manage'] };
  }
  if (/^\/admin\/live\/[^/]+$/.test(pathname)) {
    return { path: '/admin/live/[id]', permissions: ['live.manage'] };
  }
  if (/^\/admin\/matches\/[^/]+\/report$/.test(pathname)) {
    return { path: '/admin/matches/[id]/report', permissions: ['live.manage'] };
  }
  return undefined;
}
