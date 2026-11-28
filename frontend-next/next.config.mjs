/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {},
  output: 'standalone',
  reactStrictMode: true,
  transpilePackages: [],
  images: { unoptimized: true },
};
export default nextConfig;
