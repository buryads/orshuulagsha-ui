import type { ReactElement } from 'react';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { AliasGame } from '@/components/games/alias-game';

interface AliasPageProps {
  params: { locale: string };
}

export default async function AliasPage({ params }: AliasPageProps): Promise<ReactElement> {
  setRequestLocale(params.locale);
  const t = await getTranslations('games');

  return (
    <div className="container fade-up" style={{ paddingTop: 32, paddingBottom: 48 }}>
      <div style={{ maxWidth: 660, margin: '0 auto 20px' }}>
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
          {t('cards.alias.title')}
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
          {t('alias.subtitle')}
        </p>
      </div>
      <AliasGame />
    </div>
  );
}
