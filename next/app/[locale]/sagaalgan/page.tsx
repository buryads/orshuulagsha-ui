import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { SagaalganPageClient } from '@/components/sagaalgan/sagaalgan-page-client';
import { getGreetings, type GreetingItem } from '@/lib/api/greetings';
import {
  buildSagaalganJsonLd,
  buildSagaalganMetadata,
} from '@/lib/seo/sagaalgan';
import { serializeJsonLd } from '@/lib/seo/word-seo';
import { getSiteUrl } from '@/lib/site-url';

interface SagaalganPageProps {
  params: { locale: string };
}

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: SagaalganPageProps): Promise<Metadata> {
  return buildSagaalganMetadata(params.locale);
}

export default async function SagaalganPage({
  params,
}: SagaalganPageProps): Promise<ReactElement> {
  setRequestLocale(params.locale);

  let audioGreetings: GreetingItem[] = [];
  try {
    const list = await getGreetings('sagaalgan');
    audioGreetings = (list?.items ?? []).filter(
      (item) => item.occasion === 'sagaalgan' || !item.occasion,
    );
  } catch {
    audioGreetings = [];
  }

  const siteUrl = getSiteUrl();
  const jsonLd = buildSagaalganJsonLd(params.locale, siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SagaalganPageClient
        locale={params.locale}
        siteUrl={siteUrl}
        audioGreetings={audioGreetings}
      />
    </>
  );
}
