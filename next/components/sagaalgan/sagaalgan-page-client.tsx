'use client';

import { useMemo, useState, type ReactElement } from 'react';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { AudioButton } from '@/components/marathon/audio-button';
import type { GreetingItem } from '@/lib/api/greetings';
import {
  buildTelegramShareUrl,
  buildWhatsAppShareUrl,
  normalizeSagaalganLocale,
  SAGAALGAN_BLESSINGS,
  SAGAALGAN_FAQ,
  type BlessingCategory,
  type SagaalganBlessing,
  type SagaalganLocale,
} from '@/lib/seo/sagaalgan';

interface SagaalganPageClientProps {
  locale: string;
  siteUrl: string;
  audioGreetings: GreetingItem[];
}

const UI_COPY: Record<
  SagaalganLocale,
  {
    badge: string;
    heading: string;
    lead: string;
    cardsCta: string;
    marathonCta: string;
    audioSectionTitle: string;
    audioSectionSubtitle: string;
    blessingsTitle: string;
    categories: Record<'all' | BlessingCategory, string>;
    pronunciationLabel: string;
    copy: string;
    copied: string;
    telegram: string;
    whatsapp: string;
    faqTitle: string;
    bottomTitle: string;
    bottomText: string;
  }
> = {
  ru: {
    badge: 'Сагаан һараар · Белый месяц',
    heading: 'Поздравления с Сагаалганом на бурятском языке',
    lead: 'Подборка традиционных бурятских благопожеланий (үреэлнүүд) с переводом на русский и английский, подсказками по произношению и отправкой в один клик.',
    cardsCta: 'Открытки с озвучкой',
    marathonCta: 'Марафон бурятского',
    audioSectionTitle: 'Озвученные поздравления от носителей',
    audioSectionSubtitle: 'Нажмите, чтобы услышать живое произношение и поздравить близких.',
    blessingsTitle: 'Благопожелания (үреэлнүүд)',
    categories: {
      all: 'Все',
      short: 'Короткие',
      family: 'Семье',
      elders: 'Старшим',
      prosperity: 'Благополучие',
    },
    pronunciationLabel: 'Произношение',
    copy: 'Скопировать',
    copied: 'Скопировано',
    telegram: 'Telegram',
    whatsapp: 'WhatsApp',
    faqTitle: 'Частые вопросы о поздравлениях с Сагаалганом',
    bottomTitle: 'Хотите отправить красивую открытку или выучить больше фраз?',
    bottomText: 'Создайте именную открытку с озвучкой носителей или пройдите короткий марафон разговорного бурятского.',
  },
  bur: {
    badge: 'Сагаан һараар · Шэнэ жэлээр',
    heading: 'Сагаалганай буряад амаршалганууд ба үреэлнүүд',
    lead: 'Ород болон англи оршуулгатай, дуудалгын заабаритай буряад үреэлнүүд — хуулажа абаад, Telegram болон WhatsApp-аар эльгээгты.',
    cardsCta: 'Абяатай открытканууд',
    marathonCta: 'Буряад хэлэнэй марафон',
    audioSectionTitle: 'Түрэл хэлэтэнэй абяатай амаршалганууд',
    audioSectionSubtitle: 'Амиды дуудалгыень шагнаад, дүтын зондоо эльгээгты.',
    blessingsTitle: 'Үреэлнүүд',
    categories: {
      all: 'Бүгэдэ',
      short: 'Богони',
      family: 'Гэр бүлэдэ',
      elders: 'Аха захатанда',
      prosperity: 'Элбэг дэлбэг',
    },
    pronunciationLabel: 'Дуудалга',
    copy: 'Хуулаха',
    copied: 'Хуулагдаа',
    telegram: 'Telegram',
    whatsapp: 'WhatsApp',
    faqTitle: 'Сагаалганай амаршалга тухай асуудалнууд',
    bottomTitle: 'Абяатай открытка бүтээхэ гү, али үшөө үгэ үзэхэ дуратай гүт?',
    bottomText: 'Открыткын хэһэгтэ орожо зураг бэлдэгты али богони марафондо хабаадагты.',
  },
  en: {
    badge: 'Sagaan Haraar · White Month',
    heading: 'Sagaalgan Greetings & Blessings in Buryat',
    lead: 'Curated traditional Buryat White Month blessings (ureelnuud) with Russian and English translations, pronunciation hints, and one-click sharing.',
    cardsCta: 'Greeting cards with audio',
    marathonCta: 'Buryat marathon',
    audioSectionTitle: 'Native speaker audio greetings',
    audioSectionSubtitle: 'Listen to authentic pronunciation recorded by community speakers.',
    blessingsTitle: 'Traditional blessings (үреэлнүүд)',
    categories: {
      all: 'All',
      short: 'Short',
      family: 'Family',
      elders: 'Elders',
      prosperity: 'Prosperity',
    },
    pronunciationLabel: 'Pronunciation',
    copy: 'Copy',
    copied: 'Copied',
    telegram: 'Telegram',
    whatsapp: 'WhatsApp',
    faqTitle: 'Frequently asked questions about Sagaalgan greetings',
    bottomTitle: 'Want to send a festive card or learn more Buryat phrases?',
    bottomText: 'Build a shareable card with native audio or join our short daily Buryat marathon.',
  },
};

