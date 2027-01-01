import type { Metadata } from 'next';
import { getSiteMetadataBase } from '@/lib/site-url';

export interface LocaleSeoCopy {
  title: string;
  description: string;
}

export const LOCALE_METADATA: Record<'ru' | 'bur' | 'en', LocaleSeoCopy> = {
  ru: {
    title: 'Бурятско-русский переводчик и словарь онлайн — bur.mn',
    description:
      'Бесплатный бурятско-русский и русско-бурятский переводчик и словарь онлайн: более 17 000 слов, озвучка носителей, разбор фраз, игры и карта голосов Бурятии.',
  },
  bur: {
    title: 'Буряад-ород оршуулагша ба толи — bur.mn',
    description:
      'Буряад-ород ба ород-буряад онлайн толи, оршуулагша, абяан бэшэлгэнүүд, үгэ задаргаа, нааданууд ба Буряадай хоолойнуудай карта.',
  },
  en: {
    title: 'Buryat-Russian Translator & Dictionary Online — bur.mn',
    description:
      'Free Buryat-Russian-English online dictionary and translator with 17,000+ words, native speaker audio, morphology breakdown, games, and Voice Map of Buryatia.',
  },
};

export function buildLocaleMetadata(locale: string): Metadata {
  const meta =
    locale === 'bur'
      ? LOCALE_METADATA.bur
      : locale === 'en'
        ? LOCALE_METADATA.en
        : LOCALE_METADATA.ru;

  return {
    metadataBase: getSiteMetadataBase(),
    title: meta.title,
    description: meta.description,
    openGraph: {
      title: meta.title,
      description: meta.description,
      siteName: 'bur.mn',
      type: 'website',
      images: [{ url: '/opengraph-image', width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
      images: ['/opengraph-image'],
    },
  };
}
