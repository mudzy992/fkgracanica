import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookies, isSameOriginMutation, type SessionTokens } from '../../../../lib/auth-cookies';
import { applyClientIpHeaders } from '../../../../lib/bff-client-ip';
import { getApiUrl } from '../../../../lib/media';

async function refresh(refreshToken: string, sourceHeaders: Headers): Promise<SessionTokens | null> {
  try {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    applyClientIpHeaders(headers, sourceHeaders);
    const response = await fetch(`${getApiUrl()}/auth/refresh`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const value: unknown = await response.json();
    if (!value || typeof value !== 'object') return null;
    const tokens = value as Partial<SessionTokens>;
    return typeof tokens.accessToken === 'string' && typeof tokens.refreshToken === 'string'
      ? { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }
      : null;
  } catch {
    throw new Error('API trenutno nije dostupan.');
  }
}

async function revoke(accessToken: string, refreshToken: string, sourceHeaders: Headers) {
  const headers = new Headers({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  });
  applyClientIpHeaders(headers, sourceHeaders);
  return fetch(`${getApiUrl()}/auth/logout`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ refreshToken }),
    cache: 'no-store',
  });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ message: 'Zahtjev nije dozvoljen.' }, { status: 403 });
  }

  let accessToken = request.cookies.get('fk_access_token')?.value ?? '';
  let refreshToken = request.cookies.get('fk_refresh_token')?.value ?? '';
  let status = 204;
  try {
    if (accessToken && refreshToken) {
      let response = await revoke(accessToken, refreshToken, request.headers);
      if (response.status === 401) {
        const tokens = await refresh(refreshToken, request.headers);
        if (tokens) {
          accessToken = tokens.accessToken;
          refreshToken = tokens.refreshToken;
          response = await revoke(accessToken, refreshToken, request.headers);
        }
      }
      if (!response.ok && response.status !== 401) status = response.status;
      if (response.status === 401) status = 204;
    }
  } catch {
    return NextResponse.json({ message: 'Odjava trenutno nije dostupna. Pokušajte ponovo.' }, { status: 502 });
  }

  if (status !== 204) {
    return NextResponse.json({ message: 'Sesiju nije moguće opozvati.' }, { status });
  }

  const response = NextResponse.json({ ok: true });
  clearSessionCookies(response);
  return response;
}
