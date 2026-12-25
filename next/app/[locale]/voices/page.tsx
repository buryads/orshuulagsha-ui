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
  const t = await getTranslations({ locale: params.locale, namespace: 'voices' });
  return {
    metadataBase: getSiteMetadataBase(),
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: buildPageAlternates(params.locale, '/voices'),
    openGraph: {
      title: t('metaTitle'),
      description: t('metaDescription'),
      url: `/${params.locale}/voices`,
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
