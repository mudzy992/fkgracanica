export type MediaVariant = 'thumb' | 'medium' | 'original';

function resolveVariantPath(path: string, variant: MediaVariant): string {
  if (variant === 'original') return path;
  if (!path.startsWith('originals/')) return path;
  const folder = variant === 'thumb' ? 'thumbs' : 'medium';
  return path.replace(/^originals\//, `${folder}/`).replace(/\.[^.]+$/, '.webp');
}

function getServerApiBase(): string {
  const raw =
    process.env.INTERNAL_API_URL ||
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:3000/api/v1';
  const base = raw.replace(/\/$/, '');
  return base.endsWith('/api/v1') ? base : `${base}/api/v1`;
}

/**
 * Browser requests go through the same-origin Next BFF so httpOnly session
 * cookies never need to be exposed to JavaScript. Server components talk to
 * the backend's private service URL directly.
 */
export function getApiUrl(): string {
  return typeof window === 'undefined' ? getServerApiBase() : '/api/backend';
}

export function mediaUrl(
  path?: string | null,
  variant: MediaVariant = 'original',
): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const normalized = resolveVariantPath(
    path.replace(/^\.\//, '').replace(/^uploads\//, ''),
    variant,
  );
  // Media files share the API's /api/v1/uploads/files path and use the same
  // cookie-aware BFF in browsers. Relative URLs also work across preview hosts.
  return `/api/backend/uploads/files/${normalized}`;
}
