'use client';

/**
 * useTranslation Hook
 *
 * Provides translation functions for client components
 * Supports namespaces and all i18n utilities
 */

import { useCallback, useMemo } from 'react';
import { useI18n, useNamespace } from '@/i18n/context';
import { Locale, Namespace, localeConfig, locales } from '@/i18n/config';

type TranslationParams = Record<string, string | number>;

/**
 * Main translation hook
 */
export function useTranslation(namespace?: Namespace) {
  const i18n = namespace ? useNamespace(namespace) : useI18n();

  return {
    ...i18n,
    // Alias for convenience
    translate: i18n.t,
  };
}

/**
 * Hook for locale management
 */
export function useLocale() {
  const { locale, setLocale, dir, isRtl } = useI18n();

  const config = useMemo(() => localeConfig[locale], [locale]);

  const availableLocales = useMemo(
    () =>
      locales.map((l) => ({
        code: l,
        ...localeConfig[l],
      })),
    []
  );

  return {
    locale,
    setLocale,
    config,
    dir,
    isRtl,
    availableLocales,
  };
}

/**
 * Hook for date formatting
 */
export function useDateFormatter() {
  const { formatDate, formatRelativeDate, locale } = useI18n();

  const formatShortDate = useCallback(
    (date: Date | string | number) =>
      formatDate(date, { year: 'numeric', month: 'short', day: 'numeric' }),
    [formatDate]
  );

  const formatLongDate = useCallback(
    (date: Date | string | number) =>
      formatDate(date, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }),
    [formatDate]
  );

  const formatTime = useCallback(
    (date: Date | string | number) =>
      formatDate(date, { hour: '2-digit', minute: '2-digit' }),
    [formatDate]
  );

  const formatDateTime = useCallback(
    (date: Date | string | number) =>
      formatDate(date, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    [formatDate]
  );

  return {
    locale,
    formatDate,
    formatRelativeDate,
    formatShortDate,
    formatLongDate,
    formatTime,
    formatDateTime,
  };
}

/**
 * Hook for number formatting
 */
export function useNumberFormatter() {
  const { formatNumber, formatCurrency, formatPercent, formatBytes, locale } = useI18n();

  const formatCompact = useCallback(
    (num: number) =>
      formatNumber(num, { notation: 'compact', compactDisplay: 'short' }),
    [formatNumber]
  );

  const formatInteger = useCallback(
    (num: number) =>
      formatNumber(num, { maximumFractionDigits: 0 }),
    [formatNumber]
  );

  const formatDecimal = useCallback(
    (num: number, decimals: number = 2) =>
      formatNumber(num, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }),
    [formatNumber]
  );

  return {
    locale,
    formatNumber,
    formatCurrency,
    formatPercent,
    formatBytes,
    formatCompact,
    formatInteger,
    formatDecimal,
  };
}

/**
 * Hook for pluralization
 */
export function usePlural() {
  const { t, locale } = useI18n();

  const plural = useCallback(
    (key: string, count: number, params?: TranslationParams) => {
      return t(key, { count, ...params });
    },
    [t]
  );

  return {
    locale,
    plural,
  };
}

/**
 * Hook for getting SEO-friendly translations
 */
export function useSeoTranslations(page: string) {
  const { t, locale } = useI18n();

  const seo = useMemo(
    () => ({
      title: t(`seo.${page}.title`),
      description: t(`seo.${page}.description`),
      locale,
    }),
    [t, page, locale]
  );

  return seo;
}

export default useTranslation;
