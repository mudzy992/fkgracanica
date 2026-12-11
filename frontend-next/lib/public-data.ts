import { getApiUrl } from './media';
import { applyClientIpHeaders } from './bff-client-ip';

/** Safe server diagnostics: only an explicit endpoint label and status, never URLs, query strings or response bodies. */
async function requestPublicData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T, allow404: boolean, allowEmptyBody = false, forwardClientIp = false): Promise<T | null> {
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
    if (allow404 && response.status === 404) return null;
    throw new Error(`Public data unavailable: ${endpoint}`);
  }
  if (allow404 && response.status === 204) return null;
  let value: unknown;
  try {
    if (allowEmptyBody) {
      const body = await response.text();
      if (!body.trim()) return null;
      value = JSON.parse(body);
    } else {
      value = await response.json();
    }
  } catch {
    console.error(`[public-data] endpoint=${endpoint} status=invalid-json`);
    throw new Error(`Invalid public data: ${endpoint}`);
  }
  if (!validate(value)) {
    console.error(`[public-data] endpoint=${endpoint} status=invalid-shape`);
    throw new Error(`Invalid public data: ${endpoint}`);
  }
  return value;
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
