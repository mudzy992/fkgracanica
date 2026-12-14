import { safePublicBodyPreview } from './public-diagnostic';
import { getApiUrl } from './media';
import { applyClientIpHeaders } from './bff-client-ip';

// Per Next process, bounded and URL-keyed. Only this anonymous GET helper uses
// it: no cookies, authorization or request-dependent data are forwarded.
const PUBLIC_CACHE_TTL_MS = 30_000;
const PUBLIC_CACHE_MAX_ENTRIES = 512;
// Deliberate allowlist: match scores, events, comments, lineups and new or
// unclassified endpoints must never inherit a 30-second cache by accident.
const CACHEABLE_PUBLIC_PATHS = new Set([
  '/settings/public', '/settings/module-flags', '/cms/menus/main',
  '/cms/pages/home', '/cms/pages/site', '/public/app-releases/android/latest',
  '/news/published', '/news-categories', '/gallery?status=PUBLISHED',
  '/museum', '/sponsors', '/trophies', '/club-timeline', '/hall-of-fame',
  '/seasons', '/clubs/own', '/public/showcase',
]);
type CacheEntry = { value: unknown; expiresAt: number };
const publicCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<{ value: unknown; cacheable: boolean }>>();

/** Only fixed endpoint labels; rejected bodies are reduced to a redacted schema preview. */
async function loadPublicData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T, allow404: boolean, allowEmptyBody = false, forwardClientIp = false): Promise<{ value: T | null; cacheable: boolean }> {
  let response: Response;
  try {
    let upstreamHeaders: Headers | undefined;
    if (forwardClientIp) {
      upstreamHeaders = new Headers();
      // Explicit opt-in only for already request-rendered routes: static/ISR
      // callers never invoke Next's dynamic headers() API.
      const { headers } = await import('next/headers');
      applyClientIpHeaders(upstreamHeaders, await headers());
    }
    response = await fetch(`${getApiUrl()}${path}`, { cache: 'no-store', headers: upstreamHeaders });
  } catch {
    console.error(`[public-data] endpoint=${endpoint} status=network-error`);
    throw new Error(`Public data unavailable: ${endpoint}`);
  }
  if (!response.ok) {
    console.error(`[public-data] endpoint=${endpoint} status=${response.status}`);
    if (allow404 && response.status === 404) return { value: null, cacheable: false };
    throw new Error(`Public data unavailable: ${endpoint}`);
  }
  if (allow404 && response.status === 204) return { value: null, cacheable: false };
  let value: unknown;
  let body = '';
  try {
    body = await response.text();
    if (allowEmptyBody && !body.trim()) return { value: null, cacheable: false };
    value = JSON.parse(body);
    if (allowEmptyBody && value === null) return { value: null, cacheable: false };
  } catch {
    console.error(`[public-data] endpoint=${endpoint} status=${response.status} parser=invalid-json body=${safePublicBodyPreview(body)}`);
    throw new Error(`Invalid public data: ${endpoint}`);
  }
  if (!validate(value)) {
    console.error(`[public-data] endpoint=${endpoint} status=${response.status} parser=invalid-shape body=${safePublicBodyPreview(body)}`);
    throw new Error(`Invalid public data: ${endpoint}`);
  }
  return { value, cacheable: true };
}

async function requestPublicData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T, allow404: boolean, allowEmptyBody = false, forwardClientIp = false): Promise<T | null> {
  if (!CACHEABLE_PUBLIC_PATHS.has(path)) {
    const result = await loadPublicData(path, endpoint, validate, allow404, allowEmptyBody, forwardClientIp);
    return result.value;
  }
  const key = `${getApiUrl()}${path}`;
  const existing = publicCache.get(key);
  if (existing && existing.expiresAt > Date.now() && validate(existing.value)) return existing.value;
  let pending = inFlight.get(key);
  if (!pending) {
    pending = loadPublicData(path, endpoint, validate, allow404, allowEmptyBody, forwardClientIp);
    inFlight.set(key, pending);
  }
  try {
    const result = await pending;
    if (result.cacheable && validate(result.value)) {
      publicCache.delete(key);
      publicCache.set(key, { value: result.value, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS });
      while (publicCache.size > PUBLIC_CACHE_MAX_ENTRIES) publicCache.delete(publicCache.keys().next().value as string);
      return result.value;
    }
    // 404 is an allowed absence, but never overwrites a previous good value.
    if (existing && validate(existing.value)) return existing.value;
    if (result.value === null && allow404) return null;
    throw new Error(`Invalid public data: ${endpoint}`);
  } catch (error) {
    // Preserve the last validated success on 429, other HTTP or network errors.
    if (existing && validate(existing.value)) return existing.value;
    throw error;
  } finally {
    if (inFlight.get(key) === pending) inFlight.delete(key);
  }
}

export async function publicData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T, forwardClientIp = false): Promise<T> {
  return (await requestPublicData(path, endpoint, validate, false, false, forwardClientIp)) as T;
}

export async function publicOptionalData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T, options?: { allowEmptyBody?: boolean; forwardClientIp?: boolean }): Promise<T | null> {
  return requestPublicData(path, endpoint, validate, true, options?.allowEmptyBody === true, options?.forwardClientIp === true);
}

export function isArrayEnvelope(value: unknown): value is unknown[] | { data: unknown[] | { items: unknown[] } } | { items: unknown[] } {
  return Array.isArray(value) || (!!value && typeof value === 'object' && (('items' in value && Array.isArray(value.items)) || ('data' in value && (Array.isArray(value.data) || (!!value.data && typeof value.data === 'object' && 'items' in value.data && Array.isArray(value.data.items))))));
}

export async function publicList<T>(path: string, endpoint: string, forwardClientIp = false): Promise<T[]> {
  const value = await publicData(path, endpoint, isArrayEnvelope, forwardClientIp);
  return (Array.isArray(value) ? value : 'items' in value ? value.items : Array.isArray(value.data) ? value.data : value.data.items) as T[];
}

// Only import these variants from routes already rendered per request.
export function dynamicPublicData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T): Promise<T> {
  return publicData(path, endpoint, validate, true);
}
export function dynamicPublicList<T>(path: string, endpoint: string): Promise<T[]> {
  return publicList(path, endpoint, true);
}
export function dynamicPublicOptionalData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T, options?: { allowEmptyBody?: boolean }): Promise<T | null> {
  return publicOptionalData(path, endpoint, validate, { ...options, forwardClientIp: true });
}
