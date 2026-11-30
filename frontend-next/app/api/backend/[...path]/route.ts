import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookies, isSameOriginMutation, setSessionCookies, type SessionTokens } from '@/lib/auth-cookies';
import { applyClientIpHeaders } from '@/lib/bff-client-ip';
import { isPublicUploadRead, uploadCacheControlFor } from '@/lib/bff-upload-cache';
import { getApiUrl } from '@/lib/media';

type Context = { params: Promise<{ path: string[] }> };
type RefreshResult = { tokens?: SessionTokens; invalid: boolean };

// Raw token-issuing auth endpoints must only be invoked via /api/auth/* so
// access and refresh tokens remain confined to httpOnly cookies.
const BLOCKED_AUTH_PATHS = new Set([
  'auth/login',
  'auth/refresh',
  'auth/logout',
  'membership/public/join',
]);

function isBlockedAuthPath(path: string[]): boolean {
  const normalized = path.map((segment) => segment.toLowerCase()).join('/');
  if (BLOCKED_AUTH_PATHS.has(normalized)) return true;
  for (const blocked of BLOCKED_AUTH_PATHS) {
    if (normalized.startsWith(`${blocked}/`)) return true;
  }
  return false;
}

// Multiple API requests can receive a 401 at the same time. Reuse a single
// refresh operation per token in this process to avoid consuming a rotating
// refresh token more than once.
const refreshInFlight = new Map<string, Promise<RefreshResult>>();

function isSessionTokens(value: unknown): value is SessionTokens {
  if (!value || typeof value !== 'object') return false;
  const tokens = value as Partial<SessionTokens>;
  return typeof tokens.accessToken === 'string' && typeof tokens.refreshToken === 'string';
}

async function refreshSession(refreshToken: string, sourceHeaders: Headers): Promise<RefreshResult> {
  const pending = refreshInFlight.get(refreshToken);
  if (pending) return pending;

  const operation = (async (): Promise<RefreshResult> => {
    try {
      const headers = new Headers({ 'Content-Type': 'application/json' });
      applyClientIpHeaders(headers, sourceHeaders);
      const response = await fetch(`${getApiUrl()}/auth/refresh`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });
      if (!response.ok) return { invalid: response.status === 400 || response.status === 401 };
      const tokens: unknown = await response.json();
      return isSessionTokens(tokens) ? { tokens, invalid: false } : { invalid: true };
    } catch {
      // Do not destroy a valid browser session during a temporary API outage.
      return { invalid: false };
    }
  })();

  refreshInFlight.set(refreshToken, operation);
  try {
    return await operation;
  } finally {
    refreshInFlight.delete(refreshToken);
  }
}

async function callBackend(
  request: NextRequest,
  path: string[],
  body: ArrayBuffer | undefined,
  accessToken?: string,
) {
  const url = `${getApiUrl()}/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const headers = new Headers();
  for (const name of ['accept', 'content-type', 'if-none-match', 'range']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  applyClientIpHeaders(headers, request.headers);
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);

  return fetch(url, {
    method: request.method,
    headers,
    body,
    cache: 'no-store',
    redirect: 'manual',
  });
}

function copyResponse(upstream: Response, method: string, path: string[]) {
  const headers = new Headers();
  for (const name of [
    'content-type',
    'content-length',
    'content-disposition',
    'cache-control',
    'etag',
    'last-modified',
    'accept-ranges',
  ]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set('cache-control', uploadCacheControlFor(method, path, upstream.status));
  return new NextResponse(upstream.body, { status: upstream.status, headers });
}

async function proxy(request: NextRequest, context: Context) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && !isSameOriginMutation(request)) {
    return NextResponse.json({ message: 'Zahtjev nije dozvoljen.' }, { status: 403 });
  }

  const { path } = await context.params;
  if (!path?.length) return NextResponse.json({ message: 'Nedostaje API putanja.' }, { status: 404 });
  if (isBlockedAuthPath(path)) {
    return NextResponse.json({ message: 'Direktan poziv auth rute nije dozvoljen.' }, { status: 403 });
  }

  const publicUpload = isPublicUploadRead(request.method, path);

  // Buffer request body once so a 401 refresh retry can resend POST/PUT/PATCH safely.
  const hasBody = !['GET', 'HEAD'].includes(request.method);
  const bufferedBody = hasBody ? await request.arrayBuffer() : undefined;

  const accessToken = publicUpload ? undefined : request.cookies.get('fk_access_token')?.value;
  const refreshToken = publicUpload ? undefined : request.cookies.get('fk_refresh_token')?.value;
  let upstream: Response;
  try {
    upstream = await callBackend(request, path, bufferedBody, accessToken);
  } catch {
    return NextResponse.json({ message: 'API trenutno nije dostupan.' }, { status: 502 });
  }

  let refreshed: SessionTokens | undefined;
  let invalidRefresh = false;
  if (upstream.status === 401 && refreshToken) {
    const result = await refreshSession(refreshToken, request.headers);
    refreshed = result.tokens;
    invalidRefresh = result.invalid;
    if (refreshed) {
      try {
        upstream = await callBackend(request, path, bufferedBody, refreshed.accessToken);
      } catch {
        return NextResponse.json({ message: 'API trenutno nije dostupan.' }, { status: 502 });
      }
    }
  }

  const response = copyResponse(upstream, request.method, path);
  if (refreshed) setSessionCookies(response, refreshed);
  else if (invalidRefresh) clearSessionCookies(response);
  return response;
}

export const GET = proxy;
export const HEAD = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
