import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { StudioFamilyPage } from '@/components/studio/family-review-queue';

export const metadata: Metadata = { title: 'Голос семьи — Студия' };

export default function StudioFamilyRoute({
  params,
}: {
  params: { locale: string };
}): ReactElement {
  setRequestLocale(params.locale);
  return <StudioFamilyPage />;
}
