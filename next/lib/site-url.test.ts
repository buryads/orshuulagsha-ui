import { afterEach, describe, expect, it } from 'vitest';
import { getSiteMetadataBase, getSiteUrl } from './site-url';

describe('site-url', () => {
  const original = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = original;
    }
  });

  it('defaults to https://buryads.com when env is unset', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(getSiteUrl()).toBe('https://buryads.com');
    expect(getSiteMetadataBase().origin).toBe('https://buryads.com');
  });

  it('strips trailing slashes from NEXT_PUBLIC_SITE_URL', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://staging.buryads.com///';
    expect(getSiteUrl()).toBe('https://staging.buryads.com');
    expect(getSiteMetadataBase().origin).toBe('https://staging.buryads.com');
  });

  it('falls back to default URL when env value is invalid', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'not-a-valid-url';
    expect(getSiteMetadataBase().origin).toBe('https://buryads.com');
  });
});
