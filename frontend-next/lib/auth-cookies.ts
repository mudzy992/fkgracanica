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

export function isSameOriginMutation(request: Request & { nextUrl?: URL }) {
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      const originUrl = new URL(origin);
      const requestUrl = new URL(request.url);
      const expectedHost = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? requestUrl.host;
      const expectedProtocol = request.headers.get('x-forwarded-proto') ?? requestUrl.protocol.replace(':', '');
      if (originUrl.host !== expectedHost || originUrl.protocol !== `${expectedProtocol}:`) return false;
    } catch {
      return false;
    }
  }
  return request.headers.get('sec-fetch-site') !== 'cross-site';
}
