'use client';

/**
 * Hreflang Tags Component
 *
 * Generates hreflang link tags for SEO
 * Helps search engines understand language variations
 */

import { usePathname } from 'next/navigation';
import { locales, defaultLocale, type Locale } from '@/i18n/config';

interface HreflangTagsProps {
  currentLocale: Locale;
  baseUrl?: string;
}

/**
 * Map our locale codes to full language-region codes for hreflang
 */
const localeToHreflang: Record<Locale, string> = {
  fr: 'fr-FR',
  en: 'en-US',
  es: 'es-ES',
  de: 'de-DE',
};

export function HreflangTags({
  currentLocale,
  baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://moqup.io',
}: HreflangTagsProps) {
  const pathname = usePathname();

  // Remove current locale from pathname to get the base path
  const pathWithoutLocale = pathname.replace(/^\/[a-z]{2}(\/|$)/, '/');
  const normalizedPath = pathWithoutLocale === '/' ? '' : pathWithoutLocale;

  return (
    <>
      {/* Hreflang tags for each locale */}
      {locales.map((locale) => (
        <link
          key={locale}
          rel="alternate"
          hrefLang={localeToHreflang[locale]}
          href={`${baseUrl}/${locale}${normalizedPath}`}
        />
      ))}

      {/* x-default for language selector page or default locale */}
      <link
        rel="alternate"
        hrefLang="x-default"
        href={`${baseUrl}/${defaultLocale}${normalizedPath}`}
      />
    </>
  );
}

/**
 * Server component version for use in head
 */
export function HreflangTagsServer({
  currentLocale,
  pathname,
  baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://moqup.io',
}: {
  currentLocale: Locale;
  pathname: string;
  baseUrl?: string;
}) {
  // Remove current locale from pathname to get the base path
  const pathWithoutLocale = pathname.replace(/^\/[a-z]{2}(\/|$)/, '/');
  const normalizedPath = pathWithoutLocale === '/' ? '' : pathWithoutLocale;

  return (
    <>
      {locales.map((locale) => (
        <link
          key={locale}
          rel="alternate"
          hrefLang={localeToHreflang[locale]}
          href={`${baseUrl}/${locale}${normalizedPath}`}
        />
      ))}
      <link
        rel="alternate"
        hrefLang="x-default"
        href={`${baseUrl}/${defaultLocale}${normalizedPath}`}
      />
    </>
  );
}

/**
 * Generate hreflang entries for sitemap
 */
export function generateHreflangForSitemap(
  path: string,
  baseUrl: string = 'https://moqup.io'
): { locale: Locale; url: string }[] {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  return locales.map((locale) => ({
    locale,
    url: `${baseUrl}/${locale}${normalizedPath === '/' ? '' : normalizedPath}`,
  }));
}

/**
 * JSON-LD for language alternatives (structured data)
 */
export function LanguageAlternativesJsonLd({
  currentLocale,
  pathname,
  baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://moqup.io',
}: {
  currentLocale: Locale;
  pathname: string;
  baseUrl?: string;
}) {
  const pathWithoutLocale = pathname.replace(/^\/[a-z]{2}(\/|$)/, '/');
  const normalizedPath = pathWithoutLocale === '/' ? '' : pathWithoutLocale;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: `${baseUrl}/${currentLocale}${normalizedPath}`,
    inLanguage: localeToHreflang[currentLocale],
    alternateName: locales
      .filter((l) => l !== currentLocale)
      .map((locale) => ({
        '@type': 'WebPage',
        url: `${baseUrl}/${locale}${normalizedPath}`,
        inLanguage: localeToHreflang[locale],
      })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
