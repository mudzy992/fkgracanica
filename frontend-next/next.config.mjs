import { legacyRouteRedirects } from './lib/legacy-route-redirects.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return legacyRouteRedirects.map((redirect) => ({ ...redirect, permanent: false }));
  },
  turbopack: {},
  output: 'standalone',
  reactStrictMode: true,
  transpilePackages: [],
  images: { unoptimized: true },
};
export default nextConfig;
