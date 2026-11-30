const UUIDV4_ORIGINAL_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|avif|gif)$/i;

export const IMMUTABLE_UPLOAD_CACHE_CONTROL = 'public, max-age=31536000, immutable';
export const REVALIDATING_UPLOAD_CACHE_CONTROL =
  'public, max-age=86400, stale-while-revalidate=604800';

export function isPublicUploadRead(method: string, path: string[]): boolean {
  return (
    (method === 'GET' || method === 'HEAD') &&
    path[0] === 'uploads' &&
    path[1] === 'files' &&
    path.length >= 3
  );
}

/**
 * F-DAT-002: Only immutable UUIDv4 filenames directly under `originals/` may
 * use 1-year `immutable` caching. Renditions (`thumbs/`, `medium/`), seeded
 * or non-UUID filenames, and other paths use 24h max-age + 7d SWR.
 */
export function isImmutableOriginalUpload(path: string[]): boolean {
  return (
    path.length === 4 &&
    path[0] === 'uploads' &&
    path[1] === 'files' &&
    path[2] === 'originals' &&
    UUIDV4_ORIGINAL_RE.test(path[3] ?? '')
  );
}

export function uploadCacheControlFor(
  method: string,
  path: string[],
  status: number,
): string {
  const cacheableStatus = (status >= 200 && status < 300) || status === 304;
  if (!cacheableStatus || !isPublicUploadRead(method, path)) return 'no-store';
  return isImmutableOriginalUpload(path)
    ? IMMUTABLE_UPLOAD_CACHE_CONTROL
    : REVALIDATING_UPLOAD_CACHE_CONTROL;
}
