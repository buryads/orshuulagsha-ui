import { ImageResponse } from 'next/og';

export const alt = 'Поздравления с Сагаалганом на бурятском с переводом и озвучкой — bur.mn';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

interface SagaalganOgProps {
  params: { locale: string };
}

export default function SagaalganOpenGraphImage({ params }: SagaalganOgProps): ImageResponse {
  const locale = params?.locale === 'bur' ? 'bur' : params?.locale === 'en' ? 'en' : 'ru';

  const badge =
    locale === 'bur'
      ? 'САГААН ҺАРААР · ҮРЕЭЛНҮҮД'
      : locale === 'en'
        ? 'WHITE MONTH · BURYAT BLESSINGS'
        : 'САГААЛГАН · БЛАГОПОЖЕЛАНИЯ';

  const headline =
    locale === 'bur'
      ? 'Сагаан һараар! Сагаалганаар!'
      : locale === 'en'
        ? 'Sagaan Haraar! Happy Sagaalgan!'
        : 'Сагаан һараар! Сагаалганаар!';

  const subtitle =
    locale === 'bur'
      ? 'Буряад амаршалганууд, оршуулга, дуудалга ба открытканууд — bur.mn'
      : locale === 'en'
        ? 'Authentic Buryat blessings with translation, pronunciation & audio on bur.mn'
        : 'Поздравления с Сагаалганом на бурятском с переводом и озвучкой на bur.mn';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '58px 72px',
          background:
            'linear-gradient(135deg, #071430 0%, #0E2352 48%, #1C3D82 82%, #294B8F 100%)',
          color: '#FFFDF7',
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
              border: '2px solid rgba(247, 198, 72, 0.7)',
              background: 'rgba(247, 198, 72, 0.16)',
              color: '#F7C648',
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.06em',
            }}
          >
            {badge}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 22px',
              borderRadius: 999,
              background: '#F7C648',
              color: '#071430',
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            bur.mn
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              fontSize: 74,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              lineHeight: 1.08,
              color: '#FFFFFF',
            }}
          >
            {headline}
          </div>
          <div
            style={{
              display: 'flex',
              width: 148,
              height: 6,
              borderRadius: 3,
              background: 'linear-gradient(90deg, #F7C648 0%, #FFE69C 100%)',
              marginTop: 26,
              marginBottom: 24,
            }}
          />
          <div
            style={{
              display: 'flex',
              fontSize: 33,
              fontWeight: 500,
              lineHeight: 1.35,
              color: '#E6EEFF',
              maxWidth: 1000,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(247, 198, 72, 0.28)',
            paddingTop: 22,
            fontSize: 22,
            color: '#C7D8FA',
          }}
        >
          <div style={{ display: 'flex' }}>https://bur.mn/{locale}/sagaalgan</div>
          <div style={{ display: 'flex', color: '#F7C648', fontWeight: 700 }}>
            14+ ҮРЕЭЛНҮҮД · RU · BUR · EN
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
