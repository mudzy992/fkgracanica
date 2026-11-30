export type AdminNavLeaf = {
  to: string;
  label: string;
  perms: string[];
  external?: boolean;
  featureFlag?: 'premium';
};
export type AdminNavGroup = { label: string; items: AdminNavLeaf[] };

export function isAdminNavItemVisible(
  item: AdminNavLeaf,
  options: { premiumEnabled: boolean },
): boolean {
  if (!NEXT_ADMIN_ROUTES.has(item.to)) return false;
  if (item.featureFlag === 'premium' && !options.premiumEnabled) return false;
  return true;
}

// Never expose a navigation link until its destination is implemented in the
// Next app. Remove this allowlist as each audited route is migrated.
export const NEXT_ADMIN_ROUTES = new Set([
  '/admin',
  '/admin/stanje',
  '/admin/analitika',
  '/admin/mediji',
  '/admin/cms',
  '/admin/vijesti',
  '/admin/galerija',
  '/admin/komunikacije',
  '/admin/sponzori',
  '/admin/trofeji',
  '/admin/timeline',
  '/admin/naslijede',
  '/admin/klub',
  '/admin/takmicenja',
  '/admin/live',
  '/admin/finance',
  '/admin/clanstvo-admin',
  '/admin/ulaznice-admin',
  '/admin/scan',
  '/admin/audit',
  '/admin/notifications',
  '/admin/app-releases',
  '/admin/postavke',
  '/admin/korisnici',
  '/admin/shop',
  '/admin/profil',
]);

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: 'Pregled',
    items: [
      { to: '/admin', label: 'Kontrolna tabla', perms: ['dashboard.read', 'news.manage', 'gallery.manage', 'live.manage', 'news.approve', 'gallery.approve', 'live.approve'] },
      { to: '/admin/stanje', label: 'Stanje platforme', perms: ['dashboard.read'] },
      { to: '/admin/analitika', label: 'Analitika', perms: ['analytics.read'] },
      { to: '/', label: 'Javni sajt', perms: ['dashboard.read'], external: true },
    ],
  },
  {
    label: 'Sadržaj',
    items: [
      { to: '/admin/cms', label: 'CMS', perms: ['cms.manage'] },
      { to: '/admin/mediji', label: 'Mediji', perms: ['media.read', 'media.manage', 'media.upload'] },
      { to: '/admin/vijesti', label: 'Vijesti', perms: ['news.manage', 'news.submit', 'news.approve'] },
      { to: '/admin/galerija', label: 'Galerija', perms: ['gallery.manage', 'gallery.approve'] },
      { to: '/admin/komunikacije', label: 'Komunikacije', perms: ['contact.read', 'newsletter.read'] },
    ],
  },
  {
    label: 'Klub',
    items: [
      { to: '/admin/timeline', label: 'Historija', perms: ['club-timeline.manage'] },
      { to: '/admin/klub', label: 'Klub i sastav', perms: ['clubs.manage', 'players.manage'] },
      { to: '/admin/sponzori', label: 'Sponzori', perms: ['sponsors.manage'] },
      { to: '/admin/trofeji', label: 'Trofeji', perms: ['trophies.manage'] },
      { to: '/admin/naslijede', label: 'Naslijeđe', perms: ['hall-of-fame.manage', 'museum.manage'] },
    ],
  },
  {
    label: 'Takmičenja',
    items: [
      { to: '/admin/takmicenja', label: 'Takmičenja', perms: ['competitions.manage', 'matches.manage'] },
      { to: '/admin/live', label: 'Live na čekanju', perms: ['live.approve', 'live.manage'] },
    ],
  },
  {
    label: 'Monetizacija',
    items: [
      { to: '/admin/finance', label: 'Finansije', perms: ['finance.read'] },
      { to: '/admin/clanstvo-admin', label: 'Članstvo', perms: ['membership.manage'] },
      { to: '/admin/ulaznice-admin', label: 'Ulaznice', perms: ['ticketing.manage'] },
      { to: '/admin/shop', label: 'Shop', perms: ['shop.manage'], featureFlag: 'premium' },
      { to: '/admin/loyalty', label: 'Loyalty', perms: ['shop.manage'], featureFlag: 'premium' },
    ],
  },
  {
    label: 'Ulaz',
    items: [{ to: '/admin/scan', label: 'Skeniranje', perms: ['admissions.scan', 'ticketing.manage'] }],
  },
  {
    label: 'Sistem',
    items: [
      { to: '/admin/postavke', label: 'Postavke', perms: ['settings.read'] },
      { to: '/admin/korisnici', label: 'Korisnici i role', perms: ['users.read', 'rbac.read'] },
      { to: '/admin/app-releases', label: 'Android izdanja', perms: ['app-releases.manage'] },
      { to: '/admin/audit', label: 'Audit', perms: ['audit.read'] },
      { to: '/admin/notifications', label: 'Obavještenja', perms: ['dashboard.read'] },
    ],
  },
  {
    label: 'Račun',
    items: [{ to: '/admin/profil', label: 'Moj profil', perms: [] }],
  },
];
