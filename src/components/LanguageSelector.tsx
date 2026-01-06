'use client';

/**
 * Language Selector Component
 *
 * Dropdown with flags and language names
 * Changes locale instantly without page reload
 */

import { useState, useRef, useEffect } from 'react';
import { useLocale, useTranslation } from '@/hooks/useTranslation';
import { Locale, localeConfig } from '@/i18n/config';

// Country flag emoji component
function Flag({ code }: { code: string }) {
  // Convert country code to regional indicator symbols (flag emoji)
  const flagEmoji = code
    .toUpperCase()
    .split('')
    .map((char) => String.fromCodePoint(char.charCodeAt(0) + 127397))
    .join('');

  return <span className="text-lg leading-none">{flagEmoji}</span>;
}

interface LanguageSelectorProps {
  variant?: 'dropdown' | 'inline' | 'minimal';
  showFlags?: boolean;
  showNativeName?: boolean;
  className?: string;
}

export default function LanguageSelector({
  variant = 'dropdown',
  showFlags = true,
  showNativeName = true,
  className = '',
}: LanguageSelectorProps) {
  const { locale, setLocale, availableLocales } = useLocale();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdown on escape key
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  const currentLocale = localeConfig[locale];

  const handleLocaleChange = (newLocale: Locale) => {
    setLocale(newLocale);
    setIsOpen(false);

    // Update URL to reflect the new locale
    const currentPath = window.location.pathname;
    const pathWithoutLocale = currentPath.replace(/^\/[a-z]{2}(\/|$)/, '/');
    const newPath = `/${newLocale}${pathWithoutLocale === '/' ? '' : pathWithoutLocale}`;

    // Use replaceState to avoid adding to browser history
    window.history.replaceState(null, '', newPath + window.location.search);
  };

  // Minimal variant - just flags
  if (variant === 'minimal') {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        {availableLocales.map((loc) => (
          <button
            key={loc.code}
            onClick={() => handleLocaleChange(loc.code)}
            className={`p-1.5 rounded-md transition-colors ${
              loc.code === locale
                ? 'bg-violet-100 dark:bg-violet-900/30'
                : 'hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
            aria-label={loc.nativeName}
            title={loc.nativeName}
          >
            <Flag code={loc.flag} />
          </button>
        ))}
      </div>
    );
  }

  // Inline variant - horizontal list
  if (variant === 'inline') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        {availableLocales.map((loc, index) => (
          <div key={loc.code} className="flex items-center">
            {index > 0 && <span className="text-gray-300 dark:text-gray-600 mx-2">|</span>}
            <button
              onClick={() => handleLocaleChange(loc.code)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors ${
                loc.code === locale
                  ? 'text-violet-600 dark:text-violet-400 font-medium'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              {showFlags && <Flag code={loc.flag} />}
              <span className="text-sm">{showNativeName ? loc.nativeName : loc.name}</span>
            </button>
          </div>
        ))}
      </div>
    );
  }

  // Dropdown variant (default)
  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={t('common.changeLanguage')}
      >
        {showFlags && <Flag code={currentLocale.flag} />}
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {showNativeName ? currentLocale.nativeName : currentLocale.name}
        </span>
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          className="absolute top-full left-0 mt-1 w-48 py-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50"
          role="listbox"
          aria-label={t('common.language')}
        >
          {availableLocales.map((loc) => (
            <button
              key={loc.code}
              onClick={() => handleLocaleChange(loc.code)}
              className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                loc.code === locale
                  ? 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
              role="option"
              aria-selected={loc.code === locale}
            >
              {showFlags && <Flag code={loc.flag} />}
              <div className="flex flex-col">
                <span className="text-sm font-medium">{loc.nativeName}</span>
                {showNativeName && loc.nativeName !== loc.name && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">{loc.name}</span>
                )}
              </div>
              {loc.code === locale && (
                <svg
                  className="w-4 h-4 ml-auto text-violet-600 dark:text-violet-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Simple language switch link for navigation
 */
export function LanguageLink({
  locale: targetLocale,
  children,
  className = '',
}: {
  locale: Locale;
  children: React.ReactNode;
  className?: string;
}) {
  const { setLocale, locale: currentLocale } = useLocale();

  const handleClick = () => {
    if (targetLocale !== currentLocale) {
      setLocale(targetLocale);

      // Update URL
      const currentPath = window.location.pathname;
      const pathWithoutLocale = currentPath.replace(/^\/[a-z]{2}(\/|$)/, '/');
      const newPath = `/${targetLocale}${pathWithoutLocale === '/' ? '' : pathWithoutLocale}`;
      window.history.replaceState(null, '', newPath + window.location.search);
    }
  };

  return (
    <button onClick={handleClick} className={className}>
      {children}
    </button>
  );
}
