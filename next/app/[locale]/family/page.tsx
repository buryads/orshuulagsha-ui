import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { FamilyVoicePage } from '@/components/family/family-voice-page';

interface FamilyPageProps {
  params: { locale: string };
}

export async function generateMetadata({ params }: FamilyPageProps): Promise<Metadata> {
  const t = await getTranslations({
    locale: params.locale,
    namespace: 'familyVoice',
  });
  return {
    title: t('title'),
    description: t('subtitle'),
  };
}

export default function FamilyPage({ params }: FamilyPageProps): ReactElement {
  setRequestLocale(params.locale);
  return <FamilyVoicePage />;
}
