import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { WordBuilder } from '@/components/morphology/word-builder';

export const metadata: Metadata = {
  title: 'Конструктор слов',
};

interface WordBuilderPageProps {
  params: { locale: string };
}

export default function WordBuilderPage({ params }: WordBuilderPageProps): ReactElement {
  setRequestLocale(params.locale);
  return <WordBuilder />;
}
