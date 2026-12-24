import type { Metadata } from 'next';

const DEFAULT_SITE_URL = 'https://buryads.com';

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, '');
}

export function getSiteMetadataBase(): URL {
  try {
    return new URL(getSiteUrl());
  } catch {
    return new URL(DEFAULT_SITE_URL);
  }
}

export function buildPageAlternates(
  locale: string,
  routePath: string,
): NonNullable<Metadata['alternates']> {
  const normalizedPath = routePath.startsWith('/') || routePath === '' ? routePath : `/${routePath}`;
  const languages: Record<string, string> = {
    ru: `/ru${normalizedPath}`,
    bua: `/bur${normalizedPath}`,
    en: `/en${normalizedPath}`,
    'x-default': `/ru${normalizedPath}`,
  };
  return {
    canonical: `/${locale}${normalizedPath}`,
    languages: languages as NonNullable<Metadata['alternates']>['languages'],
  };
}
