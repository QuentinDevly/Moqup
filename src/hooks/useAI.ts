"use client";

import { useState, useCallback, useRef } from "react";
import type {
  AISummary,
  AIProjectSummary,
  AISuggestion,
  AITranslation,
  AICategorization,
  AISemanticSearchResult,
  AnnotationCategory,
} from "@/lib/ai";

// Types for hooks
export interface UseAISummaryOptions {
  onSuccess?: (summary: AISummary | AIProjectSummary) => void;
  onError?: (error: string) => void;
  stream?: boolean;
}

export interface UseAISuggestionsOptions {
  onSuccess?: (suggestions: AISuggestion[]) => void;
  onError?: (error: string) => void;
}

export interface UseAITranslateOptions {
  onSuccess?: (translation: AITranslation) => void;
  onError?: (error: string) => void;
}

export interface UseAICategorizeOptions {
  onSuccess?: (categorizations: AICategorization[]) => void;
  onError?: (error: string) => void;
}

export interface UseAISearchOptions {
  onSuccess?: (results: AISemanticSearchResult[]) => void;
  onError?: (error: string) => void;
}

// Hook for AI Summary
export function useAISummary(options: UseAISummaryOptions = {}) {
  const [summary, setSummary] = useState<AISummary | AIProjectSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamedContent, setStreamedContent] = useState<string>("");
  const abortControllerRef = useRef<AbortController | null>(null);

  const summarizeFile = useCallback(
    async (fileId: string, stream = false) => {
      setIsLoading(true);
      setError(null);
      setSummary(null);
      setStreamedContent("");

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        const response = await fetch("/api/ai/summarize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileId, stream }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to generate summary");
        }

        if (stream && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let content = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const text = decoder.decode(value);
            const lines = text.split("\n").filter((line) => line.startsWith("data: "));

            for (const line of lines) {
              const data = line.slice(6);
              if (data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                if (parsed.content) {
                  content += parsed.content;
                  setStreamedContent(content);
                }
              } catch {
                // Skip invalid JSON
              }
            }
          }

          // Try to parse the complete content as JSON
          try {
            const summary = JSON.parse(content) as AISummary;
            setSummary(summary);
            options.onSuccess?.(summary);
          } catch {
            // If not JSON, set as overview
            const summary: AISummary = {
              overview: content,
              categories: { design: [], content: [], technical: [], urgent: [] },
              priorityActions: [],
              satisfactionScore: 50,
              resolvedCount: 0,
              pendingCount: 0,
            };
            setSummary(summary);
            options.onSuccess?.(summary);
          }
        } else {
          const data = await response.json();
          setSummary(data.summary);
          options.onSuccess?.(data.summary);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        if (message !== "AbortError") {
          setError(message);
          options.onError?.(message);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [options]
  );

  const summarizeProject = useCallback(
    async (projectId: string, stream = false) => {
      setIsLoading(true);
      setError(null);
      setSummary(null);
      setStreamedContent("");

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        const response = await fetch("/api/ai/summarize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId, stream }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to generate summary");
        }

        if (stream && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let content = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const text = decoder.decode(value);
            const lines = text.split("\n").filter((line) => line.startsWith("data: "));

            for (const line of lines) {
              const data = line.slice(6);
              if (data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                if (parsed.content) {
                  content += parsed.content;
                  setStreamedContent(content);
                }
              } catch {
                // Skip invalid JSON
              }
            }
          }

          try {
            const summary = JSON.parse(content) as AIProjectSummary;
            setSummary(summary);
            options.onSuccess?.(summary);
          } catch {
            const summary: AIProjectSummary = {
              overview: content,
              filesSummaries: [],
              trends: [],
              satisfactionScore: 50,
              topConcerns: [],
              recommendations: [],
            };
            setSummary(summary);
            options.onSuccess?.(summary);
          }
        } else {
          const data = await response.json();
          setSummary(data.summary);
          options.onSuccess?.(data.summary);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        if (message !== "AbortError") {
          setError(message);
          options.onError?.(message);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [options]
  );

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const reset = useCallback(() => {
    setSummary(null);
    setError(null);
    setStreamedContent("");
    setIsLoading(false);
  }, []);

  return {
    summary,
    isLoading,
    error,
    streamedContent,
    summarizeFile,
    summarizeProject,
    cancel,
    reset,
  };
}

// Hook for AI Suggestions
export function useAISuggestions(options: UseAISuggestionsOptions = {}) {
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const getSuggestions = useCallback(
    async (annotationId: string) => {
      setIsLoading(true);
      setError(null);

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        const response = await fetch("/api/ai/suggest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ annotationId }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to generate suggestions");
        }

        const data = await response.json();
        setSuggestions(data.suggestions);
        options.onSuccess?.(data.suggestions);
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        if (message !== "AbortError") {
          setError(message);
          options.onError?.(message);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [options]
  );

  const reset = useCallback(() => {
    setSuggestions([]);
    setError(null);
    setIsLoading(false);
  }, []);

  return {
    suggestions,
    isLoading,
    error,
    getSuggestions,
    reset,
  };
}

// Hook for AI Translation
export function useAITranslate(options: UseAITranslateOptions = {}) {
  const [translation, setTranslation] = useState<AITranslation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const translate = useCallback(
    async (text: string, targetLanguage: "fr" | "en" = "fr", annotationId?: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/ai/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, targetLanguage, annotationId }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to translate");
        }

        const data = await response.json();
        setTranslation(data.translation);
        options.onSuccess?.(data.translation);
        return data.translation;
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        setError(message);
        options.onError?.(message);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [options]
  );

  const detectLanguage = useCallback(async (text: string): Promise<string | null> => {
    try {
      const response = await fetch(`/api/ai/translate?text=${encodeURIComponent(text)}`);
      if (!response.ok) return null;
      const data = await response.json();
      return data.detectedLanguage;
    } catch {
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    setTranslation(null);
    setError(null);
    setIsLoading(false);
  }, []);

  return {
    translation,
    isLoading,
    error,
    translate,
    detectLanguage,
    reset,
  };
}

// Hook for AI Categorization
export function useAICategorize(options: UseAICategorizeOptions = {}) {
  const [categorizations, setCategorizations] = useState<AICategorization[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categorizeAnnotation = useCallback(
    async (annotationId: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/ai/categorize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ annotationId }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to categorize");
        }

        const data = await response.json();
        const result = [data.categorization];
        setCategorizations(result);
        options.onSuccess?.(result);
        return data.categorization;
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        setError(message);
        options.onError?.(message);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [options]
  );

  const categorizeFile = useCallback(
    async (fileId: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/ai/categorize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileId }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to categorize");
        }

        const data = await response.json();
        setCategorizations(data.categorizations);
        options.onSuccess?.(data.categorizations);
        return data.categorizations;
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        setError(message);
        options.onError?.(message);
        return [];
      } finally {
        setIsLoading(false);
      }
    },
    [options]
  );

  const categorizeAnnotations = useCallback(
    async (annotationIds: string[]) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/ai/categorize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ annotationIds }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to categorize");
        }

        const data = await response.json();
        setCategorizations(data.categorizations);
        options.onSuccess?.(data.categorizations);
        return data.categorizations;
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        setError(message);
        options.onError?.(message);
        return [];
      } finally {
        setIsLoading(false);
      }
    },
    [options]
  );

  const reset = useCallback(() => {
    setCategorizations([]);
    setError(null);
    setIsLoading(false);
  }, []);

  // Helper to get category color
  const getCategoryColor = useCallback((category: AnnotationCategory): string => {
    const colors: Record<AnnotationCategory, string> = {
      design: "bg-purple-500/20 text-purple-400",
      content: "bg-blue-500/20 text-blue-400",
      technical: "bg-yellow-500/20 text-yellow-400",
      urgent: "bg-red-500/20 text-red-400",
      bug: "bg-red-500/20 text-red-400",
      feature: "bg-green-500/20 text-green-400",
      typo: "bg-gray-500/20 text-gray-400",
    };
    return colors[category] || "bg-gray-500/20 text-gray-400";
  }, []);

  // Helper to get category label
  const getCategoryLabel = useCallback((category: AnnotationCategory): string => {
    const labels: Record<AnnotationCategory, string> = {
      design: "Design",
      content: "Contenu",
      technical: "Technique",
      urgent: "Urgent",
      bug: "Bug",
      feature: "Fonctionnalite",
      typo: "Typo",
    };
    return labels[category] || category;
  }, []);

  return {
    categorizations,
    isLoading,
    error,
    categorizeAnnotation,
    categorizeFile,
    categorizeAnnotations,
    getCategoryColor,
    getCategoryLabel,
    reset,
  };
}

