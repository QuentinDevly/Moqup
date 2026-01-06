import { redirect } from 'next/navigation';
import { isValidLocale, type Locale } from '@/i18n/config';

interface LocaleHomeProps {
  params: Promise<{ locale: string }>;
}

/**
 * Locale-prefixed home page
 * Redirects to the main marketing page or dashboard based on auth
 */
export default async function LocaleHomePage({ params }: LocaleHomeProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    redirect('/fr');
  }

  // For now, redirect to the non-localized home page
  // In production, this would render the localized home page
  // or redirect based on authentication status
  redirect('/');
}
