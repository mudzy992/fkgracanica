export type JsonLd = Record<string, unknown>;

export const SITEMAP_STATIC_PUBLIC_PATHS = [
  '',
  '/o-klubu',
  '/o-klubu/kuca-slavnih',
  '/vijesti',
  '/galerija',
  '/tim',
  '/liga',
  '/kontakt',
  '/sponzori',
  '/trofeji',
  '/muzej',
  '/clanstvo',
  '/ulaznice',
  '/aplikacija',
] as const;

export function toAbsoluteSiteUrl(siteUrl: string, path: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  if (!path || path === '/') return `${base}/`;
  if (/^https?:\/\//i.test(path)) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function buildSportsOrganizationLd(input: {
  name: string;
  siteUrl: string;
  crestUrl?: string | null;
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'SportsOrganization',
    name: input.name,
    url: toAbsoluteSiteUrl(input.siteUrl, '/'),
    ...(input.crestUrl ? { logo: toAbsoluteSiteUrl(input.siteUrl, input.crestUrl) } : {}),
  };
}

export function buildArticleLd(input: {
  headline: string;
  description?: string | null;
  path: string;
  siteUrl: string;
  image?: string | null;
  datePublished?: string | null;
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.headline,
    ...(input.description ? { description: input.description } : {}),
    url: toAbsoluteSiteUrl(input.siteUrl, input.path),
    ...(input.image ? { image: toAbsoluteSiteUrl(input.siteUrl, input.image) } : {}),
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
  };
}

/** Escape characters that could break out of <script type="application/ld+json">. */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
