"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";

// Types for search results
export type SearchResultType = "project" | "client" | "file" | "annotation" | "member";

export interface BaseSearchResult {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle?: string;
  url: string;
  createdAt?: string;
  status?: string;
  matchedField?: string;
}

export interface ProjectSearchResult extends BaseSearchResult {
  type: "project";
  clientName?: string;
}

export interface ClientSearchResult extends BaseSearchResult {
  type: "client";
  email?: string;
}

export interface FileSearchResult extends BaseSearchResult {
  type: "file";
  projectId: string;
  projectName: string;
  fileType: "image" | "video" | "pdf";
}

export interface AnnotationSearchResult extends BaseSearchResult {
  type: "annotation";
  projectId: string;
  projectName: string;
  fileId: string;
  fileName: string;
  comment: string;
  resolved: boolean;
}

export interface MemberSearchResult extends BaseSearchResult {
  type: "member";
  email: string;
  role: string;
}

export type SearchResult =
  | ProjectSearchResult
  | ClientSearchResult
  | FileSearchResult
  | AnnotationSearchResult
  | MemberSearchResult;

export interface SearchFilters {
  types?: SearchResultType[];
  dateFrom?: string;
  dateTo?: string;
  status?: string;
}

export interface GroupedSearchResults {
  projects: ProjectSearchResult[];
  clients: ClientSearchResult[];
  files: FileSearchResult[];
  annotations: AnnotationSearchResult[];
  members: MemberSearchResult[];
  totalCount: number;
}

export interface SearchState {
  query: string;
  results: GroupedSearchResults;
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
}

export interface UseSearchOptions {
  debounceMs?: number;
  maxResultsPerCategory?: number;
  filters?: SearchFilters;
  enableCache?: boolean;
  cacheTTLMs?: number;
}

// Cache for search results
interface CacheEntry {
  results: GroupedSearchResults;
  timestamp: number;
}

const searchCache = new Map<string, CacheEntry>();

// Parse search query for advanced operators
export function parseSearchQuery(query: string): {
  terms: string[];
  exactPhrases: string[];
  exclusions: string[];
} {
  const exactPhrases: string[] = [];
  const exclusions: string[] = [];

  // Extract exact phrases (quoted strings)
  let processedQuery = query.replace(/"([^"]+)"/g, (_, phrase) => {
    exactPhrases.push(phrase.trim());
    return "";
  });

  // Extract exclusions (-word)
  processedQuery = processedQuery.replace(/-(\S+)/g, (_, word) => {
    exclusions.push(word.trim().toLowerCase());
    return "";
  });

  // Remaining terms
  const terms = processedQuery
    .split(/\s+/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 0);

  return { terms, exactPhrases, exclusions };
}

// Highlight matching terms in text
export function highlightMatches(
  text: string,
  query: string,
  className: string = "bg-orange/30 text-orange font-medium"
): { __html: string } {
  if (!query.trim() || !text) {
    return { __html: text };
  }

  const { terms, exactPhrases } = parseSearchQuery(query);
  let result = text;

  // Highlight exact phrases first
  exactPhrases.forEach((phrase) => {
    const regex = new RegExp(`(${escapeRegExp(phrase)})`, "gi");
    result = result.replace(regex, `<mark class="${className}">$1</mark>`);
  });

  // Then highlight individual terms
  terms.forEach((term) => {
    const regex = new RegExp(`(${escapeRegExp(term)})`, "gi");
    result = result.replace(regex, `<mark class="${className}">$1</mark>`);
  });

  return { __html: result };
}

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Get cache key from query and filters
function getCacheKey(query: string, filters?: SearchFilters): string {
  return JSON.stringify({ query: query.toLowerCase().trim(), filters });
}