// Hook for AI Semantic Search
export function useAISearch(options: UseAISearchOptions = {}) {
  const [results, setResults] = useState<AISemanticSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState<string>("");
  const abortControllerRef = useRef<AbortController | null>(null);

  const search = useCallback(
    async (query: string, scope?: { projectId?: string; fileId?: string }, limit = 10) => {
      setIsLoading(true);
      setError(null);
      setLastQuery(query);

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        const response = await fetch("/api/ai/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query,
            projectId: scope?.projectId,
            fileId: scope?.fileId,
            limit,
          }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to search");
        }

        const data = await response.json();
        setResults(data.results);
        options.onSuccess?.(data.results);
        return data.results;
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        if (message !== "AbortError") {
          setError(message);
          options.onError?.(message);
        }
        return [];
      } finally {
        setIsLoading(false);
      }
    },
    [options]
  );

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const reset = useCallback(() => {
    setResults([]);
    setError(null);
    setLastQuery("");
    setIsLoading(false);
  }, []);

  return {
    results,
    isLoading,
    error,
    lastQuery,
    search,
    cancel,
    reset,
  };
}

// Combined hook for all AI features
export function useAI() {
  const summary = useAISummary();
  const suggestions = useAISuggestions();
  const translate = useAITranslate();
  const categorize = useAICategorize();
  const search = useAISearch();

  return {
    summary,
    suggestions,
    translate,
    categorize,
    search,
  };
}
