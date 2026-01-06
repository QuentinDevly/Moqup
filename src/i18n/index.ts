/**
 * i18n Module Entry Point
 *
 * Re-exports all i18n functionality for easy imports
 */

// Configuration
export {
  locales,
  defaultLocale,
  localeConfig,
  namespaces,
  isValidLocale,
  getLocaleFromHeader,
  getLocaleFromCountry,
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  type Locale,
  type Namespace,
} from './config';

// Server-side request handling
export {
  getRequestLocale,
  getMessages,
  getNamespacedMessages,
} from './request';

// Client-side context and provider
export {
  I18nProvider,
  useI18n,
  useNamespace,
} from './context';

// Utilities
export {
  interpolate,
  pluralize,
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
  getRtlClasses,
  createTranslator,
} from './utils';

// Server-side utilities
export {
  getTranslations,
  getServerLocale,
  createServerTranslator,
  translateKey,
  translateKeys,
  getNamespaceTranslations,
  hasTranslation,
} from './server';

// Email translations
export {
  getEmailContent,
  getWelcomeEmail,
  getProjectInviteEmail,
  getNewAnnotationEmail,
  getAnnotationReplyEmail,
  getPasswordResetEmail,
  getWeeklyDigestEmail,
  getUserLocale,
  type EmailTemplateKey,
} from './email';
