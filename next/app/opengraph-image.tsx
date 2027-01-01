import { ImageResponse } from 'next/og';

export const alt = 'bur.mn — Бурятско-русский переводчик и словарь онлайн';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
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
              padding: '10px 22px',
              borderRadius: 999,
              border: '2px solid rgba(245, 185, 66, 0.55)',
              background: 'rgba(245, 185, 66, 0.14)',
              color: '#F5B942',
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}
          >
            БУРЯАД ТОЛИ · ORSHUULAGSHA
          </div>
          <div
            style={{
              display: 'flex',
              width: 18,
              height: 18,
              borderRadius: 999,
              background: '#F5B942',
            }}
          />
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
              fontSize: 108,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.05,
              color: '#FFFFFF',
            }}
          >
            bur.mn
          </div>
          <div
            style={{
              display: 'flex',
              width: 120,
              height: 6,
              borderRadius: 3,
              background: '#F5B942',
              marginTop: 24,
              marginBottom: 28,
            }}
          />
          <div
            style={{
              display: 'flex',
              fontSize: 34,
              fontWeight: 500,
              lineHeight: 1.35,
              color: '#DCE7FF',
              maxWidth: 980,
            }}
          >
            Бурятско-русский переводчик и словарь · 17 000+ слов · Озвучка · Игры
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255, 255, 255, 0.16)',
            paddingTop: 24,
            fontSize: 22,
            color: '#9FB6E5',
          }}
        >
          <div style={{ display: 'flex' }}>https://bur.mn</div>
          <div style={{ display: 'flex', color: '#F5B942', fontWeight: 600 }}>
            RU · BUR · EN
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
