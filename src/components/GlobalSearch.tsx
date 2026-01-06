"use client";

import { useState, useRef, useEffect, useCallback, memo } from "react";
import { useRouter } from "next/navigation";
import { useSearch, type SearchResult } from "@/hooks/useSearch";
import { SearchResults, SearchResultsSkeleton } from "./SearchResults";

interface GlobalSearchProps {
  className?: string;
  placeholder?: string;
}

export const GlobalSearch = memo(function GlobalSearch({
  className = "",
  placeholder = "Rechercher...",
}: GlobalSearchProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    query,
    results,
    isLoading,
    error,
    hasResults,
    search,
    clear,
    recentSearches,
    saveToHistory,
    clearHistory,
  } = useSearch({
    debounceMs: 300,
    maxResultsPerCategory: 5,
    enableCache: true,
  });

  // Handle keyboard shortcut "/" to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // "/" to focus search (when not in input)
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName) &&
        !(e.target as HTMLElement)?.isContentEditable
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }

      // Escape to close
      if (e.key === "Escape" && isOpen) {
        inputRef.current?.blur();
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle input change
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      search(value);
      if (value.trim()) {
        setIsOpen(true);
      }
    },
    [search]
  );

  // Handle input focus
  const handleFocus = useCallback(() => {
    setIsFocused(true);
    setIsOpen(true);
  }, []);

  // Handle input blur
  const handleBlur = useCallback(() => {
    setIsFocused(false);
    // Delay closing to allow clicking on results
    setTimeout(() => {
      if (!containerRef.current?.contains(document.activeElement)) {
        setIsOpen(false);
      }
    }, 200);
  }, []);

  // Handle result click
  const handleResultClick = useCallback(
    (result: SearchResult) => {
      saveToHistory(query);
      clear();
      setIsOpen(false);
      router.push(result.url);
    },
    [query, saveToHistory, clear, router]
  );

  // Handle recent search click
  const handleRecentSearchClick = useCallback(
    (searchTerm: string) => {
      search(searchTerm);
      inputRef.current?.focus();
    },
    [search]
  );

  // Handle form submit (go to full search page)
  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (query.trim()) {
        saveToHistory(query);
        router.push(`/search?q=${encodeURIComponent(query.trim())}`);
        setIsOpen(false);
      }
    },
    [query, saveToHistory, router]
  );

  // Clear input
  const handleClear = useCallback(() => {
    clear();
    inputRef.current?.focus();
  }, [clear]);

  const showDropdown = isOpen && (query.trim() || recentSearches.length > 0);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit}>
        <div
          className={`relative flex items-center transition-all duration-200 ${
            isFocused ? "w-72 sm:w-80" : "w-48 sm:w-56"
          }`}
        >
          {/* Search icon */}
          <svg
            className="absolute left-3 w-4 h-4 text-text-muted pointer-events-none"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="7" cy="7" r="5" />
            <path d="M15 15l-4-4" strokeLinecap="round" />
          </svg>

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder}
            className="w-full h-9 pl-9 pr-16 bg-bg-subtle border border-border rounded-lg text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-orange/50 focus:border-orange transition-all"
          />

          {/* Loading indicator */}
          {isLoading && (
            <div className="absolute right-10 w-4 h-4">
              <div className="w-full h-full border-2 border-orange border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* Clear button */}
          {query && !isLoading && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-10 p-1 text-text-muted hover:text-text transition-colors"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M10 4L4 10M4 4l6 6" strokeLinecap="round" />
              </svg>
            </button>
          )}

          {/* Keyboard shortcut hint */}
          <div className="absolute right-3 flex items-center gap-0.5">
            <kbd className="px-1.5 py-0.5 bg-bg-elevated border border-border rounded text-[10px] font-medium text-text-muted">
              /
            </kbd>
          </div>
        </div>
      </form>

      {/* Dropdown */}
      {showDropdown && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-2 bg-bg-card border border-border rounded-xl shadow-lg overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 z-50"
          style={{ minWidth: "320px", maxWidth: "480px" }}
        >
          {/* Search results */}
          {query.trim() ? (
            <>
              {isLoading ? (
                <SearchResultsSkeleton count={5} />
              ) : error ? (
                <div className="py-8 px-4 text-center">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              ) : hasResults ? (
                <>
                  <SearchResults
                    results={results}
                    query={query}
                    maxPerCategory={5}
                    onResultClick={handleResultClick}
                    showSeeAll={true}
                    compact={true}
                  />
                  {/* See all results */}
                  <div className="border-t border-border px-4 py-3">
                    <button
                      type="button"
                      onClick={handleSubmit}
                      className="w-full flex items-center justify-center gap-2 text-sm text-orange hover:text-orange-light transition-colors"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 14 14"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <circle cx="6" cy="6" r="4.5" />
                        <path d="M12 12l-3-3" strokeLinecap="round" />
                      </svg>
                      Voir tous les resultats pour &quot;{query}&quot;
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-8 px-4 text-center">
                  <div className="w-12 h-12 rounded-xl bg-bg-subtle flex items-center justify-center mx-auto mb-3">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--text-muted)"
                      strokeWidth="1.5"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="M21 21l-4-4" strokeLinecap="round" />
                    </svg>
                  </div>
                  <p className="text-sm text-text-muted">
                    Aucun resultat pour &quot;{query}&quot;
                  </p>
                </div>
              )}
            </>
          ) : (
            /* Recent searches */
            recentSearches.length > 0 && (
              <div className="py-2">
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    Recherches recentes
                  </span>
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="text-xs text-text-muted hover:text-text transition-colors"
                  >
                    Effacer
                  </button>
                </div>
                <div className="space-y-0.5">
                  {recentSearches.slice(0, 5).map((searchTerm, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleRecentSearchClick(searchTerm)}
                      className="w-full flex items-center gap-3 px-3 py-2 hover:bg-bg-subtle transition-colors text-left"
                    >
                      <svg
                        className="w-4 h-4 text-text-muted"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <circle cx="8" cy="8" r="6" />
                        <path d="M8 4v4l2.5 2.5" strokeLinecap="round" />
                      </svg>
                      <span className="text-sm text-text truncate">
                        {searchTerm}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )
          )}

          {/* Keyboard shortcuts hint */}
          <div className="border-t border-border px-3 py-2 flex items-center justify-between text-xs text-text-muted">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 bg-bg-subtle border border-border rounded text-[10px]">
                  Enter
                </kbd>
                <span>pour rechercher</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 bg-bg-subtle border border-border rounded text-[10px]">
                  Esc
                </kbd>
                <span>pour fermer</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

// Compact version for mobile
export const GlobalSearchTrigger = memo(function GlobalSearchTrigger({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-2 text-text-muted hover:text-text transition-colors"
      aria-label="Rechercher"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <circle cx="9" cy="9" r="6" />
        <path d="M17 17l-4.5-4.5" strokeLinecap="round" />
      </svg>
    </button>
  );
});

// Mobile search modal
export const GlobalSearchModal = memo(function GlobalSearchModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    query,
    results,
    isLoading,
    error,
    hasResults,
    search,
    clear,
    recentSearches,
    saveToHistory,
    clearHistory,
  } = useSearch({
    debounceMs: 300,
    maxResultsPerCategory: 5,
    enableCache: true,
  });

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen, onClose]);

  const handleResultClick = useCallback(
    (result: SearchResult) => {
      saveToHistory(query);
      clear();
      onClose();
      router.push(result.url);
    },
    [query, saveToHistory, clear, onClose, router]
  );

  const handleRecentSearchClick = useCallback(
    (searchTerm: string) => {
      search(searchTerm);
    },
    [search]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (query.trim()) {
        saveToHistory(query);
        router.push(`/search?q=${encodeURIComponent(query.trim())}`);
        onClose();
      }
    },
    [query, saveToHistory, router, onClose]
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full h-full flex flex-col bg-bg-card animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <form onSubmit={handleSubmit} className="flex-shrink-0 border-b border-border">
          <div className="flex items-center gap-3 px-4 h-14">
            <svg
              className="w-5 h-5 text-text-muted flex-shrink-0"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="9" cy="9" r="6" />
              <path d="M17 17l-4.5-4.5" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Rechercher dans le workspace..."
              className="flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none"
            />
            {isLoading && (
              <div className="w-5 h-5">
                <div className="w-full h-full border-2 border-orange border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 -mr-2 text-text-muted hover:text-text transition-colors"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M14 6L6 14M6 6l8 8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </form>

        {/* Results */}
        <div className="flex-1 overflow-y-auto">
          {query.trim() ? (
            <>
              {isLoading ? (
                <SearchResultsSkeleton count={8} />
              ) : error ? (
                <div className="py-12 px-4 text-center">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              ) : hasResults ? (
                <SearchResults
                  results={results}
                  query={query}
                  maxPerCategory={5}
                  onResultClick={handleResultClick}
                  showSeeAll={true}
                />
              ) : (
                <div className="py-12 px-4 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-bg-subtle flex items-center justify-center mx-auto mb-4">
                    <svg
                      width="32"
                      height="32"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--text-muted)"
                      strokeWidth="1.5"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="M21 21l-4-4" strokeLinecap="round" />
                    </svg>
                  </div>
                  <p className="text-base font-medium text-text mb-1">
                    Aucun resultat
                  </p>
                  <p className="text-sm text-text-muted">
                    Aucun resultat pour &quot;{query}&quot;
                  </p>
                </div>
              )}
            </>
          ) : (
            recentSearches.length > 0 && (
              <div className="py-4">
                <div className="flex items-center justify-between px-4 py-2">
                  <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    Recherches recentes
                  </span>
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="text-xs text-text-muted hover:text-text transition-colors"
                  >
                    Effacer tout
                  </button>
                </div>
                <div className="space-y-1">
                  {recentSearches.map((searchTerm, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleRecentSearchClick(searchTerm)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-bg-subtle transition-colors text-left"
                    >
                      <svg
                        className="w-5 h-5 text-text-muted"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <circle cx="10" cy="10" r="7" />
                        <path d="M10 6v4l3 3" strokeLinecap="round" />
                      </svg>
                      <span className="text-base text-text">{searchTerm}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>

        {/* Footer with search button */}
        {query.trim() && hasResults && (
          <div className="flex-shrink-0 border-t border-border px-4 py-3">
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full btn btn-primary"
            >
              Voir tous les resultats
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

export default GlobalSearch;
