'use client';

/**
 * Translation Demo Component
 *
 * Demonstrates usage of the i18n system in client components
 */

import { useTranslation, useLocale, useDateFormatter, useNumberFormatter, usePlural } from '@/hooks/useTranslation';
import LanguageSelector from './LanguageSelector';

export default function TranslationDemo() {
  const { t } = useTranslation();
  const { locale, config } = useLocale();
  const { formatDate, formatRelativeDate, formatDateTime } = useDateFormatter();
  const { formatNumber, formatCurrency, formatPercent, formatBytes } = useNumberFormatter();
  const { plural } = usePlural();

  const now = new Date();
  const pastDate = new Date(now.getTime() - 3 * 60 * 60 * 1000); // 3 hours ago

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-8">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          i18n Demo
        </h1>

        {/* Language Selector */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Language Selector
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400">Dropdown:</label>
              <LanguageSelector variant="dropdown" className="mt-2" />
            </div>
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400">Inline:</label>
              <LanguageSelector variant="inline" className="mt-2" />
            </div>
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400">Minimal:</label>
              <LanguageSelector variant="minimal" className="mt-2" />
            </div>
          </div>
        </div>

        {/* Current Locale Info */}
        <div className="mb-8 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
            Current Locale
          </h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Code:</span>{' '}
              <span className="font-mono">{locale}</span>
            </div>
            <div>
              <span className="text-gray-500">Name:</span> {config.name}
            </div>
            <div>
              <span className="text-gray-500">Native Name:</span> {config.nativeName}
            </div>
            <div>
              <span className="text-gray-500">Direction:</span> {config.dir}
            </div>
          </div>
        </div>

        {/* Basic Translations */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Basic Translations
          </h2>
          <div className="space-y-2 text-gray-700 dark:text-gray-300">
            <p><strong>common.save:</strong> {t('common.save')}</p>
            <p><strong>common.cancel:</strong> {t('common.cancel')}</p>
            <p><strong>common.loading:</strong> {t('common.loading')}</p>
            <p><strong>auth.login:</strong> {t('auth.login')}</p>
            <p><strong>dashboard.title:</strong> {t('dashboard.title')}</p>
          </div>
        </div>

        {/* Interpolation */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Interpolation
          </h2>
          <div className="space-y-2 text-gray-700 dark:text-gray-300">
            <p><strong>dashboard.welcome:</strong> {t('dashboard.welcome', { name: 'Jean' })}</p>
            <p><strong>auth.verifyEmailSent:</strong> {t('auth.verifyEmailSent', { email: 'jean@example.com' })}</p>
          </div>
        </div>

        {/* Pluralization */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Pluralization
          </h2>
          <div className="space-y-2 text-gray-700 dark:text-gray-300">
            <p><strong>1 file:</strong> {plural('common.file', 1)}</p>
            <p><strong>5 files:</strong> {plural('common.file', 5)}</p>
            <p><strong>0 items:</strong> {plural('common.item', 0)}</p>
            <p><strong>1 item:</strong> {plural('common.item', 1)}</p>
            <p><strong>42 items:</strong> {plural('common.item', 42)}</p>
          </div>
        </div>

        {/* Date Formatting */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Date Formatting
          </h2>
          <div className="space-y-2 text-gray-700 dark:text-gray-300">
            <p><strong>Full date:</strong> {formatDate(now)}</p>
            <p><strong>Date time:</strong> {formatDateTime(now)}</p>
            <p><strong>Relative (3h ago):</strong> {formatRelativeDate(pastDate)}</p>
          </div>
        </div>

        {/* Number Formatting */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Number Formatting
          </h2>
          <div className="space-y-2 text-gray-700 dark:text-gray-300">
            <p><strong>Number (1234567.89):</strong> {formatNumber(1234567.89)}</p>
            <p><strong>Currency (99.99):</strong> {formatCurrency(99.99)}</p>
            <p><strong>Percent (0.4567):</strong> {formatPercent(0.4567, 1)}</p>
            <p><strong>Bytes (1536000):</strong> {formatBytes(1536000)}</p>
          </div>
        </div>

        {/* Nested Translations */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Nested Translations
          </h2>
          <div className="space-y-2 text-gray-700 dark:text-gray-300">
            <p><strong>settings.theme.light:</strong> {t('settings.theme.light')}</p>
            <p><strong>settings.theme.dark:</strong> {t('settings.theme.dark')}</p>
            <p><strong>projects.status.inReview:</strong> {t('projects.status.inReview')}</p>
            <p><strong>annotations.priority.high:</strong> {t('annotations.priority.high')}</p>
          </div>
        </div>

        {/* Error Messages */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Error Messages
          </h2>
          <div className="space-y-2 text-gray-700 dark:text-gray-300">
            <p><strong>errors.required:</strong> {t('errors.required')}</p>
            <p><strong>errors.invalidEmail:</strong> {t('errors.invalidEmail')}</p>
            <p><strong>errors.fileTooBig:</strong> {t('errors.fileTooBig', { size: '10 MB' })}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
