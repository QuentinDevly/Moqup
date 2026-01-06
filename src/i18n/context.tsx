'use client';

/**
 * i18n Context and Provider
 *
 * Provides translation functions and locale management
 * to all client components
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import {
  Locale,
  defaultLocale,
  locales,
  isValidLocale,
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
} from './config';
import {
  createTranslator,
  getNestedValue,
  formatDate,
  formatRelativeDate,
  formatNumber,
  formatCurrency,
  formatPercent,
  formatList,
  formatBytes,
  getDirection,
  isRtl,
} from './utils';

type TranslationParams = Record<string, string | number>;

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: TranslationParams) => string;
  formatDate: (date: Date | string | number, options?: Intl.DateTimeFormatOptions) => string;
  formatRelativeDate: (date: Date | string | number) => string;
  formatNumber: (num: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrency: (amount: number, currency?: string) => string;
  formatPercent: (value: number, decimals?: number) => string;
  formatList: (items: string[], type?: 'conjunction' | 'disjunction') => string;
  formatBytes: (bytes: number, decimals?: number) => string;
  dir: 'ltr' | 'rtl';
  isRtl: boolean;
  messages: Record<string, unknown>;
}

const I18nContext = createContext<I18nContextType | null>(null);

interface I18nProviderProps {
  children: React.ReactNode;
  initialLocale?: Locale;
  initialMessages: Record<string, unknown>;
}

/**
 * Load messages dynamically for a locale
 */
async function loadMessages(locale: Locale): Promise<Record<string, unknown>> {
  try {
    const messages = await import(`./messages/${locale}.json`);
    return messages.default;
  } catch {
    console.warn(`[i18n] Failed to load messages for locale: ${locale}`);
    const fallback = await import(`./messages/${defaultLocale}.json`);
    return fallback.default;
  }
}

/**
 * Save locale preference to cookie and localStorage
 */
function saveLocalePreference(locale: Locale) {
  // Save to cookie (for server-side reading)
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;

  // Save to localStorage (for client-side persistence)
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore localStorage errors
  }
}

/**
 * Get locale from localStorage
 */
function getStoredLocale(): Locale | null {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored && isValidLocale(stored)) {
      return stored;
    }
  } catch {
    // Ignore localStorage errors
  }
  return null;
}

export function I18nProvider({
  children,
  initialLocale,
  initialMessages,
}: I18nProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale || defaultLocale);
  const [messages, setMessages] = useState<Record<string, unknown>>(initialMessages);
  const [isLoading, setIsLoading] = useState(false);

  // Check for stored locale preference on mount
  useEffect(() => {
    const storedLocale = getStoredLocale();
    if (storedLocale && storedLocale !== locale) {
      setLocale(storedLocale);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update document direction when locale changes
  useEffect(() => {
    document.documentElement.dir = getDirection(locale);
    document.documentElement.lang = locale;
  }, [locale]);

  // Set locale and load messages
  const setLocale = useCallback(async (newLocale: Locale) => {
    if (!locales.includes(newLocale)) {
      console.warn(`[i18n] Invalid locale: ${newLocale}`);
      return;
    }

    if (newLocale === locale) return;

    setIsLoading(true);

    try {
      const newMessages = await loadMessages(newLocale);
      setMessages(newMessages);
      setLocaleState(newLocale);
      saveLocalePreference(newLocale);
    } catch (error) {
      console.error('[i18n] Failed to change locale:', error);
    } finally {
      setIsLoading(false);
    }
  }, [locale]);

  // Create memoized translator function
  const t = useMemo(() => createTranslator(messages, locale), [messages, locale]);

  // Create bound formatting functions
  const boundFormatDate = useCallback(
    (date: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
      formatDate(date, locale, options),
    [locale]
  );

  const boundFormatRelativeDate = useCallback(
    (date: Date | string | number) => formatRelativeDate(date, locale),
    [locale]
  );

  const boundFormatNumber = useCallback(
    (num: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(num, locale, options),
    [locale]
  );

  const boundFormatCurrency = useCallback(
    (amount: number, currency?: string) => formatCurrency(amount, locale, currency),
    [locale]
  );

  const boundFormatPercent = useCallback(
    (value: number, decimals?: number) => formatPercent(value, locale, decimals),
    [locale]
  );

  const boundFormatList = useCallback(
    (items: string[], type?: 'conjunction' | 'disjunction') =>
      formatList(items, locale, type),
    [locale]
  );

  const boundFormatBytes = useCallback(
    (bytes: number, decimals?: number) => formatBytes(bytes, locale, decimals),
    [locale]
  );

  const contextValue = useMemo<I18nContextType>(
    () => ({
      locale,
      setLocale,
      t,
      formatDate: boundFormatDate,
      formatRelativeDate: boundFormatRelativeDate,
      formatNumber: boundFormatNumber,
      formatCurrency: boundFormatCurrency,
      formatPercent: boundFormatPercent,
      formatList: boundFormatList,
      formatBytes: boundFormatBytes,
      dir: getDirection(locale),
      isRtl: isRtl(locale),
      messages,
    }),
    [
      locale,
      setLocale,
      t,
      boundFormatDate,
      boundFormatRelativeDate,
      boundFormatNumber,
      boundFormatCurrency,
      boundFormatPercent,
      boundFormatList,
      boundFormatBytes,
      messages,
    ]
  );

  return (
    <I18nContext.Provider value={contextValue}>
      {isLoading ? (
        <div className="opacity-50 pointer-events-none">{children}</div>
      ) : (
        children
      )}
    </I18nContext.Provider>
  );
}

/**
 * Hook to access i18n context
 */
export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}

/**
 * Hook to get a specific namespace of translations
 */
export function useNamespace(namespace: string) {
  const { t, messages, ...rest } = useI18n();

  const namespacedT = useCallback(
    (key: string, params?: TranslationParams) => {
      return t(`${namespace}.${key}`, params);
    },
    [t, namespace]
  );

  const namespacedMessages = useMemo(() => {
    return (getNestedValue(messages, namespace) as Record<string, unknown>) || {};
  }, [messages, namespace]);

  return {
    ...rest,
    t: namespacedT,
    messages: namespacedMessages,
  };
}
