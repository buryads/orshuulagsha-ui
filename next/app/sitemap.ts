import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { getSiteUrl } from '@/lib/site-url';
import { getAllSongs } from '@/lib/songs';

interface StaticRoute {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
}

const STATIC_ROUTES: readonly StaticRoute[] = [
  { path: '', changeFrequency: 'daily', priority: 1.0 },
  { path: '/words', changeFrequency: 'daily', priority: 0.9 },
  { path: '/explore', changeFrequency: 'daily', priority: 0.8 },
  { path: '/songs', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/names', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/corpus', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/public-packs', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/quiz', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/ai', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/cards', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/marathon', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/changes', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/pomoch', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
];

function buildAlternates(siteUrl: string, routePath: string): Record<string, string> {
  return {
    ru: `${siteUrl}/ru${routePath}`,
    bua: `${siteUrl}/bur${routePath}`,
    en: `${siteUrl}/en${routePath}`,
    'x-default': `${siteUrl}/ru${routePath}`,
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const entries: MetadataRoute.Sitemap = [];

  for (const route of STATIC_ROUTES) {
    const languages = buildAlternates(siteUrl, route.path);
    for (const locale of routing.locales) {
      entries.push({
        url: `${siteUrl}/${locale}${route.path}`,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates: { languages },
      });
    }
  }

  for (const song of getAllSongs()) {
    const routePath = `/songs/${encodeURIComponent(song.slug)}`;
    const languages = buildAlternates(siteUrl, routePath);
    for (const locale of routing.locales) {
      entries.push({
        url: `${siteUrl}/${locale}${routePath}`,
        changeFrequency: 'monthly',
        priority: 0.7,
        alternates: { languages },
      });
    }
  }

  return entries;
}
