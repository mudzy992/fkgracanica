import { getApiUrl } from './media';

/** Safe server diagnostics: only an explicit endpoint label and status, never URLs, query strings or response bodies. */
async function requestPublicData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T, allow404: boolean, allowEmptyBody = false): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}${path}`, { cache: 'no-store' });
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

export async function publicData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T): Promise<T> {
  return (await requestPublicData(path, endpoint, validate, false)) as T;
}

export async function publicOptionalData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T, options?: { allowEmptyBody?: boolean }): Promise<T | null> {
  return requestPublicData(path, endpoint, validate, true, options?.allowEmptyBody === true);
}

export function isArrayEnvelope(value: unknown): value is unknown[] | { data: unknown[] | { items: unknown[] } } | { items: unknown[] } {
  return Array.isArray(value) || (!!value && typeof value === 'object' && (('items' in value && Array.isArray(value.items)) || ('data' in value && (Array.isArray(value.data) || (!!value.data && typeof value.data === 'object' && 'items' in value.data && Array.isArray(value.data.items))))));
}

export async function publicList<T>(path: string, endpoint: string): Promise<T[]> {
  const value = await publicData(path, endpoint, isArrayEnvelope);
  return (Array.isArray(value) ? value : 'items' in value ? value.items : Array.isArray(value.data) ? value.data : value.data.items) as T[];
}
