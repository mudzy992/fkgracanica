import type { MetadataRoute } from 'next';
import { getPublicEnv } from '@/lib/env';
import { getApiUrl } from '@/lib/media';
import { toAbsoluteSiteUrl } from '@/lib/seo-json-ld';

export const dynamic = 'force-dynamic';

async function isRobotsIndexEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${getApiUrl()}/settings/public`, { cache: 'no-store' });
    if (!res.ok) return true;
    const settings = (await res.json()) as Record<string, unknown>;
    return settings?.['seo.robotsIndex'] !== 'false';
  } catch {
    return true;
  }
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  const siteUrl = getPublicEnv().siteUrl;
  const allowIndex = await isRobotsIndexEnabled();

  if (!allowIndex) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    };
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/', '/prijava', '/placanje/', '/newsletter/unsubscribe'],
    },
    sitemap: toAbsoluteSiteUrl(siteUrl, '/sitemap.xml'),
  };
}
