import { routing } from '@/i18n/routing';
import { getAllSongs } from '@/lib/songs';

export const SITEMAP_PER_PAGE = 5000;
export const SITEMAP_FETCH_TIMEOUT_MS = 5000;
export const SITEMAP_CACHE_CONTROL = 'public, max-age=3600, s-maxage=3600';

export const SITEMAP_XML_HEADERS: Record<string, string> = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': SITEMAP_CACHE_CONTROL,
};

export interface StaticSitemapRoute {
  path: string;
  changeFrequency: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
}

export const STATIC_SITEMAP_ROUTES: readonly StaticSitemapRoute[] = [
  { path: '', changeFrequency: 'daily', priority: 1.0 },
  { path: '/words', changeFrequency: 'daily', priority: 0.9 },
  { path: '/sagaalgan', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/explore', changeFrequency: 'daily', priority: 0.8 },
  { path: '/songs', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/names', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/corpus', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/games', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/games/wordle', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/games/alias', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/games/bombparty', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/voices', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/family', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/learn/builder', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/public-packs', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/quiz', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/ai', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/cards', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/marathon', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/changes', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/pomoch', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
];

export interface SitemapWordItem {
  slug: string;
  updated_at?: string | null;
}

export interface WordsSitemapResponse {
  data: SitemapWordItem[];
  meta: {
    page?: number;
    per_page?: number;
    total?: number;
    last_page: number;
  };
}

export interface SitemapUrlEntry {
  loc: string;
  lastmod?: string;
  changefreq?: StaticSitemapRoute['changeFrequency'];
  priority?: number;
  alternates?: Record<string, string>;
}

export type ParsedSitemapChunk =
  | { kind: 'core' }
  | { kind: 'words'; page: number };

const DEFAULT_API_BASE = 'https://tt.buryads.com';

export function getApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!raw) return DEFAULT_API_BASE;
  return raw.replace(/\/+$/, '');
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildAlternates(siteUrl: string, routePath: string): Record<string, string> {
  return {
    ru: `${siteUrl}/ru${routePath}`,
    bua: `${siteUrl}/bur${routePath}`,
    en: `${siteUrl}/en${routePath}`,
    'x-default': `${siteUrl}/ru${routePath}`,
  };
}

export function parseSitemapChunk(chunk: string): ParsedSitemapChunk | null {
  if (chunk === 'core.xml') {
    return { kind: 'core' };
  }
  const match = /^words-([1-9]\d*)\.xml$/.exec(chunk);
  if (!match) return null;
  const page = Number(match[1]);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000) {
    return null;
  }
  return { kind: 'words', page };
}

export async function fetchWordsSitemapPage(
  page: number,
  perPage: number = SITEMAP_PER_PAGE,
  fetchImpl: typeof fetch = fetch,
): Promise<WordsSitemapResponse> {
  const apiBase = getApiBaseUrl();
  const url = `${apiBase}/api/words/bur/sitemap?page=${page}&per_page=${perPage}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SITEMAP_FETCH_TIMEOUT_MS);

  try {
    const res = await fetchImpl(url, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      return { data: [], meta: { last_page: 0 } };
    }
    const json = (await res.json()) as Partial<WordsSitemapResponse>;
    const data = Array.isArray(json?.data) ? json.data : [];
    const rawLastPage = Number(json?.meta?.last_page ?? 0);
    const lastPage =
      Number.isFinite(rawLastPage) && rawLastPage > 0 ? Math.floor(rawLastPage) : 0;

    return {
      data,
      meta: {
        page: json?.meta?.page,
        per_page: json?.meta?.per_page,
        total: json?.meta?.total,
        last_page: lastPage,
      },
    };
  } catch {
    return { data: [], meta: { last_page: 0 } };
  } finally {
    clearTimeout(timer);
  }
}

export function buildSitemapIndexXml(siteUrl: string, wordChunkCount: number): string {
  const safeCount = Number.isFinite(wordChunkCount) && wordChunkCount > 0
    ? Math.floor(wordChunkCount)
    : 0;
  const locs: string[] = [`${siteUrl}/sitemaps/core.xml`];
  for (let i = 1; i <= safeCount; i += 1) {
    locs.push(`${siteUrl}/sitemaps/words-${i}.xml`);
  }

  const itemsXml = locs
    .map((loc) => `  <sitemap>\n    <loc>${escapeXml(loc)}</loc>\n  </sitemap>`)
    .join('\n');

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${itemsXml}\n` +
    `</sitemapindex>\n`
  );
}

export function buildUrlSetXml(entries: readonly SitemapUrlEntry[]): string {
  const urlsXml = entries
    .map((entry) => {
      const lines: string[] = [`  <url>`, `    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.lastmod) {
        lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      }
      if (entry.changefreq) {
        lines.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
      }
      if (entry.priority !== undefined) {
        lines.push(`    <priority>${entry.priority.toFixed(1)}</priority>`);
      }
      if (entry.alternates) {
        for (const [hreflang, href] of Object.entries(entry.alternates)) {
          lines.push(
            `    <xhtml:link rel="alternate" hreflang="${escapeXml(hreflang)}" href="${escapeXml(href)}" />`,
          );
        }
      }
      lines.push(`  </url>`);
      return lines.join('\n');
    })
    .join('\n');

  const body = urlsXml ? `${urlsXml}\n` : '';
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    `${body}` +
    `</urlset>\n`
  );
}

export function buildCoreSitemapXml(siteUrl: string): string {
  const entries: SitemapUrlEntry[] = [];

  for (const route of STATIC_SITEMAP_ROUTES) {
    const alternates = buildAlternates(siteUrl, route.path);
    for (const locale of routing.locales) {
      entries.push({
        loc: `${siteUrl}/${locale}${route.path}`,
        changefreq: route.changeFrequency,
        priority: route.priority,
        alternates,
      });
    }
  }

  for (const song of getAllSongs()) {
    const routePath = `/songs/${encodeURIComponent(song.slug)}`;
    const alternates = buildAlternates(siteUrl, routePath);
    for (const locale of routing.locales) {
      entries.push({
        loc: `${siteUrl}/${locale}${routePath}`,
        changefreq: 'monthly',
        priority: 0.7,
        alternates,
      });
    }
  }

  return buildUrlSetXml(entries);
}

export function buildWordsChunkXml(
  siteUrl: string,
  items: readonly SitemapWordItem[],
): string {
  const entries: SitemapUrlEntry[] = [];

  for (const item of items) {
    const slug = item?.slug?.trim();
    if (!slug) continue;
    const routePath = `/words/${encodeURIComponent(slug)}`;
    const lastmod = item.updated_at?.trim() || undefined;
    entries.push({
      loc: `${siteUrl}/ru${routePath}`,
      lastmod,
      changefreq: 'monthly',
      priority: 0.7,
      alternates: buildAlternates(siteUrl, routePath),
    });
  }

  return buildUrlSetXml(entries);
}
