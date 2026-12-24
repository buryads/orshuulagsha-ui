import { Suspense, type ReactElement } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Pagination } from '@/components/explore/pagination';
import { isNoTranslation } from '@/components/home/translation-text';
import { getBurWords } from '@/lib/api/words';
import { buildPageAlternates } from '@/lib/site-url';
import type { BurWord, PaginatedResponse } from '@/lib/api/types';

const PER_PAGE = 51;

export const dynamic = 'force-dynamic';

interface WordsIndexPageProps {
  params: { locale: string };
  searchParams: { page?: string };
}

function getWordTranslations(word: BurWord): string {
  const ruWords = word.ru_words?.map((r) => r.name) ?? [];
  const translations = (word.translations ?? [])
    .map((tr) => tr.name)
    .filter((name) => !isNoTranslation(name));
  const combined = [...ruWords, ...translations];
  return combined.join(', ');
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'wordsPage' });
  return {
    title: t('title'),
    description: t('description'),
    alternates: buildPageAlternates(params.locale, '/words'),
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: `/${params.locale}/words`,
    },
  };
}

export default async function WordsIndexPage({
  params,
  searchParams,
}: WordsIndexPageProps): Promise<ReactElement> {
  setRequestLocale(params.locale);
  const t = await getTranslations('wordsPage');

  const rawPage = Number(searchParams.page ?? 1);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const data: PaginatedResponse<BurWord> | null = await getBurWords({
    page,
    perPage: PER_PAGE,
  }).catch(() => null);

  const words = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const lastPage = data?.meta?.last_page ?? 1;

  return (
    <div className="container fade-up" style={{ paddingTop: 32, paddingBottom: 32 }}>
      <header style={{ marginBottom: 24 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <h1
            style={{
              fontSize: 'clamp(28px, 4vw, 40px)',
              fontWeight: 800,
              margin: 0,
              color: 'var(--text)',
              fontFamily: 'var(--font-display)',
              letterSpacing: '-0.025em',
            }}
          >
            {t('title')}
          </h1>
          {total > 0 && (
            <span className="chip" style={{ fontSize: 12 }}>
              {t('totalCount', { count: total })}
            </span>
          )}
        </div>
        <p style={{ margin: '8px 0 0', fontSize: 15, color: 'var(--text-muted)' }}>
          {t('description')}
        </p>
      </header>

      {words.length === 0 ? (
        <div
          className="card"
          style={{
            padding: 32,
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          {t('empty')}
        </div>
      ) : (
        <section
          aria-label={t('title')}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 14,
          }}
        >
          {words.map((word) => {
            const href = `/words/${encodeURIComponent(word.slug ?? String(word.id))}`;
            const meaning = getWordTranslations(word);
            const readableSlug = word.slug ? word.slug.replace(/-/g, ' ') : null;

            return (
              <Link
                key={word.id}
                href={href}
                className="card"
                style={{
                  padding: '16px 18px',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  minHeight: 88,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      fontSize: 19,
                      fontWeight: 700,
                      fontFamily: 'var(--font-display)',
                      color: 'var(--text)',
                      letterSpacing: '-0.015em',
                    }}
                  >
                    {word.name}
                  </span>
                  {readableSlug && (
                    <span
                      style={{
                        fontSize: 12,
                        color: 'var(--text-soft)',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      {readableSlug}
                    </span>
                  )}
                </div>
                {meaning && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: 13,
                      color: 'var(--text-muted)',
                      lineHeight: 1.45,
                    }}
                  >
                    {meaning}
                  </p>
                )}
              </Link>
            );
          })}
        </section>
      )}

      <Suspense fallback={null}>
        <Pagination currentPage={page} totalPages={lastPage} />
      </Suspense>
    </div>
  );
}
