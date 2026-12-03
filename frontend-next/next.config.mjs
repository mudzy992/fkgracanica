import { legacyRouteRedirects } from './lib/legacy-route-redirects.mjs';

// CSP policy (F0-3 + F1-2 / Q2):
// - No per-request nonce so Static Generation & ISR remain enabled.
// - Pre-hydration theme script (lib/theme.ts) carries deterministic SHA-256 hash
//   THEME_INIT_SCRIPT_SHA256, verified in test/theme-and-flags.test.mjs.
// - Next.js 16 App Router emits dynamic per-route/request inline RSC scripts
//   (TURBOPACK.push & self.__next_f.push). Per W3C CSP2/3, placing a hash inside
//   enforcing script-src causes browsers to ignore 'unsafe-inline' and blocks Next
//   hydration (see docs/migration/01-FINDINGS.md F-SEC-012). Enforcing script-src
//   therefore keeps 'self' 'unsafe-inline' until static RSC hashing is supported.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' ws: wss: https:",
  "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://*.monri.com",
  "form-action 'self' https://*.monri.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join('; ');

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  ...(process.env.NODE_ENV === 'production'
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
    : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
  async redirects() {
    return legacyRouteRedirects.map((redirect) => ({ ...redirect, statusCode: 301 }));
  },
  // Both realtime effects are browser-only. Resolve this package to its
  // supported browser distribution so Turbopack cannot trace the Node ws
  // transport into an SSR chunk merely because of an import() expression.
  turbopack: {
    resolveAlias: { 'socket.io-client': 'socket.io-client/dist/socket.io.js' },
  },
  output: 'standalone',
  reactStrictMode: true,
  transpilePackages: [],
  images: { unoptimized: true },
};
export default nextConfig;
