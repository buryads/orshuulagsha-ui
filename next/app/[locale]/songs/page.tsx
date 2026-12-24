import type { ReactElement } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { getAllSongs } from '@/lib/songs';
import { buildPageAlternates } from '@/lib/site-url';

interface SongsIndexPageProps {
  params: { locale: string };
}

export async function generateMetadata({
  params,
}: SongsIndexPageProps): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'songs' });
  return {
    title: t('title'),
    description: t('description'),
    alternates: buildPageAlternates(params.locale, '/songs'),
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: `/${params.locale}/songs`,
    },
  };
}

export default async function SongsIndexPage({
  params,
}: SongsIndexPageProps): Promise<ReactElement> {
  setRequestLocale(params.locale);
  const t = await getTranslations('songs');
  const songs = getAllSongs();

  return (
    <div className="container fade-up" style={{ paddingTop: 32, paddingBottom: 32 }}>
      <header style={{ marginBottom: 24 }}>
        <h1
          style={{
            fontSize: 'clamp(28px, 4vw, 40px)',
            fontWeight: 800,
            margin: 0,
            color: 'var(--text)',
            fontFamily: 'var(--font-display)',
            letterSpacing: '-0.025em',
          }}
        >
          {t('title')}
        </h1>
        <p style={{ margin: '8px 0 0', fontSize: 15, color: 'var(--text-muted)' }}>
          {t('description')}
        </p>
      </header>

      {songs.length === 0 ? (
        <div
          className="card"
          style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}
        >
          {t('empty')}
        </div>
      ) : (
        <section
          aria-label={t('title')}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {songs.map((song) => (
            <Link
              key={song.slug}
              href={`/songs/${encodeURIComponent(song.slug)}`}
              className="card"
              style={{
                padding: 20,
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    fontFamily: 'var(--font-display)',
                    color: 'var(--text)',
                    letterSpacing: '-0.015em',
                  }}
                >
                  {song.title}
                </div>
                {song.subtitle && (
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 13,
                      color: 'var(--text-muted)',
                    }}
                  >
                    {song.subtitle}
                  </div>
                )}
                {song.hasSubtitles && (
                  <div style={{ marginTop: 10 }}>
                    <span className="chip" style={{ fontSize: 11, padding: '3px 8px' }}>
                      {t('withSubtitles')}
                    </span>
                  </div>
                )}
              </div>
              <span
                className="btn-icon"
                aria-hidden="true"
                style={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  background: 'var(--primary-50)',
                  color: 'var(--primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="play" size={16} />
              </span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
