import { afterEach, describe, expect, it } from 'vitest';
import robots from './robots';
import sitemap from './sitemap';

describe('SEO metadata routes', () => {
  const original = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = original;
    }
  });

  it('generates robots.txt pointing to NEXT_PUBLIC_SITE_URL sitemap', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const result = robots();
    expect(result.sitemap).toBe('https://buryads.com/sitemap.xml');

    process.env.NEXT_PUBLIC_SITE_URL = 'https://staging.buryads.com/';
    const custom = robots();
    expect(custom.sitemap).toBe('https://staging.buryads.com/sitemap.xml');
  });

  it('generates sitemap entries for locales, /words, /songs, and song detail pages', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls).toContain('https://buryads.com/ru');
    expect(urls).toContain('https://buryads.com/bur/words');
    expect(urls).toContain('https://buryads.com/en/songs');
    expect(urls).toContain('https://buryads.com/ru/songs/aduushanai-duun');
    expect(urls).toContain('https://buryads.com/ru/songs/selmeg-udeshe');
  });
});
