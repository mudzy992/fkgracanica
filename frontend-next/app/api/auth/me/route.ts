import { NextRequest, NextResponse } from 'next/server';
import { GET as proxyGet } from '../../backend/[...path]/route';

/** Same-origin session read. Never infer authentication from cookie presence:
 * the backend still validates every non-anonymous session through the BFF. */
export async function GET(request: NextRequest) {
  const access = request.cookies.get('fk_access_token')?.value;
  const refresh = request.cookies.get('fk_refresh_token')?.value;
  if (!access && !refresh) {
    return NextResponse.json(null, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  const upstream = await proxyGet(request, { params: Promise.resolve({ path: ['auth', 'me'] }) });
  if (upstream.status !== 401) return upstream;

  // A guest or expired session is an ordinary state, not a browser console
  // error. Preserve BFF cookie-clearing headers, but never return tokens.
  const headers = new Headers(upstream.headers);
  headers.delete('content-length');
  headers.set('Content-Type', 'application/json');
  headers.set('Cache-Control', 'private, no-store');
  return new NextResponse('null', { status: 200, headers });
}
