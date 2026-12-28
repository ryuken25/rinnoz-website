const security = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

// Art and logos sit in `public/` under names that rarely change: a week in the
// browser, then refreshed in the background. Replacing a file under the same
// name can therefore take a week to reach a returning visitor; use a new name.
const assets = [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: security },
      { source: '/rinnozuki/:path*', headers: assets },
      { source: '/logos/:path*', headers: assets },
    ];
  },
};

export default nextConfig;