export function useSearch(options: UseSearchOptions = {}) {
  const {
    debounceMs = 300,
    maxResultsPerCategory = 5,
    filters,
    enableCache = true,
    cacheTTLMs = 60000, // 1 minute
  } = options;

  const [state, setState] = useState<SearchState>({
    query: "",
    results: {
      projects: [],
      clients: [],
      files: [],
      annotations: [],
      members: [],
      totalCount: 0,
    },
    isLoading: false,
    error: null,
    hasMore: false,
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Search history management
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Load recent searches from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("moqup_recent_searches");
      if (saved) {
        try {
          setRecentSearches(JSON.parse(saved));
        } catch {
          // Invalid data
        }
      }
    }
  }, []);

  // Save a search to history
  const saveToHistory = useCallback((query: string) => {
    if (!query.trim()) return;

    setRecentSearches((prev) => {
      const newSearches = [query, ...prev.filter((s) => s !== query)].slice(0, 10);
      if (typeof window !== "undefined") {
        localStorage.setItem("moqup_recent_searches", JSON.stringify(newSearches));
      }
      return newSearches;
    });
  }, []);

  // Clear search history
  const clearHistory = useCallback(() => {
    setRecentSearches([]);
    if (typeof window !== "undefined") {
      localStorage.removeItem("moqup_recent_searches");
    }
  }, []);

  // Perform the actual search
  const performSearch = useCallback(
    async (query: string, signal: AbortSignal) => {
      const trimmedQuery = query.trim();

      if (!trimmedQuery) {
        setState((prev) => ({
          ...prev,
          results: {
            projects: [],
            clients: [],
            files: [],
            annotations: [],
            members: [],
            totalCount: 0,
          },
          isLoading: false,
          error: null,
        }));
        return;
      }

      // Check cache
      if (enableCache) {
        const cacheKey = getCacheKey(trimmedQuery, filters);
        const cached = searchCache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < cacheTTLMs) {
          setState((prev) => ({
            ...prev,
            results: cached.results,
            isLoading: false,
            error: null,
          }));
          return;
        }
      }

      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const params = new URLSearchParams({
          q: trimmedQuery,
          limit: String(maxResultsPerCategory),
        });

        if (filters?.types && filters.types.length > 0) {
          params.set("types", filters.types.join(","));
        }
        if (filters?.dateFrom) {
          params.set("dateFrom", filters.dateFrom);
        }
        if (filters?.dateTo) {
          params.set("dateTo", filters.dateTo);
        }
        if (filters?.status) {
          params.set("status", filters.status);
        }

        const response = await fetch(`/api/search/global?${params}`, {
          signal,
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Search failed");
        }

        const data = await response.json();

        const results: GroupedSearchResults = {
          projects: data.projects || [],
          clients: data.clients || [],
          files: data.files || [],
          annotations: data.annotations || [],
          members: data.members || [],
          totalCount: data.totalCount || 0,
        };

        // Cache the results
        if (enableCache) {
          const cacheKey = getCacheKey(trimmedQuery, filters);
          searchCache.set(cacheKey, {
            results,
            timestamp: Date.now(),
          });
        }

        setState((prev) => ({
          ...prev,
          results,
          isLoading: false,
          error: null,
          hasMore:
            results.projects.length >= maxResultsPerCategory ||
            results.clients.length >= maxResultsPerCategory ||
            results.files.length >= maxResultsPerCategory ||
            results.annotations.length >= maxResultsPerCategory ||
            results.members.length >= maxResultsPerCategory,
        }));
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          return;
        }
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: "Une erreur est survenue lors de la recherche",
        }));
      }
    },
    [filters, maxResultsPerCategory, enableCache, cacheTTLMs]
  );

  // Debounced search
  const search = useCallback(
    (query: string) => {
      setState((prev) => ({ ...prev, query }));

      // Cancel previous requests
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // Create new abort controller
      abortControllerRef.current = new AbortController();
      const signal = abortControllerRef.current.signal;

      // Debounce the search
      debounceTimerRef.current = setTimeout(() => {
        performSearch(query, signal);
      }, debounceMs);
    },
    [debounceMs, performSearch]
  );

  // Immediate search (no debounce)
  const searchImmediate = useCallback(
    (query: string) => {
      setState((prev) => ({ ...prev, query }));

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      abortControllerRef.current = new AbortController();
      performSearch(query, abortControllerRef.current.signal);
    },
    [performSearch]
  );

  // Clear search
  const clear = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setState({
      query: "",
      results: {
        projects: [],
        clients: [],
        files: [],
        annotations: [],
        members: [],
        totalCount: 0,
      },
      isLoading: false,
      error: null,
      hasMore: false,
    });
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Count total results
  const totalResults = useMemo(() => {
    return (
      state.results.projects.length +
      state.results.clients.length +
      state.results.files.length +
      state.results.annotations.length +
      state.results.members.length
    );
  }, [state.results]);

  // Check if there are any results
  const hasResults = totalResults > 0;

  return {
    ...state,
    totalResults,
    hasResults,
    search,
    searchImmediate,
    clear,
    recentSearches,
    saveToHistory,
    clearHistory,
    highlightMatches,
  };
}

// Hook for saved searches
export function useSavedSearches() {
  const [savedSearches, setSavedSearches] = useState<
    Array<{ id: string; name: string; query: string; filters?: SearchFilters }>
  >([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("moqup_saved_searches");
      if (saved) {
        try {
          setSavedSearches(JSON.parse(saved));
        } catch {
          // Invalid data
        }
      }
    }
  }, []);

  const saveSearch = useCallback(
    (name: string, query: string, filters?: SearchFilters) => {
      const newSearch = {
        id: crypto.randomUUID(),
        name,
        query,
        filters,
      };
      setSavedSearches((prev) => {
        const updated = [...prev, newSearch];
        if (typeof window !== "undefined") {
          localStorage.setItem("moqup_saved_searches", JSON.stringify(updated));
        }
        return updated;
      });
    },
    []
  );

  const deleteSearch = useCallback((id: string) => {
    setSavedSearches((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      if (typeof window !== "undefined") {
        localStorage.setItem("moqup_saved_searches", JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  return {
    savedSearches,
    saveSearch,
    deleteSearch,
  };
}
