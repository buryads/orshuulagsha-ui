import { ImageResponse } from 'next/og';

export const alt = 'Бурятский Wordle дня — угадай слово из 5 букв на bur.mn';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

interface WordleOgProps {
  params: { locale: string };
}

const SAMPLE_ROWS: ReadonlyArray<ReadonlyArray<{ ch: string; bg: string }>> = [
  [
    { ch: 'Г', bg: '#334155' },
    { ch: 'А', bg: '#D49A00' },
    { ch: 'З', bg: '#334155' },
    { ch: 'А', bg: '#2D8659' },
    { ch: 'Р', bg: '#334155' },
  ],
  [
    { ch: 'Н', bg: '#2D8659' },
    { ch: 'А', bg: '#2D8659' },
    { ch: 'Р', bg: '#2D8659' },
    { ch: 'А', bg: '#2D8659' },
    { ch: 'Н', bg: '#2D8659' },
  ],
];

export default function WordleOpenGraphImage({ params }: WordleOgProps): ImageResponse {
  const locale = params?.locale === 'bur' ? 'bur' : params?.locale === 'en' ? 'en' : 'ru';

  const title =
    locale === 'bur'
      ? 'Буряад Wordle'
      : locale === 'en'
        ? 'Buryat Daily Wordle'
        : 'Бурятский Wordle дня';

  const subtitle =
    locale === 'bur'
      ? 'Үдэр бүри 5 үзэгтэй буряад үгэ таагты — bur.mn'
      : locale === 'en'
        ? 'Guess the 5-letter Buryat word of the day on bur.mn'
        : 'Угадай слово из 5 букв на бурятском языке на bur.mn';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 72px',
          background: 'linear-gradient(135deg, #091533 0%, #102552 58%, #16336B 100%)',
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
              padding: '10px 22px',
              borderRadius: 999,
              border: '2px solid rgba(45, 134, 89, 0.7)',
              background: 'rgba(45, 134, 89, 0.2)',
              color: '#86EFAC',
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.05em',
            }}
          >
            ИГРА ДНЯ · 5 БУКВ · 6 ПОПЫТОК
          </div>
          <div
            style={{
              display: 'flex',
              padding: '10px 22px',
              borderRadius: 999,
              background: '#F5B942',
              color: '#091533',
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            bur.mn
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 48,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 620 }}>
            <div
              style={{
                display: 'flex',
                fontSize: 66,
                fontWeight: 800,
                letterSpacing: '-0.02em',
                lineHeight: 1.08,
                color: '#FFFFFF',
              }}
            >
              {title}
            </div>
            <div
              style={{
                display: 'flex',
                width: 112,
                height: 6,
                borderRadius: 3,
                background: '#F5B942',
                marginTop: 22,
                marginBottom: 22,
              }}
            />
            <div
              style={{
                display: 'flex',
                fontSize: 30,
                fontWeight: 500,
                lineHeight: 1.35,
                color: '#DCE7FF',
              }}
            >
              {subtitle}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              padding: 20,
              borderRadius: 24,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
            }}
          >
            {SAMPLE_ROWS.map((row, rIdx) => (
              <div key={rIdx} style={{ display: 'flex', gap: 10 }}>
                {row.map((cell, cIdx) => (
                  <div
                    key={cIdx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 68,
                      height: 68,
                      borderRadius: 12,
                      background: cell.bg,
                      color: '#FFFFFF',
                      fontSize: 36,
                      fontWeight: 800,
                    }}
                  >
                    {cell.ch}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255, 255, 255, 0.16)',
            paddingTop: 20,
            fontSize: 22,
            color: '#9FB6E5',
          }}
        >
          <div style={{ display: 'flex' }}>https://bur.mn/{locale}/games/wordle</div>
          <div style={{ display: 'flex', color: '#F5B942', fontWeight: 700 }}>
            Ө · Ү · Һ
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
