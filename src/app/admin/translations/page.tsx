'use client';

/**
 * Translation Admin Interface
 *
 * - View all translation keys
 * - See missing translations
 * - Edit translations inline
 * - Export/Import translations
 */

import { useState, useEffect, useMemo } from 'react';
import { locales, type Locale, localeConfig, namespaces, type Namespace } from '@/i18n/config';

interface TranslationData {
  [locale: string]: {
    [namespace: string]: Record<string, unknown>;
  };
}

interface FlattenedTranslation {
  key: string;
  namespace: string;
  values: Record<Locale, string | undefined>;
  isMissing: Locale[];
}

/**
 * Flatten nested object to dot notation keys
 */
function flattenObject(
  obj: Record<string, unknown>,
  prefix = ''
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value as Record<string, unknown>, newKey));
    } else {
      result[newKey] = String(value);
    }
  }

  return result;
}

/**
 * Get all unique keys from all locales
 */
function getAllKeys(data: TranslationData, namespace: string): string[] {
  const keysSet = new Set<string>();

  for (const locale of locales) {
    const nsData = data[locale]?.[namespace];
    if (nsData) {
      const flattened = flattenObject(nsData);
      Object.keys(flattened).forEach((key) => keysSet.add(key));
    }
  }

  return Array.from(keysSet).sort();
}

/**
 * Get value for a key in a specific locale
 */
function getValue(
  data: TranslationData,
  locale: Locale,
  namespace: string,
  key: string
): string | undefined {
  const nsData = data[locale]?.[namespace];
  if (!nsData) return undefined;

  const flattened = flattenObject(nsData);
  return flattened[key];
}

export default function TranslationsAdminPage() {
  const [translations, setTranslations] = useState<TranslationData>({});
  const [selectedNamespace, setSelectedNamespace] = useState<Namespace>('common');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMissingOnly, setShowMissingOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load translations
  useEffect(() => {
    async function loadTranslations() {
      setIsLoading(true);
      setError(null);

      try {
        const data: TranslationData = {};

        for (const locale of locales) {
          try {
            const messages = await import(`@/i18n/messages/${locale}.json`);
            data[locale] = messages.default;
          } catch {
            console.warn(`Failed to load translations for locale: ${locale}`);
            data[locale] = {};
          }
        }

        setTranslations(data);
      } catch (err) {
        setError('Failed to load translations');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }

    loadTranslations();
  }, []);

  // Process translations into flat list
  const flattenedTranslations = useMemo<FlattenedTranslation[]>(() => {
    const keys = getAllKeys(translations, selectedNamespace);

    return keys.map((key) => {
      const values: Record<Locale, string | undefined> = {} as Record<Locale, string | undefined>;
      const isMissing: Locale[] = [];

      for (const locale of locales) {
        const value = getValue(translations, locale, selectedNamespace, key);
        values[locale] = value;
        if (value === undefined) {
          isMissing.push(locale);
        }
      }

      return {
        key,
        namespace: selectedNamespace,
        values,
        isMissing,
      };
    });
  }, [translations, selectedNamespace]);

  // Filter translations
  const filteredTranslations = useMemo(() => {
    let result = flattenedTranslations;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.key.toLowerCase().includes(query) ||
          Object.values(t.values).some((v) => v?.toLowerCase().includes(query))
      );
    }

    if (showMissingOnly) {
      result = result.filter((t) => t.isMissing.length > 0);
    }

    return result;
  }, [flattenedTranslations, searchQuery, showMissingOnly]);

  // Stats
  const stats = useMemo(() => {
    const total = flattenedTranslations.length;
    const missing = flattenedTranslations.filter((t) => t.isMissing.length > 0).length;
    const complete = total - missing;

    return { total, missing, complete };
  }, [flattenedTranslations]);

  // Export translations
  const handleExport = (locale: Locale) => {
    const data = translations[locale];
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${locale}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export all translations
  const handleExportAll = () => {
    const blob = new Blob([JSON.stringify(translations, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'translations.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-gray-600 dark:text-gray-400">Loading translations...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-red-600 dark:text-red-400">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Translation Manager
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage translations across all supported languages
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Keys</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
            <div className="text-2xl font-bold text-green-600">{stats.complete}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Complete</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
            <div className="text-2xl font-bold text-amber-600">{stats.missing}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Missing</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
            <div className="text-2xl font-bold text-violet-600">{locales.length}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Languages</div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            {/* Namespace selector */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                Namespace
              </label>
              <select
                value={selectedNamespace}
                onChange={(e) => setSelectedNamespace(e.target.value as Namespace)}
                className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm"
              >
                {namespaces.map((ns) => (
                  <option key={ns} value={ns}>
                    {ns}
                  </option>
                ))}
              </select>
            </div>

            {/* Search */}
            <div className="flex-1 max-w-md">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                Search
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search keys or values..."
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm"
              />
            </div>

            {/* Filter */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                Filter
              </label>
              <label className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={showMissingOnly}
                  onChange={(e) => setShowMissingOnly(e.target.checked)}
                  className="rounded"
                />
                <span>Missing only</span>
              </label>
            </div>

            {/* Export */}
            <div className="ml-auto">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                Export
              </label>
              <div className="flex items-center gap-2">
                {locales.map((locale) => (
                  <button
                    key={locale}
                    onClick={() => handleExport(locale)}
                    className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
                    title={`Export ${localeConfig[locale].nativeName}`}
                  >
                    {locale.toUpperCase()}
                  </button>
                ))}
                <button
                  onClick={handleExportAll}
                  className="px-3 py-2 text-sm bg-violet-600 text-white hover:bg-violet-700 rounded-lg transition-colors"
                >
                  Export All
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Translations Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-64">
                    Key
                  </th>
                  {locales.map((locale) => (
                    <th
                      key={locale}
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                    >
                      <div className="flex items-center gap-2">
                        <span>{localeConfig[locale].flag}</span>
                        <span>{localeConfig[locale].nativeName}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredTranslations.map((translation) => (
                  <tr
                    key={translation.key}
                    className={
                      translation.isMissing.length > 0
                        ? 'bg-amber-50 dark:bg-amber-900/10'
                        : ''
                    }
                  >
                    <td className="px-4 py-3 text-sm font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                      {translation.key}
                    </td>
                    {locales.map((locale) => (
                      <td
                        key={locale}
                        className={`px-4 py-3 text-sm ${
                          translation.isMissing.includes(locale)
                            ? 'text-red-500 italic'
                            : 'text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        {translation.values[locale] || (
                          <span className="text-red-500">Missing</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredTranslations.length === 0 && (
            <div className="px-4 py-12 text-center text-gray-500 dark:text-gray-400">
              No translations found
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="mt-6 text-sm text-gray-600 dark:text-gray-400">
          Showing {filteredTranslations.length} of {flattenedTranslations.length} keys in{' '}
          <strong>{selectedNamespace}</strong> namespace
        </div>
      </div>
    </div>
  );
}
