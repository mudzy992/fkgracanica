import { NextResponse, type NextRequest } from 'next/server';
import { isSameOriginMutation, setSessionCookies, type SessionTokens } from '../../../../lib/auth-cookies';
import { applyClientIpHeaders } from '../../../../lib/bff-client-ip';
import { getApiUrl } from '../../../../lib/media';

type LoginResponse = SessionTokens & { user?: unknown };

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ message: 'Zahtjev nije dozvoljen.' }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const headers = new Headers({ 'Content-Type': 'application/json' });
  applyClientIpHeaders(headers, request.headers);

  let upstream: Response;
  try {
    upstream = await fetch(`${getApiUrl()}/auth/login`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ message: 'API trenutno nije dostupan.' }, { status: 502 });
  }

  const data: unknown = await upstream.json().catch(() => ({}));
  if (!upstream.ok) return NextResponse.json(data, { status: upstream.status });

  const session = data as Partial<LoginResponse>;
  if (!session.user || typeof session.accessToken !== 'string' || typeof session.refreshToken !== 'string') {
    return NextResponse.json({ message: 'API je vratio neispravnu sesiju.' }, { status: 502 });
  }

  // Tokens are only stored as httpOnly cookies. Never return them to browser JS.
  const response = NextResponse.json({ user: session.user });
  setSessionCookies(response, {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  });
  return response;
}
