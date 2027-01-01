import { describe, expect, it, afterEach } from 'vitest';
import { parseUmamiWebsiteId, UmamiTracker } from './umami-tracker';

describe('UmamiTracker', () => {
  const prevServer = process.env.UMAMI_WEBSITE_ID;
  const prevPublic = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

  afterEach(() => {
    if (prevServer === undefined) delete process.env.UMAMI_WEBSITE_ID;
    else process.env.UMAMI_WEBSITE_ID = prevServer;
    if (prevPublic === undefined) delete process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
    else process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID = prevPublic;
  });

  it('validates UUID website IDs and rejects invalid values', () => {
    expect(parseUmamiWebsiteId(undefined)).toBeNull();
    expect(parseUmamiWebsiteId('')).toBeNull();
    expect(parseUmamiWebsiteId('not-a-uuid')).toBeNull();
    expect(parseUmamiWebsiteId('971cf3ea-196b-457b-b9cb-85f0bacda49b')).toBe(
      '971cf3ea-196b-457b-b9cb-85f0bacda49b',
    );
  });

  it('renders null when unset and renders first-party /u/script.js when valid', () => {
    delete process.env.UMAMI_WEBSITE_ID;
    delete process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
    expect(UmamiTracker()).toBeNull();

    process.env.UMAMI_WEBSITE_ID = '971cf3ea-196b-457b-b9cb-85f0bacda49b';
    const rendered = UmamiTracker();
    expect(rendered).not.toBeNull();
    expect(rendered?.props.src).toBe('/u/script.js');
    expect(rendered?.props['data-host-url']).toBe('/u');
    expect(rendered?.props['data-website-id']).toBe('971cf3ea-196b-457b-b9cb-85f0bacda49b');
  });
});
