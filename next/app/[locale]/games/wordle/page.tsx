import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { WordleGame } from '@/components/games/wordle-game';
import { buildPageAlternates, getSiteMetadataBase } from '@/lib/site-url';

interface WordlePageProps {
  params: { locale: string };
}

export async function generateMetadata({
  params,
}: WordlePageProps): Promise<Metadata> {
  const locale = params.locale === 'bur' || params.locale === 'en' ? params.locale : 'ru';
  const title =
    locale === 'bur'
      ? 'Буряад Wordle — үдэрэй үгэ таагты | bur.mn'
      : locale === 'en'
        ? 'Buryat Daily Wordle — Guess the 5-Letter Word | bur.mn'
        : 'Бурятский Wordle дня — угадай слово из 5 букв на bur.mn';
  const description =
    locale === 'bur'
      ? 'Үдэр бүри 5 үзэгтэй буряад үгэ 6 туршалтаар таагты — bur.mn.'
      : locale === 'en'
        ? 'Guess the daily 5-letter Buryat word in 6 tries on bur.mn.'
        : 'Ежедневная игра в слова на бурятском языке: угадайте слово из 5 букв за 6 попыток на bur.mn.';

  return {
    metadataBase: getSiteMetadataBase(),
    title,
    description,
    alternates: buildPageAlternates(locale, '/games/wordle'),
    openGraph: {
      title,
      description,
      url: `/${locale}/games/wordle`,
      siteName: 'bur.mn',
      type: 'website',
      images: [{ url: `/${locale}/games/wordle/opengraph-image`, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`/${locale}/games/wordle/opengraph-image`],
    },
  };
}

export default async function WordlePage({ params }: WordlePageProps): Promise<ReactElement> {
  setRequestLocale(params.locale);
  const t = await getTranslations('games');

  return (
    <div className="container fade-up" style={{ paddingTop: 32, paddingBottom: 48 }}>
      <div style={{ maxWidth: 620, margin: '0 auto 20px' }}>
        <h1
          style={{
            fontSize: 'clamp(24px, 3.5vw, 34px)',
            fontWeight: 800,
            margin: '0 0 6px',
            letterSpacing: '-0.03em',
            color: 'var(--text)',
            fontFamily: 'var(--font-display)',
          }}
        >
          {t('cards.wordle.title')}
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
          {t('wordle.subtitle')}
        </p>
      </div>
      <WordleGame />
    </div>
  );
}
