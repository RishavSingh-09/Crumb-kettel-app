/** @type {import('next').NextConfig} */
// In production the ingress sends /api, /admin and /uploads straight to Strapi.
// These rewrites only matter when you run both apps on your own machine.
const STRAPI = process.env.STRAPI_URL || 'http://localhost:1337';

module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${STRAPI}/api/:path*` },
      { source: '/admin/:path*', destination: `${STRAPI}/admin/:path*` },
      { source: '/uploads/:path*', destination: `${STRAPI}/uploads/:path*` },
    ];
  },
};
