import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { VoiceMapClient } from '@/components/voices/voice-map-client';
import { getVoiceMap } from '@/lib/api/voices';
import { buildPageAlternates, getSiteMetadataBase } from '@/lib/site-url';

interface VoicesPageProps {
  params: { locale: string };
  searchParams: { district?: string };
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const locale = params.locale === 'bur' || params.locale === 'en' ? params.locale : 'ru';
  const t = await getTranslations({ locale, namespace: 'voices' });
  return {
    metadataBase: getSiteMetadataBase(),
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: buildPageAlternates(locale, '/voices'),
    openGraph: {
      title: t('metaTitle'),
      description: t('metaDescription'),
      url: `/${locale}/voices`,
      siteName: 'bur.mn',
      type: 'website',
      images: [{ url: `/${locale}/voices/opengraph-image`, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('metaTitle'),
      description: t('metaDescription'),
      images: [`/${locale}/voices/opengraph-image`],
    },
  };
}

export default async function VoicesPage({
  params,
  searchParams,
}: VoicesPageProps): Promise<ReactElement> {
  setRequestLocale(params.locale);
  const initialData = await getVoiceMap().catch(() => null);

  return (
    <VoiceMapClient
      initialData={initialData}
      initialDistrict={searchParams.district}
    />
  );
}
