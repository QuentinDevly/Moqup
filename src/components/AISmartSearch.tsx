"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAISearch } from "@/hooks/useAI";
import type { AISemanticSearchResult } from "@/lib/ai";

interface AISmartSearchProps {
  projectId?: string;
  fileId?: string;
  placeholder?: string;
  onResultClick?: (result: EnrichedSearchResult) => void;
  className?: string;
}

interface EnrichedSearchResult extends AISemanticSearchResult {
  annotation?: {
    id: string;
    comment: string;
    authorName: string;
    resolved: boolean;
    createdAt: string;
  };
  file?: {
    id: string;
    title: string;
    type: string;
  };
  project?: {
    id: string;
    name: string;
  };
}

export function AISmartSearch({
  projectId,
  fileId,
  placeholder = "Recherche semantique...",
  onResultClick,
  className = "",
}: AISmartSearchProps) {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { results, isLoading, error, lastQuery, search, cancel, reset } = useAISearch();

  // Handle search
  const handleSearch = useCallback(
    (searchQuery: string) => {
      setQuery(searchQuery);
      if (searchQuery.trim().length >= 2) {
        const debounce = setTimeout(() => {
          search(searchQuery, { projectId, fileId });
        }, 500);
        return () => clearTimeout(debounce);
      } else if (searchQuery.trim().length === 0) {
        reset();
      }
    },
    [projectId, fileId, search, reset]
  );

  // Handle result click
  const handleResultClick = useCallback(
    (result: EnrichedSearchResult) => {
      onResultClick?.(result);
      setIsFocused(false);
    },
    [onResultClick]
  );

  // Handle clear
  const handleClear = useCallback(() => {
    setQuery("");
    reset();
    inputRef.current?.focus();
  }, [reset]);

  // Handle outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFocused(false);
        inputRef.current?.blur();
      }
    };

    if (isFocused) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [isFocused]);

  const getRelevanceColor = (score: number) => {
    if (score >= 0.8) return "text-green-400";
    if (score >= 0.6) return "text-yellow-400";
    return "text-orange";
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Search Input */}
      <div
        className={`relative flex items-center gap-2 bg-white/5 rounded-lg border transition-colors ${
          isFocused ? "border-orange" : "border-white/10"
        }`}
      >
        {/* AI Icon */}
        <div className="pl-3">
          <svg
            className={`w-4 h-4 transition-colors ${isFocused ? "text-orange" : "text-white/40"}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
            />
          </svg>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => setIsFocused(true)}
          placeholder={placeholder}
          className="flex-1 py-2 pr-2 bg-transparent text-white placeholder-white/40 focus:outline-none text-sm"
        />

        {/* Loading/Clear button */}
        {isLoading ? (
          <div className="pr-3">
            <div className="w-4 h-4 border-2 border-orange/30 border-t-orange rounded-full animate-spin" />
          </div>
        ) : query ? (
          <button
            onClick={handleClear}
            className="pr-3 text-white/40 hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        ) : null}
      </div>

      {/* Results Dropdown */}
      <AnimatePresence>
        {isFocused && (query.length >= 2 || results.length > 0 || error) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 right-0 mt-2 bg-charcoal border border-white/10 rounded-lg shadow-xl overflow-hidden z-50 max-h-96 overflow-y-auto"
          >
            {/* Header */}
            <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
              <span className="text-xs text-white/60 flex items-center gap-2">
                <svg className="w-3 h-3 text-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                  />
                </svg>
                Recherche semantique IA
              </span>
              {results.length > 0 && (
                <span className="text-xs text-white/40">
                  {results.length} resultat{results.length > 1 ? "s" : ""}
                </span>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="p-4 text-center">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            {/* Empty State */}
            {!isLoading && !error && query.length >= 2 && results.length === 0 && lastQuery && (
              <div className="p-6 text-center">
                <svg
                  className="w-8 h-8 text-white/20 mx-auto mb-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <p className="text-sm text-white/40">Aucun resultat pour "{lastQuery}"</p>
                <p className="text-xs text-white/20 mt-1">
                  Essayez avec d'autres termes ou une description plus generale
                </p>
              </div>
            )}

            {/* Results */}
            {results.length > 0 && (
              <div className="divide-y divide-white/5">
                {(results as EnrichedSearchResult[]).map((result, index) => (
                  <motion.button
                    key={result.annotationId}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleResultClick(result)}
                    className="w-full text-left p-3 hover:bg-white/5 transition-colors group"
                  >
                    <div className="flex items-start gap-3">
                      {/* Relevance indicator */}
                      <div className="flex-shrink-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium ${getRelevanceColor(
                            result.relevanceScore
                          )} bg-white/5`}
                        >
                          {Math.round(result.relevanceScore * 100)}%
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {/* File/Project info */}
                        {result.file && result.project && (
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs text-orange truncate">
                              {result.project.name}
                            </span>
                            <span className="text-xs text-white/20">/</span>
                            <span className="text-xs text-white/40 truncate">
                              {result.file.title}
                            </span>
                          </div>
                        )}

                        {/* Matched content */}
                        <p className="text-sm text-white/80 group-hover:text-white transition-colors line-clamp-2">
                          {result.matchedContent || result.annotation?.comment}
                        </p>

                        {/* Context */}
                        {result.context && (
                          <p className="text-xs text-white/40 mt-1 line-clamp-1">
                            {result.context}
                          </p>
                        )}

                        {/* Author & Status */}
                        {result.annotation && (
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs text-white/40">
                              {result.annotation.authorName}
                            </span>
                            {result.annotation.resolved ? (
                              <span className="text-xs px-1.5 py-0.5 rounded bg-green-500/20 text-green-400">
                                Resolu
                              </span>
                            ) : (
                              <span className="text-xs px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-400">
                                En attente
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Arrow */}
                      <svg
                        className="w-4 h-4 text-white/20 group-hover:text-orange transition-colors flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}

            {/* Tip */}
            {query.length >= 2 && (
              <div className="px-3 py-2 border-t border-white/5 bg-white/5">
                <p className="text-xs text-white/30">
                  Tip: La recherche semantique comprend le sens de votre requete, pas seulement les mots exacts.
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Compact search button that opens a modal
interface AISmartSearchButtonProps {
  projectId?: string;
  fileId?: string;
  onResultClick?: (result: EnrichedSearchResult) => void;
}

export function AISmartSearchButton({ projectId, fileId, onResultClick }: AISmartSearchButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-orange/20 to-orange/10 hover:from-orange/30 hover:to-orange/20 text-orange rounded-lg text-sm transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
          />
        </svg>
        Recherche IA
      </button>

      {/* Modal */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-50"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed top-1/4 left-1/2 -translate-x-1/2 w-full max-w-lg bg-charcoal border border-white/10 rounded-xl shadow-2xl z-50"
            >
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium text-white flex items-center gap-2">
                    <svg className="w-5 h-5 text-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                      />
                    </svg>
                    Recherche semantique IA
                  </h3>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1 rounded hover:bg-white/10 transition-colors"
                  >
                    <svg className="w-5 h-5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <AISmartSearch
                  projectId={projectId}
                  fileId={fileId}
                  placeholder="Ex: 'Trouve les retours sur la couleur du logo'"
                  onResultClick={(result) => {
                    onResultClick?.(result);
                    setIsOpen(false);
                  }}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

// Search examples/suggestions
export function AISearchExamples({
  onSelect,
}: {
  onSelect: (example: string) => void;
}) {
  const examples = [
    "Retours sur les couleurs",
    "Problemes de typo",
    "Demandes urgentes",
    "Modifications de mise en page",
    "Commentaires sur les images",
    "Bugs techniques",
  ];

  return (
    <div className="space-y-2">
      <p className="text-xs text-white/40">Exemples de recherches:</p>
      <div className="flex flex-wrap gap-2">
        {examples.map((example) => (
          <button
            key={example}
            onClick={() => onSelect(example)}
            className="px-2 py-1 text-xs bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-lg transition-colors"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
