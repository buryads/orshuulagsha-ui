import type { Metadata } from 'next';
import { buildPageAlternates, getSiteMetadataBase, getSiteUrl } from '@/lib/site-url';

export type SagaalganLocale = 'ru' | 'bur' | 'en';
export type BlessingCategory = 'short' | 'family' | 'elders' | 'prosperity';

export interface SagaalganBlessing {
  id: string;
  category: BlessingCategory;
  bur: string;
  ru: string;
  en: string;
  pronunciation: string;
  note: Record<SagaalganLocale, string>;
}

export interface SagaalganFaqItem {
  question: string;
  answer: string;
}

export function normalizeSagaalganLocale(locale: string): SagaalganLocale {
  if (locale === 'bur' || locale === 'en') return locale;
  return 'ru';
}

export const SAGAALGAN_BLESSINGS: readonly SagaalganBlessing[] = [
  {
    id: 'sagaan-haraar',
    category: 'short',
    bur: 'Сагаан һараар! Сагаалганаар!',
    ru: 'С Белым месяцем! С Сагаалганом!',
    en: 'Happy White Month! Happy Sagaalgan!',
    pronunciation: 'Са-гаан ха-раар! Са-гаал-га-наар!',
    note: {
      ru: 'Главное универсальное поздравление — подходит всем.',
      bur: 'Хүн бүхэндэ таараха гол амаршалга.',
      en: 'The classic universal greeting for everyone.',
    },
  },
  {
    id: 'amar-mende',
    category: 'short',
    bur: 'Амар мэндэ! Сагаан һарын амар мэндэ!',
    ru: 'Здравствуйте! Доброго здравия в Белый месяц!',
    en: 'Peace and health! Warm greetings for the White Month!',
    pronunciation: 'А-мар мэн-дэ! Са-гаан ха-рын а-мар мэн-дэ!',
    note: {
      ru: 'Традиционное приветствие при встрече в дни праздника.',
      bur: 'Баярай үдэрнүүдтэ уулзахадаа хэлэдэг заншалта мэндэшэлгэ.',
      en: 'Traditional greeting when meeting during the holiday.',
    },
  },
  {
    id: 'eluur-enhe',
    category: 'family',
    bur: 'Элүүр энхэ, амгалан тайбан һуугты!',
    ru: 'Живите в крепком здравии, мире и спокойствии!',
    en: 'May you live in strong health, peace, and tranquility!',
    pronunciation: 'Э-люүр эн-хэ, ам-га-лан тай-бан хууг-ты!',
    note: {
      ru: 'Тёплое пожелание для родных, друзей и коллег.',
      bur: 'Түрэл гаралда, нүхэдтэ, суг хүдэлдэгшэдтэ зорюулһан үреэл.',
      en: 'Warm blessing for family, friends, and colleagues.',
    },
  },
  {
    id: 'shene-jelde',
    category: 'prosperity',
    bur: 'Шэнэ жэлдэ шэнэ амжалтануудые хүсэнэб!',
    ru: 'Желаю новых успехов в Новом году!',
    en: 'Wishing you new achievements in the New Year!',
    pronunciation: 'Шэ-нэ жэл-дэ шэ-нэ ам-жал-та-нуу-дые хү-сэ-нэб!',
    note: {
      ru: 'Хорошо подходит друзьям, коллегам и партнёрам.',
      bur: 'Нүхэдтэ, суг хүдэлдэгшэдтэ ба түншэнүүдтэ таараха.',
      en: 'Great for friends, coworkers, and partners.',
    },
  },
  {
    id: 'ger-buledetnai',
    category: 'family',
    bur: 'Гэр бүлэдэтнай энхэ тайбан, эб найрамдал тогтог!',
    ru: 'Пусть в вашей семье царят мир, согласие и лад!',
    en: 'May peace, harmony, and unity dwell in your home!',
    pronunciation: 'Гэр бү-лэ-дэт-най эн-хэ тай-бан, эб най-рам-дал тог-тог!',
    note: {
      ru: 'Пожелание уюта и согласия в доме.',
      bur: 'Гэр бүлын эб нэгэдэл ба амгалан байдал хүсэһэн үреэл.',
      en: 'A blessing for harmony and warmth at home.',
    },
  },
  {
    id: 'uta-nahatai',
    category: 'elders',
    bur: 'Ута наһатай, удаан жаргалтай ябагты!',
    ru: 'Долгих лет жизни и долгого счастья вам!',
    en: 'May you enjoy a long life and lasting happiness!',
    pronunciation: 'У-та на-ха-тай, у-даан жар-гал-тай я-баг-ты!',
    note: {
      ru: 'Почтительное благопожелание старшим и родителям.',
      bur: 'Аха захатанда болон аба эжыдээ зорюулһан хүндэтэ үреэл.',
      en: 'Respectful blessing for elders and parents.',
    },
  },
  {
    id: 'sagaan-edeen',
    category: 'prosperity',
    bur: 'Сагаан эдеэн элбэг, сагаан харгы нээлттэй байг!',
    ru: 'Пусть на столе будет вдоволь белой пищи, а дорога будет светлой и открытой!',
    en: 'May your table abound with white food and your road stay bright and open!',
    pronunciation: 'Са-гаан э-деэн эл-бэг, са-гаан хар-гы нээлт-тэй байг!',
    note: {
      ru: 'Традиционный образ «белой пищи» и «белой дороги» — символы достатка и удачи.',
      bur: 'Сагаан эдеэн ба сагаан харгы — элбэг дэлбэг ба амжалтын һүлдэ.',
      en: 'Invokes the traditional symbols of white dairy food and an auspicious white road.',
    },
  },
  {
    id: 'uri-huuged',
    category: 'family',
    bur: 'Үри хүүгэдтнай элүүр энхэ, ухаатай бэрхэ болог!',
    ru: 'Пусть ваши дети растут здоровыми, умными и умелыми!',
    en: 'May your children grow up healthy, wise, and capable!',
    pronunciation: 'Ү-ри хүү-гэдт-най э-люүр эн-хэ, у-хаа-тай бэр-хэ бо-лог!',
    note: {
      ru: 'Тёплое пожелание семьям с детьми.',
      bur: 'Үри хүүгэдтэй гэр бүлэнүүдтэ зорюулһан үреэл.',
      en: 'Heartfelt wish for families with children.',
    },
  },
  {
    id: 'husehen-husel',
    category: 'prosperity',
    bur: 'Хүсэһэн хүсэлтнай бүтэг, зорьһон зорилготнай бэелэг!',
    ru: 'Пусть сбудутся ваши мечты и исполнятся намеченные цели!',
    en: 'May your wishes come true and your goals be fulfilled!',
    pronunciation: 'Хү-сэ-хэн хү-сэлт-най бү-тэг, зорь-хон зо-рил-гот-най бэе-лэг!',
    note: {
      ru: 'Универсальное напутствие на год вперёд.',
      bur: 'Шэнэ жэлдэ урам зориг үгэхэ үреэл.',
      en: 'Inspiring wish for the year ahead.',
    },
  },
  {
    id: 'ajal-hereg',
    category: 'prosperity',
    bur: 'Ажал хэрэгтнай урагшатай, аша үрэтэй байг!',
    ru: 'Пусть ваши дела и труд будут успешными и плодотворными!',
    en: 'May your work and endeavors move forward and bear rich fruit!',
    pronunciation: 'А-жал хэ-рэгт-най у-раг-ша-тай, а-ша ү-рэ-тэй байг!',
    note: {
      ru: 'Уместно в деловом и дружеском поздравлении.',
      bur: 'Ажал хэрэгэй амжалта хүсэһэн үреэл.',
      en: 'Great for professional and friendly greetings.',
    },
  },
  {
    id: 'aba-ejy',
    category: 'elders',
    bur: 'Аба эжытнай амар мэндэ, аха дүүнэртнай эбтэй эетэй һууг!',
    ru: 'Пусть родители будут здоровы, а родные живут в дружбе и согласии!',
    en: 'May your parents stay well and all your relatives live in harmony!',
    pronunciation: 'А-ба э-жыт-най а-мар мэн-дэ, а-ха дүү-нэрт-най эб-тэй эе-тэй хууг!',
    note: {
      ru: 'Благопожелание всей большой семье и роду.',
      bur: 'Аба эжы ба бүхы түрэл гаралда зорюулһан үреэл.',
      en: 'A blessing embracing parents and the extended family.',
    },
  },
  {
    id: 'buyan-hesheg',
    category: 'prosperity',
    bur: 'Мал адууһан үдэхэ, буян хэшэг дэлгэрхэ болтогой!',
    ru: 'Пусть множится достаток и приумножается благодать!',
    en: 'May abundance grow and good fortune flourish!',
    pronunciation: 'Мал а-дуу-хан ү-дэ-хэ, бу-ян хэ-шэг дэл-гэр-хэ бол-то-гой!',
    note: {
      ru: 'Классическое старинное благопожелание процветания.',
      bur: 'Элбэг дэлбэг, буян хэшэг хүсэһэн урданай үреэл.',
      en: 'Classic traditional blessing of prosperity and merit.',
    },
  },
  {
    id: 'zol-jargaltai',
    category: 'short',
    bur: 'Зол жаргалтай, баяр баясхалантай Сагаалган байг!',
    ru: 'Пусть Сагаалган будет счастливым и радостным!',
    en: 'May your Sagaalgan be filled with happiness and joy!',
    pronunciation: 'Зол жар-гал-тай, ба-яр ба-яс-ха-лан-тай Са-гаал-ган байг!',
    note: {
      ru: 'Короткое яркое поздравление для открытки или мессенджера.',
      bur: 'Открыткада али мессенджертэ бэшэхэ богонихон амаршалга.',
      en: 'Short, bright wish ideal for cards and messengers.',
    },
  },
  {
    id: 'altan-naran',
    category: 'elders',
    bur: 'Алтан наран доро амгалан тайбан ажаһуугты!',
    ru: 'Живите мирно и благополучно под золотым солнцем!',
    en: 'May you live peacefully and well beneath the golden sun!',
    pronunciation: 'Ал-тан на-ран до-ро ам-га-лан тай-бан а-жа-хууг-ты!',
    note: {
      ru: 'Торжественное и поэтичное завершение поздравления.',
      bur: 'Амаршалгые гоёор дүүргэхэ хүндэтэ үреэл.',
      en: 'A poetic and dignified closing blessing.',
    },
  },
];

