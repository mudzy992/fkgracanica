import { NextResponse, type NextRequest } from 'next/server';
import { isSameOriginMutation, setSessionCookies, type SessionTokens } from '../../../../lib/auth-cookies';
import { applyClientIpHeaders } from '../../../../lib/bff-client-ip';
import { getApiUrl } from '../../../../lib/media';

type JoinResponse = SessionTokens & {
  membership?: { id?: string; status?: string };
  user?: unknown;
};

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { message: 'Zahtjev nije dozvoljen.' },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const rawBody = await request.json().catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    return NextResponse.json(
      { message: 'Neispravan zahtjev za registraciju.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const input = rawBody as Record<string, unknown>;
  const payload: Record<string, string> = {};
  if (typeof input.email === 'string') payload.email = input.email.trim();
  if (typeof input.password === 'string') payload.password = input.password;
  if (typeof input.firstName === 'string' && input.firstName.trim()) {
    payload.firstName = input.firstName.trim();
  }
  if (typeof input.lastName === 'string' && input.lastName.trim()) {
    payload.lastName = input.lastName.trim();
  }

  const headers = new Headers({ 'Content-Type': 'application/json' });
  applyClientIpHeaders(headers, request.headers);

  let upstream: Response;
  try {
    upstream = await fetch(`${getApiUrl()}/membership/public/join`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { message: 'API trenutno nije dostupan.' },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  const data: unknown = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    // Reduce account-existence disclosure at the UI/BFF layer on 409 Conflict.
    // Note: backend itself still returns 409 before bcrypt (frozen contract -> MOB-08).
    if (upstream.status === 409) {
      return NextResponse.json(
        { message: 'Registracija nije uspjela. Ako već imate račun, prijavite se ispod.' },
        { status: 409, headers: NO_STORE_HEADERS },
      );
    }
    const message =
      data && typeof data === 'object' && typeof (data as { message?: unknown }).message === 'string'
        ? (data as { message: string }).message
        : 'Registracija nije uspjela.';
    return NextResponse.json({ message }, { status: upstream.status, headers: NO_STORE_HEADERS });
  }

  const session = data as Partial<JoinResponse>;
  if (
    !session.membership?.id ||
    typeof session.accessToken !== 'string' ||
    typeof session.refreshToken !== 'string'
  ) {
    return NextResponse.json(
      { message: 'API je vratio neispravnu sesiju.' },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  // Tokens are confined strictly to httpOnly cookies and stripped from the JSON response.
  const response = NextResponse.json(
    { membership: session.membership, user: session.user ?? null },
    { status: 201, headers: NO_STORE_HEADERS },
  );
  setSessionCookies(response, {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  });
  return response;
}
