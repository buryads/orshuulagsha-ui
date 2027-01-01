import { describe, expect, it } from 'vitest';
import {
  buildSagaalganJsonLd,
  buildSagaalganMetadata,
  buildTelegramShareUrl,
  buildWhatsAppShareUrl,
  SAGAALGAN_BLESSINGS,
  SAGAALGAN_FAQ,
} from './sagaalgan';
import { serializeJsonLd } from './word-seo';

describe('Sagaalgan SEO data, metadata, and JSON-LD', () => {
  it('provides at least 12 curated blessings with unique ids and complete translations', () => {
    expect(SAGAALGAN_BLESSINGS.length).toBeGreaterThanOrEqual(12);
    const ids = new Set<string>();
    for (const blessing of SAGAALGAN_BLESSINGS) {
      expect(ids.has(blessing.id)).toBe(false);
      ids.add(blessing.id);
      expect(blessing.bur.trim().length).toBeGreaterThan(0);
      expect(blessing.ru.trim().length).toBeGreaterThan(0);
      expect(blessing.en.trim().length).toBeGreaterThan(0);
      expect(blessing.pronunciation.trim().length).toBeGreaterThan(0);
      expect(blessing.note.ru.trim().length).toBeGreaterThan(0);
      expect(blessing.note.bur.trim().length).toBeGreaterThan(0);
      expect(blessing.note.en.trim().length).toBeGreaterThan(0);
    }
  });

  it('builds localized metadata with canonical, hreflang alternates, and OG image', () => {
    const ru = buildSagaalganMetadata('ru');
    expect(ru.title).toBe('Поздравления с Сагаалганом на бурятском с переводом и озвучкой — bur.mn');
    expect(ru.alternates?.canonical).toBe('/ru/sagaalgan');
    expect(ru.alternates?.languages).toMatchObject({
      ru: '/ru/sagaalgan',
      bua: '/bur/sagaalgan',
      en: '/en/sagaalgan',
      'x-default': '/ru/sagaalgan',
    });
    expect(ru.openGraph).toMatchObject({
      url: '/ru/sagaalgan',
      siteName: 'bur.mn',
    });

    const bur = buildSagaalganMetadata('bur');
    expect(bur.title).toContain('Сагаалганай');
    expect(bur.alternates?.canonical).toBe('/bur/sagaalgan');

    const en = buildSagaalganMetadata('en');
    expect(en.title).toContain('Sagaalgan Greetings');
    expect(en.alternates?.canonical).toBe('/en/sagaalgan');
  });

  it('builds CollectionPage and FAQPage JSON-LD graph and serializes safely', () => {
    const jsonLd = buildSagaalganJsonLd('ru', 'https://bur.mn');
    const graph = jsonLd['@graph'] as Array<Record<string, unknown>>;
    expect(Array.isArray(graph)).toBe(true);

    const collection = graph.find((node) => node['@type'] === 'CollectionPage');
    const faq = graph.find((node) => node['@type'] === 'FAQPage');

    expect(collection).toBeDefined();
    expect(collection?.url).toBe('https://bur.mn/ru/sagaalgan');
    expect(faq).toBeDefined();
    expect((faq?.mainEntity as unknown[]).length).toBe(SAGAALGAN_FAQ.ru.length);

    const serialized = serializeJsonLd(jsonLd);
    expect(serialized).toContain('CollectionPage');
    expect(serialized).toContain('FAQPage');
    expect(serialized).not.toContain('</script>');
  });

  it('builds valid Telegram and WhatsApp share URLs', () => {
    const tg = buildTelegramShareUrl('Сагаан һараар!', 'https://bur.mn/ru/sagaalgan');
    expect(tg.startsWith('https://t.me/share/url?')).toBe(true);
    expect(tg).toContain(encodeURIComponent('https://bur.mn/ru/sagaalgan'));

    const wa = buildWhatsAppShareUrl('Сагаан һараар!', 'https://bur.mn/ru/sagaalgan');
    expect(wa.startsWith('https://wa.me/?')).toBe(true);
    expect(wa).toContain('bur.mn');
  });
});
