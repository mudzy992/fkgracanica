import { getApiUrl } from './media';

/** Safe server diagnostics: only an explicit endpoint label and status, never URLs, query strings or response bodies. */
export async function publicData<T>(path: string, endpoint: string, validate: (value: unknown) => value is T): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}${path}`, { cache: 'no-store' });
  } catch {
    console.error(`[public-data] endpoint=${endpoint} status=network-error`);
    throw new Error(`Public data unavailable: ${endpoint}`);
  }
  if (!response.ok) {
    console.error(`[public-data] endpoint=${endpoint} status=${response.status}`);
    throw new Error(`Public data unavailable: ${endpoint}`);
  }
  let value: unknown;
  try {
    value = await response.json();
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

export function isArrayEnvelope(value: unknown): value is unknown[] | { data: unknown[] } {
  return Array.isArray(value) || (!!value && typeof value === 'object' && 'data' in value && Array.isArray(value.data));
}

export async function publicList<T>(path: string, endpoint: string): Promise<T[]> {
  const value = await publicData(path, endpoint, isArrayEnvelope);
  return (Array.isArray(value) ? value : value.data) as T[];
}
