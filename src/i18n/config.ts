/**
 * Internationalization (i18n) Configuration
 *
 * Supported languages: French (default), English, Spanish, German
 * Future: RTL support for Arabic, Hebrew
 */

export const locales = ['fr', 'en', 'es', 'de'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'fr';

// Locale metadata with flags and names
export const localeConfig: Record<Locale, {
  name: string;
  nativeName: string;
  flag: string;
  dir: 'ltr' | 'rtl';
  dateFormat: string;
  numberFormat: Intl.NumberFormatOptions;
}> = {
  fr: {
    name: 'French',
    nativeName: 'Francais',
    flag: 'FR',
    dir: 'ltr',
    dateFormat: 'dd/MM/yyyy',
    numberFormat: {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }
  },
  en: {
    name: 'English',
    nativeName: 'English',
    flag: 'GB',
    dir: 'ltr',
    dateFormat: 'MM/dd/yyyy',
    numberFormat: {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }
  },
  es: {
    name: 'Spanish',
    nativeName: 'Espanol',
    flag: 'ES',
    dir: 'ltr',
    dateFormat: 'dd/MM/yyyy',
    numberFormat: {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }
  },
  de: {
    name: 'German',
    nativeName: 'Deutsch',
    flag: 'DE',
    dir: 'ltr',
    dateFormat: 'dd.MM.yyyy',
    numberFormat: {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }
  }
};

// Future RTL languages configuration
export const futureRtlLocales = ['ar', 'he'] as const;

// Cookie and storage keys
export const LOCALE_COOKIE_NAME = 'MOQUP_LOCALE';
export const LOCALE_STORAGE_KEY = 'moqup_preferred_locale';

// Namespaces for translations
export const namespaces = ['common', 'dashboard', 'settings', 'emails', 'errors', 'auth'] as const;
export type Namespace = (typeof namespaces)[number];

/**
 * Check if a locale is valid
 */
export function isValidLocale(locale: string): locale is Locale {
  return locales.includes(locale as Locale);
}

/**
 * Get locale from Accept-Language header
 */
export function getLocaleFromHeader(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return defaultLocale;

  // Parse Accept-Language header
  // Format: "fr-FR,fr;q=0.9,en;q=0.8"
  const languages = acceptLanguage
    .split(',')
    .map(lang => {
      const [code, qValue] = lang.trim().split(';q=');
      return {
        code: code.split('-')[0].toLowerCase(), // Get primary language code
        quality: qValue ? parseFloat(qValue) : 1
      };
    })
    .sort((a, b) => b.quality - a.quality);

  // Find first matching locale
  for (const lang of languages) {
    if (isValidLocale(lang.code)) {
      return lang.code;
    }
  }

  return defaultLocale;
}

/**
 * Map country codes to likely locale preferences
 */
export const countryToLocale: Record<string, Locale> = {
  FR: 'fr',
  BE: 'fr',
  CH: 'fr', // Could also be German
  CA: 'fr', // Could also be English
  MC: 'fr',
  LU: 'fr',
  US: 'en',
  GB: 'en',
  AU: 'en',
  NZ: 'en',
  IE: 'en',
  ES: 'es',
  MX: 'es',
  AR: 'es',
  CO: 'es',
  CL: 'es',
  PE: 'es',
  VE: 'es',
  DE: 'de',
  AT: 'de',
};

/**
 * Get locale from country code
 */
export function getLocaleFromCountry(countryCode: string | null): Locale {
  if (!countryCode) return defaultLocale;
  const upperCountry = countryCode.toUpperCase();
  return countryToLocale[upperCountry] || defaultLocale;
}
