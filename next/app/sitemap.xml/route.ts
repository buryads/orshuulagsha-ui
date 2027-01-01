import { NextResponse } from 'next/server';
import { getSiteUrl } from '@/lib/site-url';
import {
  buildSitemapIndexXml,
  fetchWordsSitemapPage,
  SITEMAP_XML_HEADERS,
} from '@/lib/seo/sitemap';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<NextResponse> {
  const siteUrl = getSiteUrl();
  const response = await fetchWordsSitemapPage(1);
  const xml = buildSitemapIndexXml(siteUrl, response.meta.last_page);

  return new NextResponse(xml, {
    status: 200,
    headers: SITEMAP_XML_HEADERS,
  });
}
