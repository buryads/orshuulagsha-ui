import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const UMAMI_INTERNAL_URL =
  process.env.UMAMI_INTERNAL_URL || 'http://umami.applications.svc.cluster.local:3000';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  async rewrites() {
    return [
      {
        source: '/u/script.js',
        destination: `${UMAMI_INTERNAL_URL}/script.js`,
      },
      {
        source: '/u/api/send',
        destination: `${UMAMI_INTERNAL_URL}/api/send`,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/api/docs',
        destination: 'https://tt.buryads.com/api/docs',
        permanent: false,
      },
      {
        source: '/api/docs/openapi.json',
        destination: 'https://tt.buryads.com/api/docs/openapi.json',
        permanent: false,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
