export type PublicNavItem = {
  href: string;
  label: string;
  external?: boolean;
};

export type CmsMenuItem = {
  id?: string;
  label: string | { bs?: string; en?: string };
  label_bs?: string;
  label_en?: string;
  labelBs?: string;
  labelEn?: string;
  enabled?: boolean;
  path?: string | null;
  externalUrl?: string | null;
  page?: { slug?: string | null } | null;
};

const FALLBACK_NAV: Record<'bs' | 'en', PublicNavItem[]> = {
  bs: [
    { href: '/', label: 'Početna' },
    { href: '/o-klubu', label: 'O klubu' },
    { href: '/vijesti', label: 'Vijesti' },
    { href: '/galerija', label: 'Galerija' },
    { href: '/tim', label: 'Tim' },
    { href: '/liga', label: 'Liga' },
    { href: '/sponzori', label: 'Sponzori' },
    { href: '/trofeji', label: 'Trofeji' },
    { href: '/kontakt', label: 'Kontakt' },
  ],
  en: [
    { href: '/', label: 'Home' },
    { href: '/o-klubu', label: 'About' },
    { href: '/vijesti', label: 'News' },
    { href: '/galerija', label: 'Gallery' },
    { href: '/tim', label: 'Team' },
    { href: '/liga', label: 'League' },
    { href: '/sponzori', label: 'Sponsors' },
    { href: '/trofeji', label: 'Trophies' },
    { href: '/kontakt', label: 'Contact' },
  ],
};

const CMS_WIDGET_MODULES: Record<string, string> = {
  'news-feed': 'modules.news',
  gallery: 'modules.gallery',
  sponsors: 'modules.sponsors',
  'next-match': 'modules.competitions',
  'last-result': 'modules.competitions',
  'league-table': 'modules.competitions',
  'featured-players': 'modules.clubs',
  'membership-cta': 'feature.membership',
  'tickets-cta': 'modules.ticketing',
  trophies: 'modules.trophies',
  newsletter: 'modules.newsletter',
};

const ROUTE_MODULES: [string, string][] = [
  ['/vijesti', 'modules.news'],
  ['/galerija', 'modules.gallery'],
  ['/o-klubu/kuca-slavnih', 'modules.hallOfFame'],
  ['/o-klubu', 'modules.timeline'],
  ['/tim', 'modules.clubs'],
  ['/klub', 'modules.clubs'],
  ['/igrac', 'modules.clubs'],
  ['/liga', 'modules.competitions'],
  ['/utakmice', 'modules.competitions'],
  ['/sponzori', 'modules.sponsors'],
  ['/trofeji', 'modules.trophies'],
  ['/muzej', 'modules.museum'],
  ['/ulaznice', 'modules.ticketing'],
  ['/clanstvo', 'feature.membership'],
  ['/kontakt', 'modules.contact'],
  ['/p', 'modules.cms'],
  ['/live', 'feature.live'],
];

export function resolvePublicModule(path: string): string | null {
  const normalized = path.split(/[?#]/, 1)[0] || '/';
  const match = ROUTE_MODULES
    .filter(([prefix]) => normalized === prefix || normalized.startsWith(`${prefix}/`))
    .sort(([a], [b]) => b.length - a.length)[0];
  return match?.[1] ?? null;
}

export function isPublicModuleEnabled(flags: Record<string, string> | null | undefined, path: string): boolean {
  const moduleKey = resolvePublicModule(path);
  return !moduleKey || flags?.[moduleKey] !== 'false';
}

export function isCmsWidgetEnabled(flags: Record<string, string> | null | undefined, widgetType: string): boolean {
  const moduleKey = CMS_WIDGET_MODULES[widgetType];
  return !moduleKey || flags?.[moduleKey] !== 'false';
}

export function shouldUsePublicShell(pathname: string): boolean {
  return !pathname.startsWith('/admin') && pathname !== '/prijava' && pathname !== '/platforma';
}

export function hasPublicStaffAccess(permissions?: readonly string[] | null): boolean {
  return (permissions?.length ?? 0) > 0;
}

export function cmsMenuHref(item: CmsMenuItem): string {
  if (item.externalUrl) return item.externalUrl;
  if (item.path) return item.path;
  if (item.page?.slug) return item.page.slug === 'home' ? '/' : `/p/${item.page.slug}`;
  return '/';
}

export function buildPublicNav(
  menu: CmsMenuItem[] | null | undefined,
  flags?: Record<string, string> | null,
  language: 'bs' | 'en' = 'bs',
): PublicNavItem[] {
  const source = menu?.length
    ? menu.filter((item) => item.enabled !== false).map((item) => {
      const translation = language === 'en'
        ? item.label_en ?? item.labelEn
        : item.label_bs ?? item.labelBs;
      const label = typeof translation === 'string'
        ? translation
        : typeof item.label === 'string'
          ? item.label
          : item.label[language] ?? item.label[language === 'en' ? 'bs' : 'en'] ?? item.id ?? 'Menu';
      return {
        href: cmsMenuHref(item),
        label,
        external: Boolean(item.externalUrl),
      };
    })
    : FALLBACK_NAV[language];
  // Vite matches the first route prefix, not the longest one. In particular,
  // /o-klubu precedes /o-klubu/kuca-slavnih in the original list.
  return source.filter((item) => {
    if (item.href.startsWith('http')) return true;
    const routes = [...ROUTE_MODULES];
    const hallIndex = routes.findIndex(([prefix]) => prefix === '/o-klubu/kuca-slavnih');
    const [hall] = routes.splice(hallIndex, 1);
    routes.splice(routes.findIndex(([prefix]) => prefix === '/o-klubu') + 1, 0, hall);
    const moduleKey = routes.find(([prefix]) => item.href === prefix || item.href.startsWith(`${prefix}/`))?.[1];
    return !moduleKey || flags?.[moduleKey] !== 'false';
  });
}
