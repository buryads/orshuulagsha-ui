import { NextResponse } from 'next/server';
import { parseUmamiWebsiteId } from '@/components/analytics/umami-tracker';
import { parseYandexMetrikaId } from '@/components/analytics/yandex-metrika';

export const dynamic = 'force-dynamic';

export function GET() {
  const umamiWebsiteId = parseUmamiWebsiteId(
    process.env.UMAMI_WEBSITE_ID || process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
  );
  const ymId = parseYandexMetrikaId(
    process.env.YM_ID || process.env.NEXT_PUBLIC_YM_ID,
  );

  return NextResponse.json(
    { umamiWebsiteId, ymId },
    {
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=300',
      },
    },
  );
}
