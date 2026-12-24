import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/*/admin',
          '/*/studio',
          '/*/profile',
          '/*/learn',
          '/*/signin',
          '/*/signup',
          '/*/forgot-password',
          '/*/reset-password',
          '/*/unsubscribe',
          '/*/card/',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
