import { ImageResponse } from 'next/og';

export const alt =
  'Карта голосов Бурятии — послушай говоры районов и запиши свой голос на bur.mn';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

interface VoicesOgProps {
  params: { locale: string };
}

const WAVE_BARS = [42, 74, 118, 86, 152, 108, 176, 124, 92, 144, 68, 48];

export default function VoicesOpenGraphImage({ params }: VoicesOgProps): ImageResponse {
  const locale = params?.locale === 'bur' ? 'bur' : params?.locale === 'en' ? 'en' : 'ru';

  const badge =
    locale === 'bur'
      ? 'БУРЯАДАЙ ХООЛОЙНУУДАЙ КАРТА'
      : locale === 'en'
        ? 'VOICE MAP OF BURYATIA'
        : 'КАРТА ГОЛОСОВ БУРЯТИИ';

  const title =
    locale === 'bur'
      ? 'Аймагуудай нютаг хэлэнүүдые шагнагты'
      : locale === 'en'
        ? 'Listen to Buryat dialects & record your voice'
        : 'Карта голосов Бурятии';

  const subtitle =
    locale === 'bur'
      ? 'Буряад ороной аймагуудай абяа шагнажа, өөрынгөө хоолой бэшүүлэгты — bur.mn'
      : locale === 'en'
        ? 'Explore living regional speech across Buryatia and contribute your voice on bur.mn'
        : 'Послушай говоры районов и запиши свой голос на bur.mn';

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
          background: 'linear-gradient(135deg, #091533 0%, #0F2757 52%, #193D7A 100%)',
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
              border: '2px solid rgba(245, 185, 66, 0.55)',
              background: 'rgba(245, 185, 66, 0.14)',
              color: '#F5B942',
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.05em',
            }}
          >
            {badge}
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
            gap: 44,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 680 }}>
            <div
              style={{
                display: 'flex',
                fontSize: 64,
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
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: '28px 26px',
              borderRadius: 24,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(245, 185, 66, 0.28)',
              height: 220,
            }}
          >
            {WAVE_BARS.map((height, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  width: 12,
                  height,
                  borderRadius: 999,
                  background: idx % 3 === 0 ? '#F5B942' : '#7DD3FC',
                }}
              />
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
          <div style={{ display: 'flex' }}>https://bur.mn/{locale}/voices</div>
          <div style={{ display: 'flex', color: '#F5B942', fontWeight: 700 }}>
            CC BY 4.0 · AUDIO ARCHIVE
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
