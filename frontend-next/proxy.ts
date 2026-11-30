import { NextResponse, type NextRequest } from 'next/server';
import { isPremiumFeaturePath, isPremiumModulesEnabled } from './lib/feature-flags';

const PUBLIC_ADMIN_PATHS = ['/prijava', '/admin/login'];
const ADMIN_PREFIX = '/admin';
const MEMBER_PORTAL_PREFIX = '/moj-racun';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Q1: hide /premium/*, /admin/shop, and dead /admin/loyalty behind feature flag during migration.
  if (isPremiumFeaturePath(pathname) && !isPremiumModulesEnabled()) {
    return new NextResponse('Not Found', {
      status: 404,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  }

  const isAdmin = pathname.startsWith(ADMIN_PREFIX);
  const isMemberPortal =
    pathname === MEMBER_PORTAL_PREFIX || pathname.startsWith(`${MEMBER_PORTAL_PREFIX}/`);
  const isPublicAdmin = PUBLIC_ADMIN_PATHS.some((p) => pathname.startsWith(p));

  if ((!isAdmin && !isMemberPortal) || isPublicAdmin) return NextResponse.next();

  // Allow pass-through when either access token (15m) or refresh token (7d) is present;
  // expired access tokens are silently rotated on the first BFF request.
  const accessToken = request.cookies.get('fk_access_token')?.value;
  const refreshToken = request.cookies.get('fk_refresh_token')?.value;
  if (accessToken || refreshToken) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = '/prijava';
  url.searchParams.set('next', pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/admin/:path*', '/moj-racun', '/moj-racun/:path*', '/premium', '/premium/:path*'],
};
