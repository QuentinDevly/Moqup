/**
 * Server-side Translation Utilities
 *
 * For use in Server Components and API routes
 */

import { cookies, headers } from 'next/headers';
import {
  Locale,
  defaultLocale,
  isValidLocale,
  getLocaleFromHeader,
  LOCALE_COOKIE_NAME,
} from './config';
import { getMessages, getNamespacedMessages } from './request';
import { createTranslator, interpolate, pluralize } from './utils';

type TranslationParams = Record<string, string | number>;

/**
 * Get translations for server components
 */
export async function getTranslations(namespace?: string) {
  const locale = await getServerLocale();
  const messages = namespace
    ? await getNamespacedMessages(locale, namespace)
    : await getMessages(locale);

  const t = createTranslator(
    namespace ? { [namespace]: messages } : messages,
    locale
  );

  // If namespace is provided, create a scoped translator
  const scopedT = namespace
    ? (key: string, params?: TranslationParams) => t(`${namespace}.${key}`, params)
    : t;

  return {
    t: scopedT,
    locale,
    messages,
  };
}

/**
 * Get locale from server context
 */
export async function getServerLocale(): Promise<Locale> {
  // Try cookie first
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE_NAME);

  if (localeCookie?.value && isValidLocale(localeCookie.value)) {
    return localeCookie.value;
  }

  // Try Accept-Language header
  const headersList = await headers();
  const acceptLanguage = headersList.get('accept-language');

  return getLocaleFromHeader(acceptLanguage);
}

/**
 * Create a translator for a specific locale (useful for emails, notifications)
 */
export async function createServerTranslator(locale: Locale) {
  const messages = await getMessages(locale);
  return createTranslator(messages, locale);
}

/**
 * Translate a single key on the server
 */
export async function translateKey(
  key: string,
  params?: TranslationParams,
  locale?: Locale
): Promise<string> {
  const targetLocale = locale || (await getServerLocale());
  const messages = await getMessages(targetLocale);
  const t = createTranslator(messages, targetLocale);
  return t(key, params);
}

/**
 * Translate multiple keys at once
 */
export async function translateKeys(
  keys: string[],
  locale?: Locale
): Promise<Record<string, string>> {
  const targetLocale = locale || (await getServerLocale());
  const messages = await getMessages(targetLocale);
  const t = createTranslator(messages, targetLocale);

  const result: Record<string, string> = {};
  for (const key of keys) {
    result[key] = t(key);
  }

  return result;
}

/**
 * Get all translations for a namespace (useful for passing to client)
 */
export async function getNamespaceTranslations(
  namespace: string,
  locale?: Locale
): Promise<Record<string, unknown>> {
  const targetLocale = locale || (await getServerLocale());
  return getNamespacedMessages(targetLocale, namespace);
}

/**
 * Check if a translation key exists
 */
export async function hasTranslation(
  key: string,
  locale?: Locale
): Promise<boolean> {
  const targetLocale = locale || (await getServerLocale());
  const messages = await getMessages(targetLocale);

  const parts = key.split('.');
  let current: unknown = messages;

  for (const part of parts) {
    if (typeof current !== 'object' || current === null) {
      return false;
    }
    current = (current as Record<string, unknown>)[part];
  }

  return current !== undefined;
}
