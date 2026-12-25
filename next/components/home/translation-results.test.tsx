import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { TranslateResponse } from '@/lib/api/types';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) =>
    key === 'lemmaMatch' && values?.lemma
      ? `Найдено по основе «${values.lemma}»`
      : key,
}));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { LemmaMatchPill, TranslationResults } from './translation-results';

describe('LemmaMatchPill', () => {
  it('renders a link to /words/<slug> when linked and slug is present', () => {
    const html = renderToStaticMarkup(
      <LemmaMatchPill
        lemmaMatch={{ surface: 'гэрһээ', lemma: 'гэр', tags: ['N', 'Sg', 'Abl'], pos: 'N' }}
        slug="ger"
        linked
      />,
    );

    expect(html).toContain('Найдено по основе «гэр»');
    expect(html).toContain('href="/words/ger"');
  });

  it('renders a plain pill without link when slug is missing', () => {
    const html = renderToStaticMarkup(
      <LemmaMatchPill
        lemmaMatch={{ surface: 'гэрһээ', lemma: 'гэр', tags: ['N', 'Sg', 'Abl'], pos: 'N' }}
        slug={null}
        linked
      />,
    );

    expect(html).toContain('Найдено по основе «гэр»');
    expect(html).not.toContain('<a ');
  });
});

describe('TranslationResults lemma_match badge', () => {
  it('renders the lemma caption on dictionary cards with lemma_match', () => {
    const response: TranslateResponse = {
      result: [
        {
          id: 42,
          slug: 'ger',
          name: 'гэр',
          images: [],
          speechs: [],
          translations: [{ id: 1, name: 'дом, юрта' }],
          lemma_match: {
            surface: 'гэрһээ',
            lemma: 'гэр',
            tags: ['N', 'Sg', 'Abl'],
            pos: 'N',
          },
        },
      ],
      include: [],
      match: [],
      fuzzy: [],
    };

    const html = renderToStaticMarkup(
      <TranslationResults
        response={response}
        loading={false}
        src="гэрһээ"
        tgt=""
        direction="bur2ru"
      />,
    );

    expect(html).toContain('Найдено по основе «гэр»');
    expect(html).toContain('href="/words/ger"');
  });

  it('omits the lemma caption for exact matches without lemma_match', () => {
    const response: TranslateResponse = {
      result: [
        {
          id: 42,
          slug: 'ger',
          name: 'гэр',
          images: [],
          speechs: [],
          translations: [{ id: 1, name: 'дом, юрта' }],
        },
      ],
      include: [],
      match: [],
      fuzzy: [],
    };

    const html = renderToStaticMarkup(
      <TranslationResults
        response={response}
        loading={false}
        src="гэр"
        tgt=""
        direction="bur2ru"
      />,
    );

    expect(html).not.toContain('Найдено по основе');
  });
});
