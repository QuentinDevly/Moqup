"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAISuggestions } from "@/hooks/useAI";
import type { AISuggestion } from "@/lib/ai";

interface AISuggestionsProps {
  annotationId: string;
  onSelectSuggestion?: (text: string) => void;
  compact?: boolean;
  autoLoad?: boolean;
}

export function AISuggestions({
  annotationId,
  onSelectSuggestion,
  compact = false,
  autoLoad = false,
}: AISuggestionsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { suggestions, isLoading, error, getSuggestions, reset } = useAISuggestions();

  // Auto-load suggestions if enabled
  useEffect(() => {
    if (autoLoad && annotationId) {
      getSuggestions(annotationId);
    }
    return () => reset();
  }, [autoLoad, annotationId, getSuggestions, reset]);

  const handleLoadSuggestions = useCallback(() => {
    getSuggestions(annotationId);
    setIsExpanded(true);
  }, [annotationId, getSuggestions]);

  const handleSelectSuggestion = useCallback(
    (suggestion: AISuggestion) => {
      onSelectSuggestion?.(suggestion.text);
    },
    [onSelectSuggestion]
  );

  const getSuggestionTypeIcon = (type: AISuggestion["type"]) => {
    switch (type) {
      case "quick_reply":
        return (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
        );
      case "detailed_response":
        return (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        );
      case "question":
        return (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        );
      case "action":
        return (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
            />
          </svg>
        );
    }
  };

  const getSuggestionTypeLabel = (type: AISuggestion["type"]) => {
    switch (type) {
      case "quick_reply":
        return "Reponse rapide";
      case "detailed_response":
        return "Reponse detaillee";
      case "question":
        return "Question";
      case "action":
        return "Action";
    }
  };

  const getSuggestionTypeColor = (type: AISuggestion["type"]) => {
    switch (type) {
      case "quick_reply":
        return "bg-green-500/10 text-green-400 border-green-500/30";
      case "detailed_response":
        return "bg-blue-500/10 text-blue-400 border-blue-500/30";
      case "question":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/30";
      case "action":
        return "bg-purple-500/10 text-purple-400 border-purple-500/30";
    }
  };

  // Compact trigger button
  if (compact && !isExpanded) {
    return (
      <button
        onClick={handleLoadSuggestions}
        disabled={isLoading}
        className="flex items-center gap-1.5 text-xs text-orange hover:text-orange/80 transition-colors disabled:opacity-50"
      >
        {isLoading ? (
          <div className="w-3 h-3 border border-orange/30 border-t-orange rounded-full animate-spin" />
        ) : (
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
            />
          </svg>
        )}
        Suggestions IA
      </button>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      {!compact && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-orange/20 flex items-center justify-center">
              <svg className="w-3 h-3 text-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                />
              </svg>
            </div>
            <span className="text-sm font-medium text-white">Reponses suggerees</span>
          </div>
          {suggestions.length === 0 && !isLoading && (
            <button
              onClick={handleLoadSuggestions}
              className="text-xs text-orange hover:text-orange/80 transition-colors"
            >
              Generer
            </button>
          )}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center gap-2 py-3">
          <div className="w-4 h-4 border-2 border-orange/30 border-t-orange rounded-full animate-spin" />
          <span className="text-sm text-white/60">Generation des suggestions...</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          <p className="text-sm text-red-400">{error}</p>
          <button
            onClick={handleLoadSuggestions}
            className="mt-1 text-xs text-orange hover:text-orange/80"
          >
            Reessayer
          </button>
        </div>
      )}

      {/* Suggestions List */}
      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-2"
          >
            {suggestions.map((suggestion, index) => (
              <motion.button
                key={suggestion.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => handleSelectSuggestion(suggestion)}
                className="w-full text-left bg-white/5 hover:bg-white/10 rounded-lg p-3 transition-colors group"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center border ${getSuggestionTypeColor(
                      suggestion.type
                    )}`}
                  >
                    {getSuggestionTypeIcon(suggestion.type)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className={`text-xs font-medium ${getSuggestionTypeColor(suggestion.type).split(" ")[1]}`}>
                        {getSuggestionTypeLabel(suggestion.type)}
                      </span>
                      <span className="text-xs text-white/40">
                        {Math.round(suggestion.confidence * 100)}%
                      </span>
                    </div>
                    <p className="text-sm text-white/80 group-hover:text-white transition-colors">
                      {suggestion.text}
                    </p>
                  </div>
                  <svg
                    className="w-4 h-4 text-white/20 group-hover:text-orange transition-colors flex-shrink-0 mt-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                    />
                  </svg>
                </div>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Refresh button */}
      {suggestions.length > 0 && (
        <button
          onClick={handleLoadSuggestions}
          disabled={isLoading}
          className="text-xs text-white/40 hover:text-white/60 transition-colors flex items-center gap-1"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Regenerer
        </button>
      )}
    </div>
  );
}

// Inline suggestion chip component
export function AISuggestionChip({
  suggestion,
  onClick,
}: {
  suggestion: AISuggestion;
  onClick: () => void;
}) {
  const getTypeColor = () => {
    switch (suggestion.type) {
      case "quick_reply":
        return "border-green-500/30 hover:bg-green-500/10";
      case "detailed_response":
        return "border-blue-500/30 hover:bg-blue-500/10";
      case "question":
        return "border-yellow-500/30 hover:bg-yellow-500/10";
      case "action":
        return "border-purple-500/30 hover:bg-purple-500/10";
    }
  };

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs text-white/70 hover:text-white transition-colors ${getTypeColor()}`}
    >
      <svg className="w-3 h-3 text-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
        />
      </svg>
      <span className="truncate max-w-[200px]">{suggestion.text}</span>
    </button>
  );
}

// Quick suggestions bar component
export function QuickSuggestionsBar({
  annotationId,
  onSelectSuggestion,
}: {
  annotationId: string;
  onSelectSuggestion: (text: string) => void;
}) {
  const { suggestions, isLoading, getSuggestions } = useAISuggestions();
  const [hasLoaded, setHasLoaded] = useState(false);

  const handleLoad = useCallback(() => {
    if (!hasLoaded) {
      getSuggestions(annotationId);
      setHasLoaded(true);
    }
  }, [hasLoaded, annotationId, getSuggestions]);

  if (!hasLoaded) {
    return (
      <button
        onClick={handleLoad}
        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-orange/10 hover:bg-orange/20 text-orange text-xs transition-colors"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
          />
        </svg>
        Suggestions IA
      </button>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 border border-orange/30 border-t-orange rounded-full animate-spin" />
        <span className="text-xs text-white/40">Chargement...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {suggestions.slice(0, 3).map((suggestion) => (
        <AISuggestionChip
          key={suggestion.id}
          suggestion={suggestion}
          onClick={() => onSelectSuggestion(suggestion.text)}
        />
      ))}
    </div>
  );
}
