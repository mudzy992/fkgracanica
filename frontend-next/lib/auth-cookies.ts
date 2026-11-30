import type { NextResponse } from 'next/server';

export type SessionTokens = { accessToken: string; refreshToken: string };

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export function setSessionCookies(response: NextResponse, tokens: SessionTokens) {
  response.cookies.set('fk_access_token', tokens.accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60,
  });
  response.cookies.set('fk_refresh_token', tokens.refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.set('fk_access_token', '', { ...cookieOptions, maxAge: 0 });
  response.cookies.set('fk_refresh_token', '', { ...cookieOptions, maxAge: 0 });
}

function firstHeaderValue(value: string | null): string | undefined {
  const first = value?.split(',')[0]?.trim();
  return first || undefined;
}

function matchesExpectedOrigin(
  candidate: string,
  expectedHost: string,
  expectedProtocol: string,
): boolean {
  try {
    const parsed = new URL(candidate);
    return parsed.host === expectedHost && parsed.protocol === `${expectedProtocol}:`;
  } catch {
    return false;
  }
}

export function isSameOriginMutation(request: Request & { nextUrl?: URL }) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;

  const requestUrl = new URL(request.url);
  const expectedHost =
    firstHeaderValue(request.headers.get('x-forwarded-host')) ??
    firstHeaderValue(request.headers.get('host')) ??
    requestUrl.host;
  const expectedProtocol =
    firstHeaderValue(request.headers.get('x-forwarded-proto')) ??
    requestUrl.protocol.replace(':', '');

  const origin = request.headers.get('origin');
  if (origin) {
    return matchesExpectedOrigin(origin, expectedHost, expectedProtocol);
  }

  const referer = request.headers.get('referer');
  if (referer) {
    return matchesExpectedOrigin(referer, expectedHost, expectedProtocol);
  }

  return true;
}
