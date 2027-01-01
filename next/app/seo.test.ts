import { afterEach, describe, expect, it, vi } from 'vitest';
import robots from './robots';
import { GET as getSitemapIndex } from './sitemap.xml/route';
import { GET as getSitemapChunk } from './sitemaps/[chunk]/route';
import {
  buildCoreSitemapXml,
  buildSitemapIndexXml,
  buildWordsChunkXml,
  escapeXml,
  parseSitemapChunk,
} from '@/lib/seo/sitemap';
import { buildLocaleMetadata } from '@/lib/seo/locale-metadata';
import {
  buildWordJsonLd,
  buildWordMetaDescription,
  extractWordMeanings,
  serializeJsonLd,
} from '@/lib/seo/word-seo';
import type { Word } from '@/lib/api/types';

describe('SEO metadata routes', () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const originalApiBase = process.env.NEXT_PUBLIC_API_BASE_URL;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
    if (originalApiBase === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = originalApiBase;
    }
  });

  it('generates robots.txt pointing to NEXT_PUBLIC_SITE_URL and allows /learn routes', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const result = robots();
    expect(result.sitemap).toBe('https://bur.mn/sitemap.xml');

    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    const disallow = rules[0]?.disallow ?? [];
    expect(disallow).not.toContain('/*/learn');
    expect(disallow).toContain('/api/');
    expect(disallow).toContain('/*/admin');
    expect(disallow).toContain('/*/studio');
    expect(disallow).toContain('/*/profile');
    expect(disallow).toContain('/*/signin');

    process.env.NEXT_PUBLIC_SITE_URL = 'https://staging.buryads.com/';
    const custom = robots();
    expect(custom.sitemap).toBe('https://staging.buryads.com/sitemap.xml');
  });

  it('escapes XML special characters cleanly', () => {
    expect(escapeXml(`a&b<c>"d"'e'`)).toBe('a&amp;b&lt;c&gt;&quot;d&quot;&apos;e&apos;');
  });

  it('parses valid sitemap chunk names and rejects invalid ones', () => {
    expect(parseSitemapChunk('core.xml')).toEqual({ kind: 'core' });
    expect(parseSitemapChunk('words-1.xml')).toEqual({ kind: 'words', page: 1 });
    expect(parseSitemapChunk('words-12.xml')).toEqual({ kind: 'words', page: 12 });
    expect(parseSitemapChunk('words-0.xml')).toBeNull();
    expect(parseSitemapChunk('words--1.xml')).toBeNull();
    expect(parseSitemapChunk('words-abc.xml')).toBeNull();
    expect(parseSitemapChunk('other.xml')).toBeNull();
    expect(parseSitemapChunk('../etc/passwd')).toBeNull();
  });

  it('builds core sitemap XML with static routes, new pages, songs, and hreflang', () => {
    const xml = buildCoreSitemapXml('https://bur.mn');

    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain('<loc>https://bur.mn/ru</loc>');
    expect(xml).toContain('<loc>https://bur.mn/bur/words</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/sagaalgan</loc>');
    expect(xml).toContain('<loc>https://bur.mn/bur/sagaalgan</loc>');
    expect(xml).toContain('<loc>https://bur.mn/en/sagaalgan</loc>');
    expect(xml).toContain('hreflang="bua" href="https://bur.mn/bur/sagaalgan"');
    expect(xml).toContain('<loc>https://bur.mn/en/songs</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/songs/aduushanai-duun</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/songs/selmeg-udeshe</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/games</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/games/wordle</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/games/alias</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/games/bombparty</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/voices</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/family</loc>');
    expect(xml).toContain('<loc>https://bur.mn/ru/learn/builder</loc>');
    expect(xml).toContain('hreflang="bua" href="https://bur.mn/bur/games/wordle"');
    expect(xml).toContain('hreflang="x-default" href="https://bur.mn/ru/games/wordle"');
    expect(xml).not.toContain('/api/docs');
  });

  it('builds words chunk XML with lastmod, hreflang, and XML escaping', () => {
    const xml = buildWordsChunkXml('https://bur.mn', [
      { slug: 'gazar-123', updated_at: '2026-11-15T12:00:00Z' },
      { slug: 'a&b<c>', updated_at: '2026-11-16T00:00:00Z' },
      { slug: '   ', updated_at: null },
    ]);

    expect(xml).toContain('<loc>https://bur.mn/ru/words/gazar-123</loc>');
    expect(xml).toContain('<lastmod>2026-11-15T12:00:00Z</lastmod>');
    expect(xml).toContain('<changefreq>monthly</changefreq>');
    expect(xml).toContain('<priority>0.7</priority>');
    expect(xml).toContain('hreflang="bua" href="https://bur.mn/bur/words/gazar-123"');
    expect(xml).toContain('<loc>https://bur.mn/ru/words/a%26b%3Cc%3E</loc>');
    expect(xml).not.toContain('a&b<c>');
  });

  it('serves sitemap.xml index with word chunks and falls back cleanly when backend fails', async () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [{ slug: 'gazar', updated_at: '2026-11-15T12:00:00Z' }],
          meta: { page: 1, per_page: 5000, total: 12000, last_page: 3 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const res = await getSitemapIndex();
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/xml; charset=utf-8');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=3600, s-maxage=3600');

    const body = await res.text();
    expect(body).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(body).toContain('<loc>https://bur.mn/sitemaps/core.xml</loc>');
    expect(body).toContain('<loc>https://bur.mn/sitemaps/words-1.xml</loc>');
    expect(body).toContain('<loc>https://bur.mn/sitemaps/words-3.xml</loc>');
    expect(body).not.toContain('words-4.xml');

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('network down'));
    const fallbackRes = await getSitemapIndex();
    expect(fallbackRes.status).toBe(200);
    const fallbackBody = await fallbackRes.text();
    expect(fallbackBody).toContain('<loc>https://bur.mn/sitemaps/core.xml</loc>');
    expect(fallbackBody).not.toContain('words-1.xml');
  });

  it('routes /sitemaps/[chunk] for core.xml, words-<N>.xml, and 404s invalid chunks', async () => {
    const badRes = await getSitemapChunk(new Request('https://bur.mn/sitemaps/bad.xml'), {
      params: { chunk: 'bad.xml' },
    });
    expect(badRes.status).toBe(404);

    const coreRes = await getSitemapChunk(new Request('https://bur.mn/sitemaps/core.xml'), {
      params: { chunk: 'core.xml' },
    });
    expect(coreRes.status).toBe(200);
    expect(coreRes.headers.get('Content-Type')).toBe('application/xml; charset=utf-8');
    expect(await coreRes.text()).toContain('<loc>https://bur.mn/ru/games/wordle</loc>');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [{ slug: 'naran', updated_at: '2026-11-15T12:00:00Z' }],
          meta: { page: 1, per_page: 5000, total: 1, last_page: 1 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const wordsRes = await getSitemapChunk(new Request('https://bur.mn/sitemaps/words-1.xml'), {
      params: { chunk: 'words-1.xml' },
    });
    expect(wordsRes.status).toBe(200);
    expect(await wordsRes.text()).toContain('<loc>https://bur.mn/ru/words/naran</loc>');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [],
          meta: { page: 9, per_page: 5000, total: 1, last_page: 1 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const outOfRangeRes = await getSitemapChunk(
      new Request('https://bur.mn/sitemaps/words-9.xml'),
      { params: { chunk: 'words-9.xml' } },
    );
    expect(outOfRangeRes.status).toBe(404);
  });

  it('builds localized metadata for ru, bur, and en', () => {
    const ru = buildLocaleMetadata('ru');
    expect(ru.title).toBe('Бурятско-русский переводчик и словарь онлайн — bur.mn');
    expect(ru.description).toContain('17 000 слов');
    expect(ru.openGraph?.siteName).toBe('bur.mn');
    expect(ru.twitter).toMatchObject({ card: 'summary_large_image' });

    const bur = buildLocaleMetadata('bur');
    expect(bur.title).toBe('Буряад-ород оршуулагша ба толи — bur.mn');

    const en = buildLocaleMetadata('en');
    expect(en.title).toBe('Buryat-Russian Translator & Dictionary Online — bur.mn');
  });

  it('builds rich word descriptions and safely escapes JSON-LD', () => {
    const sampleWord: Word = {
      id: 1,
      slug: 'naran',
      name: 'наран',
      images: [],
      speechs: [],
      ru_words: [
        { id: 10, name: 'солнце' },
        { id: 11, name: 'светило (поэт.)' },
      ],
      translations: [
        { id: 20, name: 'фразы/слова не найдены' },
        { id: 21, name: 'солнце' },
        { id: 22, name: 'день' },
        { id: 23, name: 'тепло' },
      ],
    };

    const meanings = extractWordMeanings(sampleWord, 3);
    expect(meanings).toEqual(['солнце', 'светило', 'день']);

    const ruDesc = buildWordMetaDescription('наран', meanings, 'fallback', 'ru');
    expect(ruDesc).toContain('наран — солнце, светило, день');

    const fallbackDesc = buildWordMetaDescription('наран', [], 'fallback text', 'ru');
    expect(fallbackDesc).toBe('fallback text');

    const jsonLd = buildWordJsonLd(
      'наран </script><img src=x>',
      meanings,
      'https://bur.mn',
      '/ru/words/naran',
    );
    expect(jsonLd['@type']).toBe('DefinedTerm');
    expect(jsonLd.inDefinedTermSet).toEqual({
      '@type': 'DefinedTermSet',
      name: 'bur.mn',
      url: 'https://bur.mn',
    });

    const serialized = serializeJsonLd(jsonLd);
    expect(serialized).not.toContain('</script>');
    expect(serialized).toContain('\\u003c/script>');
  });

  it('handles zero or negative chunk counts in buildSitemapIndexXml', () => {
    const xml = buildSitemapIndexXml('https://bur.mn', 0);
    expect(xml).toContain('<loc>https://bur.mn/sitemaps/core.xml</loc>');
    expect(xml).not.toContain('words-1.xml');
  });
});
