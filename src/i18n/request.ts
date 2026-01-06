/**
 * Server-side i18n request handling
 *
 * Functions for getting locale from request context
 */

import { cookies, headers } from 'next/headers';
import {
  Locale,
  defaultLocale,
  isValidLocale,
  getLocaleFromHeader,
  getLocaleFromCountry,
  LOCALE_COOKIE_NAME,
} from './config';

/**
 * Get the current locale from request context
 * Priority: Cookie > Accept-Language > Geolocation > Default
 */
export async function getRequestLocale(): Promise<Locale> {
  // 1. Check cookie first (user preference)
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE_NAME);

  if (localeCookie?.value && isValidLocale(localeCookie.value)) {
    return localeCookie.value;
  }

  // 2. Check Accept-Language header
  const headersList = await headers();
  const acceptLanguage = headersList.get('accept-language');
  const headerLocale = getLocaleFromHeader(acceptLanguage);

  if (headerLocale !== defaultLocale) {
    return headerLocale;
  }

  // 3. Try geolocation from Vercel headers or similar
  const country = headersList.get('x-vercel-ip-country') ||
                  headersList.get('cf-ipcountry') || // Cloudflare
                  headersList.get('x-country'); // Generic

  if (country) {
    const geoLocale = getLocaleFromCountry(country);
    if (geoLocale !== defaultLocale) {
      return geoLocale;
    }
  }

  // 4. Fall back to Accept-Language result or default
  return headerLocale;
}

/**
 * Get messages for a specific locale
 */
export async function getMessages(locale: Locale) {
  try {
    const messages = await import(`./messages/${locale}.json`);
    return messages.default;
  } catch {
    // Fallback to default locale if file not found
    const messages = await import(`./messages/${defaultLocale}.json`);
    return messages.default;
  }
}

/**
 * Get messages for a specific namespace
 */
export async function getNamespacedMessages(locale: Locale, namespace: string) {
  const messages = await getMessages(locale);
  return messages[namespace] || {};
}
