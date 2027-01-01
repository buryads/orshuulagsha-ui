import { NextResponse } from 'next/server';
import { getSiteUrl } from '@/lib/site-url';
import {
  buildCoreSitemapXml,
  buildWordsChunkXml,
  fetchWordsSitemapPage,
  parseSitemapChunk,
  SITEMAP_XML_HEADERS,
} from '@/lib/seo/sitemap';

export const dynamic = 'force-dynamic';

interface SitemapChunkContext {
  params: { chunk: string };
}

export async function GET(
  _request: Request,
  context: SitemapChunkContext,
): Promise<NextResponse> {
  const parsed = parseSitemapChunk(context.params.chunk);
  if (!parsed) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const siteUrl = getSiteUrl();

  if (parsed.kind === 'core') {
    const xml = buildCoreSitemapXml(siteUrl);
    return new NextResponse(xml, {
      status: 200,
      headers: SITEMAP_XML_HEADERS,
    });
  }

  const result = await fetchWordsSitemapPage(parsed.page);
  if (result.meta.last_page > 0 && parsed.page > result.meta.last_page) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const xml = buildWordsChunkXml(siteUrl, result.data);
  return new NextResponse(xml, {
    status: 200,
    headers: SITEMAP_XML_HEADERS,
  });
}
