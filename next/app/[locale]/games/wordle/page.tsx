import type { ReactElement } from 'react';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { WordleGame } from '@/components/games/wordle-game';

interface WordlePageProps {
  params: { locale: string };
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
