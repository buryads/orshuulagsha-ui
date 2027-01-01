import type { ReactElement } from 'react';
import Script from 'next/script';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseUmamiWebsiteId(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!UUID_RE.test(trimmed)) return null;
  return trimmed;
}

export function UmamiTracker(): ReactElement | null {
  const websiteId = parseUmamiWebsiteId(
    process.env.UMAMI_WEBSITE_ID || process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
  );
  if (!websiteId) return null;

  return (
    <Script
      id={`umami-tracker-${websiteId}`}
      src="/u/script.js"
      data-website-id={websiteId}
      data-host-url="/u"
      strategy="afterInteractive"
    />
  );
}
