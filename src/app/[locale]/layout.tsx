import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  locales,
  isValidLocale,
  localeConfig,
  type Locale,
} from '@/i18n/config';
import { getMessages } from '@/i18n/request';
import { I18nProvider } from '@/i18n/context';
import { HreflangTags } from '@/components/HreflangTags';

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Generate static params for all locales
 */
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

/**
 * Generate metadata with locale-specific SEO
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    return {};
  }

  const messages = await getMessages(locale as Locale);
  const seo = messages.seo?.home || {};
  const config = localeConfig[locale as Locale];

  return {
    title: seo.title || 'Moqup',
    description: seo.description,
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(
        locales.map((l) => [l, `/${l}`])
      ),
    },
    openGraph: {
      locale: locale,
      alternateLocale: locales.filter((l) => l !== locale),
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  // Validate locale
  if (!isValidLocale(locale)) {
    notFound();
  }

  const typedLocale = locale as Locale;
  const messages = await getMessages(typedLocale);
  const config = localeConfig[typedLocale];

  return (
    <>
      {/* Hreflang tags for SEO */}
      <HreflangTags currentLocale={typedLocale} />

      {/* I18n Provider with messages */}
      <I18nProvider initialLocale={typedLocale} initialMessages={messages}>
        <div dir={config.dir} lang={typedLocale}>
          {children}
        </div>
      </I18nProvider>
    </>
  );
}
