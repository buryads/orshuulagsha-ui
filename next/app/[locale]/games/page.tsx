import type { ReactElement } from 'react';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { GamesHub } from '@/components/games/games-hub';

interface GamesPageProps {
  params: { locale: string };
}

export default async function GamesPage({ params }: GamesPageProps): Promise<ReactElement> {
  setRequestLocale(params.locale);
  const t = await getTranslations('games');

  return (
    <div className="container fade-up" style={{ paddingTop: 40, paddingBottom: 48 }}>
      <h1
        style={{
          fontSize: 'clamp(28px, 4vw, 40px)',
          fontWeight: 800,
          margin: '0 0 10px',
          letterSpacing: '-0.03em',
          color: 'var(--text)',
          fontFamily: 'var(--font-display)',
        }}
      >
        {t('title')}
      </h1>
      <p
        style={{
          margin: '0 0 28px',
          fontSize: 15,
          color: 'var(--text-muted)',
          maxWidth: 680,
          lineHeight: 1.55,
        }}
      >
        {t('subtitle')}
      </p>
      <GamesHub />
    </div>
  );
}
