import type { Word } from '@/lib/api/types';
import { isNoTranslation, splitRemark } from '@/components/home/translation-text';

export function extractWordMeanings(
  word: Word | null | undefined,
  maxCount?: number,
): string[] {
  if (!word) return [];

  const raw = [
    ...(word.ru_words ?? []).map((r) => r.name),
    ...(word.translations ?? []).map((tr) => tr.name),
  ];

  const seen = new Set<string>();
  const meanings: string[] = [];

  for (const candidate of raw) {
    if (isNoTranslation(candidate)) continue;
    const cleaned = splitRemark(candidate).main.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    meanings.push(cleaned);
    if (maxCount !== undefined && meanings.length >= maxCount) {
      break;
    }
  }

  return meanings;
}

export function buildWordMetaDescription(
  headWord: string,
  meanings: readonly string[],
  fallbackDescription: string,
  locale: string,
): string {
  const topMeanings = meanings.slice(0, 3);
  if (topMeanings.length === 0) {
    return fallbackDescription;
  }

  const joined = topMeanings.join(', ');
  if (locale === 'bur') {
    return `${headWord} — ${joined}. Буряад үгын оршуулга, абяан бэшэлгэ ба адли үгэнүүд — bur.mn.`;
  }
  if (locale === 'en') {
    return `${headWord} — ${joined}. Buryat word translation, native audio, and related words on bur.mn.`;
  }
  return `${headWord} — ${joined}. Перевод бурятского слова на русский язык, озвучка и похожие слова на bur.mn.`;
}

export interface WordDefinedTermJsonLd {
  '@context': 'https://schema.org';
  '@type': 'DefinedTerm';
  name: string;
  description?: string;
  url?: string;
  inDefinedTermSet: {
    '@type': 'DefinedTermSet';
    name: string;
    url: string;
  };
}

export function buildWordJsonLd(
  headWord: string,
  meanings: readonly string[],
  siteUrl: string,
  canonicalPath?: string,
): WordDefinedTermJsonLd {
  const topMeanings = meanings.slice(0, 5).join(', ');
  const jsonLd: WordDefinedTermJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: headWord,
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: 'bur.mn',
      url: siteUrl,
    },
  };

  if (topMeanings) {
    jsonLd.description = topMeanings;
  }
  if (canonicalPath) {
    jsonLd.url = `${siteUrl}${canonicalPath}`;
  }

  return jsonLd;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
