/**
 * i18n Utility Functions
 *
 * - String interpolation
 * - Pluralization
 * - Date/Number formatting
 * - RTL support utilities
 */

import { Locale, localeConfig, defaultLocale } from './config';

type TranslationParams = Record<string, string | number>;

/**
 * Interpolate variables in a translation string
 * Example: "Hello {name}" + { name: "John" } => "Hello John"
 */
export function interpolate(text: string, params: TranslationParams = {}): string {
  return text.replace(/{(\w+)}/g, (match, key) => {
    return params[key]?.toString() ?? match;
  });
}

/**
 * Handle pluralization
 * Supports: { one: "1 item", other: "{count} items" }
 */
export function pluralize(
  translations: { one: string; other: string; zero?: string },
  count: number,
  params: TranslationParams = {}
): string {
  let text: string;

  if (count === 0 && translations.zero) {
    text = translations.zero;
  } else if (count === 1) {
    text = translations.one;
  } else {
    text = translations.other;
  }

  return interpolate(text, { count, ...params });
}

/**
 * Get nested value from object using dot notation
 * Example: get({ a: { b: "value" } }, "a.b") => "value"
 */
export function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce((current: unknown, key) => {
    if (current && typeof current === 'object') {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

/**
 * Format a date according to locale
 */
export function formatDate(
  date: Date | string | number,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions
): string {
  const dateObj = date instanceof Date ? date : new Date(date);

  // Map our locale codes to full locale codes
  const localeMap: Record<Locale, string> = {
    fr: 'fr-FR',
    en: 'en-US',
    es: 'es-ES',
    de: 'de-DE',
  };

  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options,
  };

  return new Intl.DateTimeFormat(localeMap[locale], defaultOptions).format(dateObj);
}

/**
 * Format a date relative to now (e.g., "2 hours ago")
 */
export function formatRelativeDate(
  date: Date | string | number,
  locale: Locale
): string {
  const dateObj = date instanceof Date ? date : new Date(date);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);

  const localeMap: Record<Locale, string> = {
    fr: 'fr-FR',
    en: 'en-US',
    es: 'es-ES',
    de: 'de-DE',
  };

  const rtf = new Intl.RelativeTimeFormat(localeMap[locale], { numeric: 'auto' });

  if (diffInSeconds < 60) {
    return rtf.format(-diffInSeconds, 'second');
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return rtf.format(-diffInMinutes, 'minute');
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return rtf.format(-diffInHours, 'hour');
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return rtf.format(-diffInDays, 'day');
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return rtf.format(-diffInMonths, 'month');
  }

  const diffInYears = Math.floor(diffInMonths / 12);
  return rtf.format(-diffInYears, 'year');
}

/**
 * Format a number according to locale
 */
export function formatNumber(
  num: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions
): string {
  const localeMap: Record<Locale, string> = {
    fr: 'fr-FR',
    en: 'en-US',
    es: 'es-ES',
    de: 'de-DE',
  };

  const mergedOptions = {
    ...localeConfig[locale].numberFormat,
    ...options,
  };

  return new Intl.NumberFormat(localeMap[locale], mergedOptions).format(num);
}

/**
 * Format currency according to locale
 */
export function formatCurrency(
  amount: number,
  locale: Locale,
  currency: string = 'EUR'
): string {
  const localeMap: Record<Locale, string> = {
    fr: 'fr-FR',
    en: 'en-US',
    es: 'es-ES',
    de: 'de-DE',
  };

  return new Intl.NumberFormat(localeMap[locale], {
    style: 'currency',
    currency,
  }).format(amount);
}

/**
 * Format a percentage
 */
export function formatPercent(
  value: number,
  locale: Locale,
  decimals: number = 0
): string {
  const localeMap: Record<Locale, string> = {
    fr: 'fr-FR',
    en: 'en-US',
    es: 'es-ES',
    de: 'de-DE',
  };

  return new Intl.NumberFormat(localeMap[locale], {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Get text direction for locale
 */
export function getDirection(locale: Locale): 'ltr' | 'rtl' {
  return localeConfig[locale]?.dir || 'ltr';
}

/**
 * Check if locale is RTL
 */
export function isRtl(locale: Locale): boolean {
  return getDirection(locale) === 'rtl';
}

/**
 * Generate CSS class names for RTL support
 */
export function getRtlClasses(locale: Locale): string {
  return isRtl(locale) ? 'rtl' : 'ltr';
}

/**
 * Create a translation function with bound locale and messages
 */
export function createTranslator(messages: Record<string, unknown>, locale: Locale = defaultLocale) {
  return function t(
    key: string,
    params?: TranslationParams
  ): string {
    const value = getNestedValue(messages, key);

    if (value === undefined) {
      console.warn(`[i18n] Missing translation: "${key}" for locale "${locale}"`);
      return key;
    }

    // Handle pluralization
    if (typeof value === 'object' && value !== null && ('one' in value || 'other' in value)) {
      const count = params?.count;
      if (typeof count === 'number') {
        return pluralize(
          value as { one: string; other: string; zero?: string },
          count,
          params
        );
      }
    }

    if (typeof value !== 'string') {
      console.warn(`[i18n] Translation for "${key}" is not a string`);
      return key;
    }

    return params ? interpolate(value, params) : value;
  };
}

/**
 * List formatter for arrays (e.g., "A, B, and C")
 */
export function formatList(
  items: string[],
  locale: Locale,
  type: 'conjunction' | 'disjunction' = 'conjunction'
): string {
  const localeMap: Record<Locale, string> = {
    fr: 'fr-FR',
    en: 'en-US',
    es: 'es-ES',
    de: 'de-DE',
  };

  return new Intl.ListFormat(localeMap[locale], {
    style: 'long',
    type,
  }).format(items);
}

/**
 * Format bytes to human-readable string
 */
export function formatBytes(bytes: number, locale: Locale, decimals: number = 2): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  const value = parseFloat((bytes / Math.pow(k, i)).toFixed(decimals));

  return `${formatNumber(value, locale, { maximumFractionDigits: decimals })} ${sizes[i]}`;
}
