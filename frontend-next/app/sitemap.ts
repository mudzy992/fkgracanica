import type { MetadataRoute } from 'next';
import { getPublicEnv } from '@/lib/env';
import { getApiUrl } from '@/lib/media';
import { getDynamicClientIpHeaders } from '@/lib/bff-client-ip';
import { SITEMAP_STATIC_PUBLIC_PATHS, toAbsoluteSiteUrl } from '@/lib/seo-json-ld';

export const dynamic = 'force-dynamic';

type SitemapRow = { id?: string; slug?: string; status?: string; updatedAt?: string; publishedAt?: string };

async function fetchJsonList(path: string): Promise<SitemapRow[]> {
  const endpoint = `/${path.split('?')[0]}`;
  let res: Response;
  try {
    res = await fetch(`${getApiUrl()}/${path}`, { cache: 'no-store', headers: await getDynamicClientIpHeaders() });
  } catch {
    console.error(`[public-data] endpoint=${endpoint} status=network-error`);
    return [];
  }
  if (!res.ok) {
    console.error(`[public-data] endpoint=${endpoint} status=${res.status}`);
    if (res.status === 429) throw new Error(`Public data unavailable: ${endpoint}`);
    return [];
  }
  try {
    const data: unknown = await res.json();
    if (Array.isArray(data)) return data as SitemapRow[];
    if (data && typeof data === 'object' && Array.isArray((data as { data?: unknown }).data)) {
      return (data as { data: SitemapRow[] }).data;
    }
    if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
      return (data as { items: SitemapRow[] }).items;
    }
  } catch { /* Fall back gracefully to static entries if backend is temporarily unreachable. */ }
  return [];
}

function toLastModified(row: SitemapRow, fallback: Date): Date {
  const raw = row.updatedAt || row.publishedAt;
  if (!raw) return fallback;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getPublicEnv().siteUrl;
  const now = new Date();

  const [news, galleries, players, cmsPages] = await Promise.all([
    fetchJsonList('news/published'),
    fetchJsonList('gallery?status=PUBLISHED'),
    fetchJsonList('players?activeOnly=true'),
    fetchJsonList('cms/pages'),
  ]);

  const entries: MetadataRoute.Sitemap = SITEMAP_STATIC_PUBLIC_PATHS.map((path) => ({
    url: toAbsoluteSiteUrl(siteUrl, path || '/'),
    lastModified: now,
    changeFrequency: path === '' || path === '/vijesti' || path === '/liga' ? 'daily' : 'monthly',
    priority: path === '' ? 1 : 0.7,
  }));

  for (const item of news) {
    if (!item.slug) continue;
    entries.push({
      url: toAbsoluteSiteUrl(siteUrl, `/vijesti/${encodeURIComponent(item.slug)}`),
      lastModified: toLastModified(item, now),
      changeFrequency: 'weekly',
      priority: 0.8,
    });
  }

  for (const item of galleries) {
    if (!item.slug) continue;
    entries.push({
      url: toAbsoluteSiteUrl(siteUrl, `/galerija/${encodeURIComponent(item.slug)}`),
      lastModified: toLastModified(item, now),
      changeFrequency: 'weekly',
      priority: 0.6,
    });
  }

  for (const item of players) {
    if (!item.id) continue;
    entries.push({
      url: toAbsoluteSiteUrl(siteUrl, `/igrac/${encodeURIComponent(item.id)}`),
      lastModified: toLastModified(item, now),
      changeFrequency: 'monthly',
      priority: 0.5,
    });
  }

  for (const page of cmsPages) {
    if (!page.slug || page.slug === 'home') continue;
    if (page.status && page.status !== 'PUBLISHED') continue;
    entries.push({
      url: toAbsoluteSiteUrl(siteUrl, `/p/${encodeURIComponent(page.slug)}`),
      lastModified: toLastModified(page, now),
      changeFrequency: 'monthly',
      priority: 0.6,
    });
  }

  return entries;
}
