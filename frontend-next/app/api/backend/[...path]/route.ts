import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookies, isSameOriginMutation, setSessionCookies, type SessionTokens } from '@/lib/auth-cookies';
import { getApiUrl } from '@/lib/media';

type Context = { params: Promise<{ path: string[] }> };
type RefreshResult = { tokens?: SessionTokens; invalid: boolean };

// Multiple API requests can receive a 401 at the same time. Reuse a single
// refresh operation per token in this process to avoid consuming a rotating
// refresh token more than once.
const refreshInFlight = new Map<string, Promise<RefreshResult>>();

function isSessionTokens(value: unknown): value is SessionTokens {
  if (!value || typeof value !== 'object') return false;
  const tokens = value as Partial<SessionTokens>;
  return typeof tokens.accessToken === 'string' && typeof tokens.refreshToken === 'string';
}

async function refreshSession(refreshToken: string): Promise<RefreshResult> {
  const pending = refreshInFlight.get(refreshToken);
  if (pending) return pending;

  const operation = (async (): Promise<RefreshResult> => {
    try {
      const response = await fetch(`${getApiUrl()}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

async function callBackend(request: NextRequest, path: string[], accessToken?: string) {
  const url = `${getApiUrl()}/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const headers = new Headers();
  for (const name of ['accept', 'content-type', 'if-none-match', 'range']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);

  const hasBody = !['GET', 'HEAD'].includes(request.method);
  const body = hasBody ? await request.arrayBuffer() : undefined;
  return fetch(url, {
    method: request.method,
    headers,
    body,
    cache: 'no-store',
    redirect: 'manual',
  });
}

function copyResponse(upstream: Response) {
  const headers = new Headers();
  for (const name of ['content-type', 'content-disposition', 'cache-control', 'etag', 'last-modified', 'accept-ranges']) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set('cache-control', 'no-store');
  return new NextResponse(upstream.body, { status: upstream.status, headers });
}

async function proxy(request: NextRequest, context: Context) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && !isSameOriginMutation(request)) {
    return NextResponse.json({ message: 'Zahtjev nije dozvoljen.' }, { status: 403 });
  }

  const { path } = await context.params;
  if (!path?.length) return NextResponse.json({ message: 'Nedostaje API putanja.' }, { status: 404 });

  const accessToken = request.cookies.get('fk_access_token')?.value;
  const refreshToken = request.cookies.get('fk_refresh_token')?.value;
  let upstream: Response;
  try {
    upstream = await callBackend(request, path, accessToken);
  } catch {
    return NextResponse.json({ message: 'API trenutno nije dostupan.' }, { status: 502 });
  }

  let refreshed: SessionTokens | undefined;
  let invalidRefresh = false;
  if (upstream.status === 401 && refreshToken && path.join('/') !== 'auth/refresh') {
    const result = await refreshSession(refreshToken);
    refreshed = result.tokens;
    invalidRefresh = result.invalid;
    if (refreshed) {
      try {
        upstream = await callBackend(request, path, refreshed.accessToken);
      } catch {
        return NextResponse.json({ message: 'API trenutno nije dostupan.' }, { status: 502 });
      }
    }
  }

  const response = copyResponse(upstream);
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
