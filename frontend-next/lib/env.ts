function normalizeHttpUrl(raw: string, label: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    throw new Error(`Invalid URL in ${label}`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol in ${label}`);
  }
  return parsed.toString().replace(/\/$/, '');
}

export type ServerEnv = {
  apiBaseUrl: string;
  siteUrl: string;
};

export type PublicEnv = {
  siteUrl: string;
  realtimeUrl?: string;
};

export function getServerEnv(env: Record<string, string | undefined> = process.env): ServerEnv {
  const rawApi =
    env.INTERNAL_API_URL ||
    env.API_URL ||
    env.NEXT_PUBLIC_API_URL ||
    'http://localhost:3000/api/v1';
  const normalized = normalizeHttpUrl(rawApi, 'INTERNAL_API_URL');
  const apiBaseUrl = normalized.endsWith('/api/v1') ? normalized : `${normalized}/api/v1`;

  const rawSite = env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';
  const siteUrl = normalizeHttpUrl(rawSite, 'NEXT_PUBLIC_SITE_URL');
  return { apiBaseUrl, siteUrl };
}

export function getPublicEnv(env: Record<string, string | undefined> = process.env): PublicEnv {
  const rawSite = env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';
  const siteUrl = normalizeHttpUrl(rawSite, 'NEXT_PUBLIC_SITE_URL');
  const rawRealtime = env.NEXT_PUBLIC_REALTIME_URL?.trim();
  const realtimeUrl = rawRealtime
    ? normalizeHttpUrl(rawRealtime, 'NEXT_PUBLIC_REALTIME_URL')
    : undefined;
  return { siteUrl, realtimeUrl };
}
