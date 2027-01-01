import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { ThemeProvider } from '@/components/theme-provider';
import { YandexMetrika } from '@/components/analytics/yandex-metrika';
import { UmamiTracker } from '@/components/analytics/umami-tracker';
import { AnalyticsRuntimeBootstrap } from '@/components/analytics/analytics-client';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { routing } from '@/i18n/routing';
import { buildLocaleMetadata } from '@/lib/seo/locale-metadata';
import { manrope, jakarta, fraunces, jetbrainsMono } from '../fonts';
import '../globals.css';

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}): Promise<Metadata> {
  return buildLocaleMetadata(params.locale);
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const { locale } = params;

  if (!(routing.locales as readonly string[]).includes(locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${manrope.variable} ${jakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable}`}
    >
      <body
        className="antialiased min-h-screen flex flex-col bg-bg text-text"
        style={{ fontFamily: 'var(--font-body)' }}
      >
        <YandexMetrika />
        <UmamiTracker />
        <AnalyticsRuntimeBootstrap />
        <ThemeProvider attribute="data-theme" defaultTheme="light" enableSystem={false}>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <Header />
            <main className="flex-1">
              <div className="fade-up">{children}</div>
            </main>
            <Footer />
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
