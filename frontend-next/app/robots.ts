import type { MetadataRoute } from 'next';
import { getPublicEnv } from '@/lib/env';
import { getApiUrl } from '@/lib/media';
import { getDynamicClientIpHeaders } from '@/lib/bff-client-ip';
import { toAbsoluteSiteUrl } from '@/lib/seo-json-ld';

export const dynamic = 'force-dynamic';

async function isRobotsIndexEnabled(): Promise<boolean> {
  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}/settings/public`, { cache: 'no-store', headers: await getDynamicClientIpHeaders() });
  } catch {
    console.error('[public-data] endpoint=/settings/public status=network-error');
    return true;
  }
  if (!response.ok) {
    console.error(`[public-data] endpoint=/settings/public status=${response.status}`);
    if (response.status === 429) throw new Error('Public data unavailable: /settings/public');
    return true;
  }
  const settings = (await response.json()) as Record<string, unknown>;
  return settings?.['seo.robotsIndex'] !== 'false';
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