export const SAGAALGAN_SEO_COPY: Record<
  SagaalganLocale,
  { title: string; description: string; ogTitle: string; ogDescription: string }
> = {
  ru: {
    title: 'Поздравления с Сагаалганом на бурятском с переводом и озвучкой — bur.mn',
    description:
      'Красивые поздравления и благопожелания (үреэлнүүд) с Сагаалганом на бурятском языке с переводом на русский и английский, подсказками по произношению, озвучкой носителей и быстрой отправкой в Telegram и WhatsApp.',
    ogTitle: 'Поздравления с Сагаалганом на бурятском с переводом и озвучкой',
    ogDescription:
      'Сагаан һараар! 14+ бурятских благопожеланий (үреэлнүүд) с переводом, произношением и открытками на bur.mn.',
  },
  bur: {
    title: 'Сагаалганай амаршалганууд ба үреэлнүүд — bur.mn',
    description:
      'Сагаан һарын буряад амаршалганууд ба үреэлнүүд ород, англи оршуулгатай, дуудалгын заабаритай болон Telegram, WhatsApp руу эльгээхэ аргатай.',
    ogTitle: 'Сагаан һараар! Сагаалганай үреэлнүүд — bur.mn',
    ogDescription:
      'Буряад хэлэн дээрэ Сагаалганай амаршалганууд, оршуулга ба абяан бэшэлгэнүүд.',
  },
  en: {
    title: 'Sagaalgan Greetings in Buryat with Translation & Audio — bur.mn',
    description:
      'Authentic Buryat Sagaalgan (White Month) greetings and blessings (ureelnuud) with Russian and English translations, pronunciation tips, native audio, and one-click sharing.',
    ogTitle: 'Sagaalgan Greetings & Blessings in Buryat — bur.mn',
    ogDescription:
      'Sagaan Haraar! Authentic Buryat White Month blessings with translations, pronunciation guides, and greeting cards.',
  },
};

