import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import {
  locales,
  defaultLocale,
  isValidLocale,
  getLocaleFromHeader,
  getLocaleFromCountry,
  LOCALE_COOKIE_NAME,
  type Locale,
} from '@/i18n/config';

/**
 * Get the preferred locale from request
 * Priority: URL param > Cookie > Accept-Language > Geolocation > Default
 */
function getPreferredLocale(request: NextRequest): Locale {
  // 1. Check URL parameter (?lang=fr)
  const langParam = request.nextUrl.searchParams.get('lang');
  if (langParam && isValidLocale(langParam)) {
    return langParam;
  }

  // 2. Check cookie
  const localeCookie = request.cookies.get(LOCALE_COOKIE_NAME);
  if (localeCookie?.value && isValidLocale(localeCookie.value)) {
    return localeCookie.value;
  }

  // 3. Check Accept-Language header
  const acceptLanguage = request.headers.get('accept-language');
  const headerLocale = getLocaleFromHeader(acceptLanguage);
  if (headerLocale !== defaultLocale) {
    return headerLocale;
  }

  // 4. Check geolocation (Vercel, Cloudflare)
  const country =
    request.headers.get('x-vercel-ip-country') ||
    request.headers.get('cf-ipcountry') ||
    request.headers.get('x-country');

  if (country) {
    const geoLocale = getLocaleFromCountry(country);
    if (geoLocale !== defaultLocale) {
      return geoLocale;
    }
  }

  // 5. Return header result or default
  return headerLocale;
}

/**
 * Check if the pathname already has a locale prefix
 */
function pathnameHasLocale(pathname: string): boolean {
  return locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );
}

/**
 * Get locale from pathname
 */
function getLocaleFromPathname(pathname: string): Locale | null {
  const segments = pathname.split('/');
  const potentialLocale = segments[1];
  return isValidLocale(potentialLocale) ? potentialLocale : null;
}

export async function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';
  const url = request.nextUrl.clone();
  const { pathname } = url;

  // Production domains
  const MAIN_DOMAIN = 'moqup.io';
  const isLocalhost = hostname.includes('localhost') || hostname.includes('127.0.0.1');

  // Skip static files and API routes for locale handling
  const shouldSkipLocale =
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/s/') ||
    pathname.startsWith('/d/') ||
    pathname.includes('.') || // Static files
    pathname.startsWith('/share/');

  // Check if this is a subdomain request
  if (!isLocalhost && hostname.endsWith(`.${MAIN_DOMAIN}`)) {
    const subdomain = hostname.replace(`.${MAIN_DOMAIN}`, '');

    // Skip www
    if (subdomain === 'www') {
      // Handle locale for www subdomain
      if (!shouldSkipLocale) {
        return handleLocaleRedirect(request, url, pathname);
      }
      return updateSession(request);
    }

    // Rewrite to /s/[subdomain] route which will handle the workspace lookup
    url.pathname = `/s/${subdomain}${pathname}`;
    return NextResponse.rewrite(url);
  }

  // Check if this might be a custom domain (not main domain, not localhost)
  if (!isLocalhost && !hostname.includes(MAIN_DOMAIN)) {
    // Rewrite to /d/[domain] route which will handle custom domain lookup
    url.pathname = `/d/${encodeURIComponent(hostname)}${pathname}`;
    return NextResponse.rewrite(url);
  }

  // Handle locale for main domain (skip on localhost for simpler dev)
  if (!shouldSkipLocale && !isLocalhost) {
    return handleLocaleRedirect(request, url, pathname);
  }

  // Normal routing for main domain
  return updateSession(request);
}

/**
 * Handle locale-based redirects and cookie setting
 */
async function handleLocaleRedirect(
  request: NextRequest,
  url: URL,
  pathname: string
) {
  const preferredLocale = getPreferredLocale(request);
  const currentLocale = getLocaleFromPathname(pathname);
  const hasLocale = pathnameHasLocale(pathname);

  // If URL has a lang param, set cookie and redirect without param
  const langParam = url.searchParams.get('lang');
  if (langParam && isValidLocale(langParam)) {
    url.searchParams.delete('lang');

    // Redirect to locale-prefixed URL if not already
    if (!hasLocale) {
      url.pathname = `/${langParam}${pathname}`;
    } else if (currentLocale !== langParam) {
      // Replace current locale with new one
      const pathWithoutLocale = pathname.replace(/^\/[a-z]{2}(\/|$)/, '/');
      url.pathname = `/${langParam}${pathWithoutLocale === '/' ? '' : pathWithoutLocale}`;
    }

    const response = NextResponse.redirect(url);
    response.cookies.set(LOCALE_COOKIE_NAME, langParam, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax',
    });
    return response;
  }

  // If no locale in URL, redirect to preferred locale
  if (!hasLocale) {
    url.pathname = `/${preferredLocale}${pathname === '/' ? '' : pathname}`;
    const response = NextResponse.redirect(url);
    response.cookies.set(LOCALE_COOKIE_NAME, preferredLocale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax',
    });
    return response;
  }

  // Update session and set locale cookie if needed
  const response = await updateSession(request);

  // Ensure cookie is set for the current URL locale
  if (currentLocale && currentLocale !== request.cookies.get(LOCALE_COOKIE_NAME)?.value) {
    response.cookies.set(LOCALE_COOKIE_NAME, currentLocale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax',
    });
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