function formatShareText(blessing: SagaalganBlessing, locale: SagaalganLocale): string {
  const translation = locale === 'en' ? blessing.en : blessing.ru;
  return `${blessing.bur}\n${translation}`;
}

export function SagaalganPageClient({
  locale,
  siteUrl,
  audioGreetings,
}: SagaalganPageClientProps): ReactElement {
  const loc = normalizeSagaalganLocale(locale);
  const copy = UI_COPY[loc];
  const faqs = SAGAALGAN_FAQ[loc];
  const pageUrl = `${siteUrl.replace(/\/+$/, '')}/${loc}/sagaalgan`;

  const [activeCategory, setActiveCategory] = useState<'all' | BlessingCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (activeCategory === 'all') return SAGAALGAN_BLESSINGS;
    return SAGAALGAN_BLESSINGS.filter((b) => b.category === activeCategory);
  }, [activeCategory]);

  const playableGreetings = useMemo(
    () => audioGreetings.filter((item) => Boolean(item.bur?.trim())),
    [audioGreetings],
  );

  const handleCopy = async (id: string, text: string) => {
    const payload = `${text}\n${pageUrl}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2200);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  return (
    <div
      className="container fade-up"
      style={{
        paddingTop: 32,
        paddingBottom: 56,
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
        maxWidth: 960,
      }}
    >
      <header
        className="card"
        style={{
          padding: 'clamp(22px, 4vw, 36px)',
          background:
            'linear-gradient(135deg, #091533 0%, #102552 55%, #1A3A78 100%)',
          color: '#F8FAFC',
          border: '1px solid rgba(245, 185, 66, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <span
          style={{
            alignSelf: 'flex-start',
            padding: '5px 14px',
            borderRadius: 999,
            background: 'rgba(245, 185, 66, 0.16)',
            border: '1px solid rgba(245, 185, 66, 0.55)',
            color: '#F5B942',
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          {copy.badge}
        </span>

        <h1
          style={{
            margin: 0,
            fontSize: 'clamp(26px, 4vw, 40px)',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            lineHeight: 1.12,
            color: '#FFFFFF',
          }}
        >
          {copy.heading}
        </h1>

        <p
          style={{
            margin: 0,
            fontSize: 16,
            lineHeight: 1.55,
            color: '#DCE7FF',
            maxWidth: 720,
          }}
        >
          {copy.lead}
        </p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
          <Link
            href="/cards"
            className="btn"
            style={{
              background: '#F5B942',
              color: '#091533',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <Icon name="sparkles" size={16} /> {copy.cardsCta}
          </Link>
          <Link
            href="/marathon"
            className="btn"
            style={{
              background: 'rgba(255, 255, 255, 0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              textDecoration: 'none',
            }}
          >
            <Icon name="flame" size={16} /> {copy.marathonCta}
          </Link>
        </div>
      </header>

      {playableGreetings.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
              {copy.audioSectionTitle}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--text-muted)' }}>
              {copy.audioSectionSubtitle}
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 12,
            }}
          >
            {playableGreetings.map((item) => {
              const cardId = `audio-${item.id}`;
              const shareText = `${item.bur}\n${item.ru}`;
              return (
                <article
                  key={item.id}
                  className="card"
                  style={{
                    padding: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div
                      style={{
                        fontSize: 19,
                        fontWeight: 800,
                        lineHeight: 1.3,
                        color: 'var(--primary-900)',
                      }}
                    >
                      {item.bur}
                    </div>
                    <div style={{ fontSize: 15, color: 'var(--text)' }}>{item.ru}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <AudioButton url={item.audio_url} compact />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '8px 12px', fontSize: 13 }}
                      onClick={() => void handleCopy(cardId, shareText)}
                    >
                      <Icon name={copiedId === cardId ? 'check' : 'copy'} size={14} />{' '}
                      {copiedId === cardId ? copy.copied : copy.copy}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
            {copy.blessingsTitle}
          </h2>
          <div role="group" aria-label={copy.blessingsTitle} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(['all', 'short', 'family', 'elders', 'prosperity'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={activeCategory === cat}
                className={activeCategory === cat ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{ padding: '7px 14px', fontSize: 13 }}
                onClick={() => setActiveCategory(cat)}
              >
                {copy.categories[cat]}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 14,
          }}
        >
          {filtered.map((blessing) => {
            const shareText = formatShareText(blessing, loc);
            const tgHref = buildTelegramShareUrl(shareText, pageUrl);
            const waHref = buildWhatsAppShareUrl(shareText, pageUrl);
            const isCopied = copiedId === blessing.id;

            return (
              <article
                key={blessing.id}
                className="card"
                style={{
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 800,
                      lineHeight: 1.3,
                      color: 'var(--primary-900)',
                    }}
                  >
                    {blessing.bur}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>
                    {blessing.ru}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {blessing.en}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--text-soft)',
                      background: 'var(--surface-2)',
                      padding: '6px 10px',
                      borderRadius: 8,
                    }}
                  >
                    <b>{copy.pronunciationLabel}:</b> {blessing.pronunciation}
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.45 }}>
                    {blessing.note[loc]}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '7px 12px', fontSize: 13 }}
                    onClick={() => void handleCopy(blessing.id, shareText)}
                  >
                    <Icon name={isCopied ? 'check' : 'copy'} size={14} />{' '}
                    {isCopied ? copy.copied : copy.copy}
                  </button>
                  <a
                    href={tgHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn btn-secondary"
                    style={{ padding: '7px 12px', fontSize: 13, textDecoration: 'none' }}
                  >
                    <Icon name="share" size={14} /> {copy.telegram}
                  </a>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn btn-secondary"
                    style={{ padding: '7px 12px', fontSize: 13, textDecoration: 'none' }}
                  >
                    <Icon name="share" size={14} /> {copy.whatsapp}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{copy.faqTitle}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {faqs.map((item) => (
            <div
              key={item.question}
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 12,
              }}
            >
              <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>
                {item.question}
              </h3>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.55 }}>
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        className="card"
        style={{
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          background: 'var(--surface-2)',
        }}
      >
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{copy.bottomTitle}</h2>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          {copy.bottomText}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/cards" className="btn btn-primary" style={{ textDecoration: 'none' }}>
            <Icon name="sparkles" size={15} /> {copy.cardsCta}
          </Link>
          <Link href="/marathon" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
            <Icon name="flame" size={15} /> {copy.marathonCta}
          </Link>
        </div>
      </section>
    </div>
  );
}