export const SAGAALGAN_FAQ: Record<SagaalganLocale, readonly SagaalganFaqItem[]> = {
  ru: [
    {
      question: 'Как правильно поздравить с Сагаалганом на бурятском языке?',
      answer:
        'Самое известное и универсальное поздравление — «Сагаан һараар! Сагаалганаар!» («С Белым месяцем! С Сагаалганом!»). К нему часто добавляют благопожелание (үреэл), например: «Элүүр энхэ, амгалан тайбан һуугты!» («Живите в здравии, мире и спокойствии!»).',
    },
    {
      question: 'Что ответить на поздравление «Сагаан һараар!»?',
      answer:
        'В ответ можно сказать «Сагаан һараар! Амар мэндэ!» или «Баяртай! Таниие баһа Сагаалганаар!» («Спасибо! И вас с Сагаалганом!»), а также пожелать здоровья и благополучия в ответ.',
    },
    {
      question: 'Как произносится бурятская буква «һ» в слове «һараар»?',
      answer:
        'Буква «һ» передаёт мягкий гортанный выдох, похожий на лёгкое английское «h» в слове «hello» — мягче и воздушнее русского «х». Поэтому «Сагаан һараар» звучит близко к «Сагаан хараар» с очень лёгким придыханием.',
    },
    {
      question: 'Что такое Сагаалган и сколько он длится?',
      answer:
        'Сагаалган (праздник Белого месяца) — бурятский Новый год по лунному календарю. Его дата меняется каждый год (обычно в феврале или начале марта), а праздничные визиты и поздравления продолжаются весь первый лунный месяц.',
    },
  ],
  bur: [
    {
      question: 'Сагаалганаар буряадаар яажа зүбөөр амаршалхаб?',
      answer:
        'Эгээл түгээмэл амаршалга хадаа «Сагаан һараар! Сагаалганаар!». Тэрээндээ «Элүүр энхэ, амгалан тайбан һуугты!» гү, али «Ута наһатай, удаан жаргалтай ябагты!» гэһэн үреэл нэмэжэ хэлэдэг.',
    },
    {
      question: '«Сагаан һараар!» гэхэдэ юун гэжэ харюусахаб?',
      answer:
        'Харюудань «Сагаан һараар! Амар мэндэ!» али «Баяртай! Таниие баһа Сагаалганаар амаршалнаб!» гэжэ хэлээд, һайн һайханиие хүсэнэ.',
    },
    {
      question: '«һараар» гэһэн үгын «һ» үзэг яажа дуудагдадагб?',
      answer:
        '«һ» үзэг болбол зөөлэн амисхалай абяан, ород «х» үзэгһөө зөөлэн, англи «h» абяанда дүтэ.',
    },
    {
      question: 'Сагаалган хэды удаан үргэлжэлдэгб?',
      answer:
        'Сагаалган — һарын литээр шэнэ жэлэй баяр. Жэл бүри үдэрынь ондоо байдаг (ехэнхидээ февраль али мартын эхиндэ), харин золголго ба амаршалганууд бүхы Сагаан һарын туршада үргэлжэлдэг.',
    },
  ],
  en: [
    {
      question: 'How do you say Happy Sagaalgan in Buryat?',
      answer:
        'The classic greeting is "Сагаан һараар! Сагаалганаар!" ("Happy White Month! Happy Sagaalgan!"). People often follow it with a blessing (ureel) such as "Элүүр энхэ, амгалан тайбан һуугты!" ("Live in good health, peace, and tranquility!").',
    },
    {
      question: 'How do you reply to "Sagaan Haraar!"?',
      answer:
        'You can reply with "Сагаан һараар! Амар мэндэ!" ("Happy White Month! Peace and health!") and return a wish for health, longevity, and prosperity.',
    },
    {
      question: 'How is the Buryat letter "һ" pronounced in "һараар"?',
      answer:
        'The letter "һ" is a soft glottal breath sound very similar to the English "h" in "hello" — lighter and softer than the Russian "х".',
    },
    {
      question: 'What is Sagaalgan and how long is it celebrated?',
      answer:
        'Sagaalgan (the White Month) is the Buryat Lunar New Year. Its exact date shifts each year between late January and early March, and festive visits and blessings continue throughout the entire first lunar month.',
    },
  ],
};

