import { ImageResponse } from 'next/og';
import { getOneBurWord, normalizeWordIdentifier } from '@/lib/api/words';
import { extractWordMeanings } from '@/lib/seo/word-seo';

export const alt = 'Слово в бурятско-русском словаре bur.mn';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

interface WordOgImageProps {
  params: { locale: string; id: string };
}

export default async function WordOpenGraphImage({
  params,
}: WordOgImageProps): Promise<ImageResponse> {
  const fallbackHead = normalizeWordIdentifier(params.id);
  let headWord = fallbackHead;
  let meanings: string[] = [];

  try {
    const word = await getOneBurWord(params.id);
    if (word?.name?.trim()) {
      headWord = word.name.trim();
    }
    meanings = extractWordMeanings(word, 3);
  } catch {
    // Graceful fallback when backend is unreachable or word fetch fails.
  }

  const meaningsText =
    meanings.length > 0
      ? meanings.join(' · ')
      : 'Бурятско-русский словарь и переводчик';

  const titleFontSize =
    headWord.length > 26 ? 56 : headWord.length > 16 ? 72 : 92;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 72px',
          background: 'linear-gradient(135deg, #091533 0%, #102552 55%, #193875 100%)',
          color: '#F8FAFC',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 24px',
              borderRadius: 999,
              background: '#F5B942',
              color: '#091533',
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: '-0.01em',
            }}
          >
            bur.mn
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 22,
              fontWeight: 600,
              color: '#9FB6E5',
              letterSpacing: '0.04em',
            }}
          >
            БУРЯТСКО-РУССКИЙ СЛОВАРЬ
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: titleFontSize,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.08,
              color: '#FFFFFF',
            }}
          >
            {headWord}
          </div>
          <div
            style={{
              display: 'flex',
              width: 100,
              height: 6,
              borderRadius: 3,
              background: '#F5B942',
              marginTop: 24,
              marginBottom: 24,
            }}
          />
          <div
            style={{
              display: 'flex',
              fontSize: 36,
              fontWeight: 500,
              lineHeight: 1.35,
              color: '#DCE7FF',
              maxWidth: 1020,
            }}
          >
            {meaningsText}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255, 255, 255, 0.16)',
            paddingTop: 22,
            fontSize: 22,
            color: '#9FB6E5',
          }}
        >
          <div style={{ display: 'flex' }}>Озвучка · Примеры · Похожие слова</div>
          <div style={{ display: 'flex', color: '#F5B942', fontWeight: 600 }}>
            bur.mn
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
