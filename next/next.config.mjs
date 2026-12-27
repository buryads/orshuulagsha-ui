import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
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