export function buildSagaalganMetadata(locale: string): Metadata {
  const loc = normalizeSagaalganLocale(locale);
  const copy = SAGAALGAN_SEO_COPY[loc];

  return {
    metadataBase: getSiteMetadataBase(),
    title: copy.title,
    description: copy.description,
    alternates: buildPageAlternates(loc, '/sagaalgan'),
    openGraph: {
      title: copy.ogTitle,
      description: copy.ogDescription,
      url: `/${loc}/sagaalgan`,
      siteName: 'bur.mn',
      type: 'website',
      images: [{ url: `/${loc}/sagaalgan/opengraph-image`, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: copy.ogTitle,
      description: copy.ogDescription,
      images: [`/${loc}/sagaalgan/opengraph-image`],
    },
  };
}

export function buildSagaalganJsonLd(locale: string, siteUrl: string = getSiteUrl()): Record<string, unknown> {
  const loc = normalizeSagaalganLocale(locale);
  const copy = SAGAALGAN_SEO_COPY[loc];
  const faqs = SAGAALGAN_FAQ[loc];
  const pageUrl = `${siteUrl.replace(/\/+$/, '')}/${loc}/sagaalgan`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: copy.title,
        description: copy.description,
        url: pageUrl,
        inLanguage: loc === 'bur' ? 'bua' : loc,
        isPartOf: {
          '@type': 'WebSite',
          name: 'bur.mn',
          url: siteUrl.replace(/\/+$/, ''),
        },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: SAGAALGAN_BLESSINGS.length,
          itemListElement: SAGAALGAN_BLESSINGS.map((b, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: b.bur,
            description: loc === 'en' ? b.en : b.ru,
          })),
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };
}

export function buildTelegramShareUrl(text: string, url: string): string {
  const params = new URLSearchParams({ url, text });
  return `https://t.me/share/url?${params.toString()}`;
}

export function buildWhatsAppShareUrl(text: string, url: string): string {
  const params = new URLSearchParams({ text: `${text}\n${url}` });
  return `https://wa.me/?${params.toString()}`;
}
