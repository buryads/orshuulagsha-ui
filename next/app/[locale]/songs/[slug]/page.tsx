import type { ReactElement } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { SongPlayer } from '@/components/songs/song-player';
import { getAllSongs, getSongBySlug } from '@/lib/songs';
import { routing } from '@/i18n/routing';
import { buildPageAlternates } from '@/lib/site-url';

interface SongPageProps {
  params: { locale: string; slug: string };
}

export function generateStaticParams() {
  const songs = getAllSongs();
  return routing.locales.flatMap((locale) =>
    songs.map((song) => ({ locale, slug: song.slug })),
  );
}

export async function generateMetadata({
  params,
}: SongPageProps): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'songs' });
  const song = getSongBySlug(params.slug);
  if (!song) {
    return { title: t('title') };
  }

  const encodedSlug = encodeURIComponent(song.slug);
  const title = `${song.title} — ${t('title')}`;
  const description = t('songDescription', { title: song.title });

  return {
    title,
    description,
    alternates: buildPageAlternates(params.locale, `/songs/${encodedSlug}`),
    openGraph: {
      title,
      description,
      url: `/${params.locale}/songs/${encodedSlug}`,
    },
  };
}

export default async function SongPage({
  params,
}: SongPageProps): Promise<ReactElement> {
  setRequestLocale(params.locale);
  const t = await getTranslations('songs');
  const song = getSongBySlug(params.slug);

  if (!song) {
    notFound();
  }

  return (
    <div
      className="container fade-up"
      style={{ paddingTop: 32, paddingBottom: 32, maxWidth: 780 }}
    >
      <nav
        aria-label={t('backToSongs')}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginBottom: 20,
          fontSize: 13,
          color: 'var(--text-muted)',
        }}
      >
        <Link
          href="/songs"
          className="btn-ghost"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 10px',
            borderRadius: 8,
            textDecoration: 'none',
            color: 'var(--text-muted)',
          }}
        >
          <Icon name="arrow-left" size={14} /> {t('title')}
        </Link>
        <span style={{ color: 'var(--text-soft)' }}>/</span>
        <b style={{ color: 'var(--text)' }}>{song.title}</b>
      </nav>

      <header style={{ marginBottom: 24 }}>
        <h1
          style={{
            fontSize: 'clamp(28px, 4.5vw, 44px)',
            fontWeight: 800,
            margin: 0,
            color: 'var(--text)',
            fontFamily: 'var(--font-display)',
            letterSpacing: '-0.025em',
          }}
        >
          {song.title}
        </h1>
        {song.subtitle && (
          <p style={{ margin: '6px 0 0', fontSize: 15, color: 'var(--text-muted)' }}>
            {song.subtitle}
          </p>
        )}
      </header>

      <SongPlayer
        title={song.title}
        webm={song.webm}
        mp3={song.mp3}
        cues={song.cues}
      />
    </div>
  );
}
