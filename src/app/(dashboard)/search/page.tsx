"use client";

import { useState, useEffect, useCallback, useMemo, Suspense, type JSX } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  useSearch,
  useSavedSearches,
  type SearchResultType,
  type SearchFilters,
  highlightMatches,
} from "@/hooks/useSearch";

// Filter types
const FILTER_TYPES: { value: SearchResultType; label: string; icon: JSX.Element }[] = [
  {
    value: "project",
    label: "Projets",
    icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="2" y="3" width="12" height="10" rx="1.5" />
        <path d="M2 6h12" />
      </svg>
    ),
  },
  {
    value: "client",
    label: "Clients",
    icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="8" cy="5" r="2.5" />
        <path d="M3 14c0-2.5 2.5-4.5 5-4.5s5 2 5 4.5" />
      </svg>
    ),
  },
  {
    value: "file",
    label: "Fichiers",
    icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="2" y="3" width="12" height="10" rx="1.5" />
        <circle cx="5.5" cy="7" r="1" />
        <path d="M14 11l-3-3-2 2-2-2-4 4" />
      </svg>
    ),
  },
  {
    value: "annotation",
    label: "Annotations",
    icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M14 8.5c0 2.5-2.5 4.5-6 4.5-.6 0-1.2-.05-1.75-.15L3 14l1.25-2.5C3.46 10.7 3 9.65 3 8.5 3 6 5.5 4 9 4c3 0 5 2 5 4.5z" />
      </svg>
    ),
  },
  {
    value: "member",
    label: "Membres",
    icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="6" cy="5" r="2" />
        <circle cx="11" cy="5" r="2" />
        <path d="M2 13c0-2 1.5-3.5 4-3.5 1 0 1.8.2 2.5.6M9 13c0-2 1.5-3.5 4-3.5" />
      </svg>
    ),
  },
];

const SORT_OPTIONS = [
  { value: "relevance", label: "Pertinence" },
  { value: "date_desc", label: "Plus recent" },
  { value: "date_asc", label: "Plus ancien" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Tous les statuts" },
  { value: "active", label: "Actif" },
  { value: "archived", label: "Archive" },
  { value: "draft", label: "Brouillon" },
  { value: "review", label: "En revue" },
  { value: "approved", label: "Approuve" },
  { value: "rejected", label: "Rejete" },
];

function SearchPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialQuery = searchParams.get("q") || "";
  const initialType = searchParams.get("type") as SearchResultType | null;

  // Local state for filters
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedTypes, setSelectedTypes] = useState<SearchResultType[]>(
    initialType ? [initialType] : []
  );
  const [sortBy, setSortBy] = useState("relevance");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [status, setStatus] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [savedSearchName, setSavedSearchName] = useState("");

  // Saved searches
  const { savedSearches, saveSearch, deleteSearch } = useSavedSearches();

  // Build filters object
  const filters: SearchFilters = useMemo(
    () => ({
      types: selectedTypes.length > 0 ? selectedTypes : undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      status: status || undefined,
    }),
    [selectedTypes, dateFrom, dateTo, status]
  );

  // Use search hook
  const {
    query,
    results,
    isLoading,
    error,
    hasResults,
    totalResults,
    search,
    searchImmediate,
    clear,
    recentSearches,
    saveToHistory,
  } = useSearch({
    debounceMs: 300,
    maxResultsPerCategory: 20,
    filters,
    enableCache: true,
  });

  // Sync URL query to search
  useEffect(() => {
    if (initialQuery) {
      searchImmediate(initialQuery);
    }
  }, [initialQuery, searchImmediate]);

  // Update URL when query changes
  const updateURL = useCallback(
    (newQuery: string, newType?: SearchResultType | null) => {
      const params = new URLSearchParams();
      if (newQuery) params.set("q", newQuery);
      if (newType) params.set("type", newType);
      router.push(`/search?${params.toString()}`, { scroll: false });
    },
    [router]
  );

  // Handle search input
  const handleSearchInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setSearchQuery(value);
      search(value);
    },
    [search]
  );

  // Handle search submit
  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (searchQuery.trim()) {
        saveToHistory(searchQuery);
        updateURL(searchQuery);
        searchImmediate(searchQuery);
      }
    },
    [searchQuery, saveToHistory, updateURL, searchImmediate]
  );

  // Toggle type filter
  const toggleType = useCallback((type: SearchResultType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  }, []);

  // Clear all filters
  const clearFilters = useCallback(() => {
    setSelectedTypes([]);
    setDateFrom("");
    setDateTo("");
    setStatus("");
    setSortBy("relevance");
  }, []);

  // Save current search
  const handleSaveSearch = useCallback(() => {
    if (savedSearchName.trim() && query) {
      saveSearch(savedSearchName.trim(), query, filters);
      setSavedSearchName("");
      setShowSaveModal(false);
    }
  }, [savedSearchName, query, filters, saveSearch]);

  // Load saved search
  const loadSavedSearch = useCallback(
    (saved: { query: string; filters?: SearchFilters }) => {
      setSearchQuery(saved.query);
      searchImmediate(saved.query);
      if (saved.filters) {
        setSelectedTypes(saved.filters.types || []);
        setDateFrom(saved.filters.dateFrom || "");
        setDateTo(saved.filters.dateTo || "");
        setStatus(saved.filters.status || "");
      }
    },
    [searchImmediate]
  );

  // Get all results as flat array for pagination
  const allResults = useMemo(() => {
    const combined = [
      ...results.projects.map((r) => ({ ...r, type: "project" as const })),
      ...results.clients.map((r) => ({ ...r, type: "client" as const })),
      ...results.files.map((r) => ({ ...r, type: "file" as const })),
      ...results.annotations.map((r) => ({ ...r, type: "annotation" as const })),
      ...results.members.map((r) => ({ ...r, type: "member" as const })),
    ];

    // Sort based on selection
    if (sortBy === "date_desc") {
      combined.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } else if (sortBy === "date_asc") {
      combined.sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
    }

    return combined;
  }, [results, sortBy]);

  // Pagination
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const totalPages = Math.ceil(allResults.length / pageSize);
  const paginatedResults = allResults.slice((page - 1) * pageSize, page * pageSize);

  // Reset page when results change
  useEffect(() => {
    setPage(1);
  }, [query, selectedTypes, dateFrom, dateTo, status]);

  // Get type icon
  const getTypeIcon = (type: SearchResultType) => {
    const found = FILTER_TYPES.find((t) => t.value === type);
    return found?.icon;
  };

  // Get status color
  const getStatusColor = (statusValue: string) => {
    switch (statusValue) {
      case "active":
        return "bg-green-500/20 text-green-400";
      case "archived":
        return "bg-gray-500/20 text-gray-400";
      case "draft":
        return "bg-yellow-500/20 text-yellow-400";
      case "review":
        return "bg-blue-500/20 text-blue-400";
      case "approved":
        return "bg-green-500/20 text-green-400";
      case "rejected":
        return "bg-red-500/20 text-red-400";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  const hasActiveFilters = selectedTypes.length > 0 || dateFrom || dateTo || status;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text mb-2">Recherche</h1>
        <p className="text-text-secondary">
          Recherchez dans tous vos projets, clients, fichiers et annotations.
        </p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="relative">
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted pointer-events-none"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="9" cy="9" r="6" />
            <path d="M17 17l-4-4" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchInput}
            placeholder="Rechercher par nom, email, contenu..."
            className="w-full h-12 pl-12 pr-4 bg-bg-subtle border border-border rounded-xl text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-orange/50 focus:border-orange transition-all"
          />
          {isLoading && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5">
              <div className="w-full h-full border-2 border-orange border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      </form>

      {/* Filters bar */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {/* Type filters */}
        <div className="flex flex-wrap gap-2">
          {FILTER_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              onClick={() => toggleType(type.value)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                selectedTypes.includes(type.value)
                  ? "bg-orange text-black"
                  : "bg-bg-subtle text-text-secondary hover:bg-bg-elevated hover:text-text"
              }`}
            >
              {type.icon}
              {type.label}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Filter toggle */}
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            showFilters || hasActiveFilters
              ? "bg-orange-muted text-orange"
              : "bg-bg-subtle text-text-secondary hover:bg-bg-elevated hover:text-text"
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 4h12M4 8h8M6 12h4" strokeLinecap="round" />
          </svg>
          Filtres
          {hasActiveFilters && (
            <span className="w-5 h-5 rounded-full bg-orange text-black text-xs flex items-center justify-center">
              {(selectedTypes.length > 0 ? 1 : 0) + (dateFrom ? 1 : 0) + (dateTo ? 1 : 0) + (status ? 1 : 0)}
            </span>
          )}
        </button>

        {/* Sort dropdown */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-1.5 bg-bg-subtle border border-border rounded-lg text-sm text-text focus:outline-none focus:ring-2 focus:ring-orange/50"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Extended filters panel */}
      {showFilters && (
        <div className="bg-bg-subtle border border-border rounded-xl p-4 mb-6 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Date from */}
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Date de debut
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 bg-bg-card border border-border rounded-lg text-sm text-text focus:outline-none focus:ring-2 focus:ring-orange/50"
              />
            </div>

            {/* Date to */}
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Date de fin
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 bg-bg-card border border-border rounded-lg text-sm text-text focus:outline-none focus:ring-2 focus:ring-orange/50"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Statut
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 bg-bg-card border border-border rounded-lg text-sm text-text focus:outline-none focus:ring-2 focus:ring-orange/50"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm text-text-muted hover:text-text transition-colors"
            >
              Reinitialiser les filtres
            </button>

            {query && (
              <button
                type="button"
                onClick={() => setShowSaveModal(true)}
                className="flex items-center gap-1.5 text-sm text-orange hover:text-orange-light transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M7 1v12M1 7h12" strokeLinecap="round" />
                </svg>
                Sauvegarder cette recherche
              </button>
            )}
          </div>
        </div>
      )}

      {/* Saved searches */}
      {savedSearches.length > 0 && !query && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-text-secondary mb-3">Recherches sauvegardees</h3>
          <div className="flex flex-wrap gap-2">
            {savedSearches.map((saved) => (
              <div
                key={saved.id}
                className="group flex items-center gap-2 px-3 py-1.5 bg-bg-subtle border border-border rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => loadSavedSearch(saved)}
                  className="text-sm text-text hover:text-orange transition-colors"
                >
                  {saved.name}
                </button>
                <button
                  type="button"
                  onClick={() => deleteSearch(saved.id)}
                  className="p-0.5 text-text-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M9 3L3 9M3 3l6 6" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      <div>
        {/* Results header */}
        {query && (
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-text-secondary">
              {isLoading ? (
                "Recherche en cours..."
              ) : (
                <>
                  <span className="font-medium text-text">{totalResults}</span> resultat
                  {totalResults !== 1 ? "s" : ""} pour &quot;{query}&quot;
                </>
              )}
            </p>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex items-start gap-4 p-4 bg-bg-card border border-border rounded-xl"
              >
                <div className="w-10 h-10 rounded-lg bg-bg-subtle animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 bg-bg-subtle rounded animate-pulse w-3/4" />
                  <div className="h-4 bg-bg-subtle rounded animate-pulse w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-red-500/20 flex items-center justify-center mx-auto mb-4">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16v.5" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-text mb-2">Erreur de recherche</h3>
            <p className="text-text-muted">{error}</p>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !error && query && !hasResults && (
          <div className="py-16 text-center">
            <div className="w-20 h-20 rounded-2xl bg-bg-subtle flex items-center justify-center mx-auto mb-6">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4-4" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-text mb-2">Aucun resultat</h3>
            <p className="text-text-muted max-w-md mx-auto mb-6">
              Aucun resultat ne correspond a &quot;{query}&quot;.
              Essayez avec d&apos;autres termes ou modifiez vos filtres.
            </p>
            <div className="text-sm text-text-secondary space-y-1">
              <p className="font-medium">Conseils de recherche :</p>
              <ul className="text-left max-w-xs mx-auto pl-4 space-y-1">
                <li>- Verifiez l&apos;orthographe des mots</li>
                <li>- Utilisez des termes plus generaux</li>
                <li>- Utilisez &quot;terme exact&quot; pour une recherche precise</li>
                <li>- Utilisez -mot pour exclure un terme</li>
              </ul>
            </div>
          </div>
        )}

        {/* No query state */}
        {!query && !isLoading && (
          <div className="py-16 text-center">
            <div className="w-20 h-20 rounded-2xl bg-bg-subtle flex items-center justify-center mx-auto mb-6">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4-4" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-text mb-2">Recherchez dans votre workspace</h3>
            <p className="text-text-muted max-w-md mx-auto">
              Tapez un terme pour rechercher dans vos projets, clients, fichiers, annotations et membres d&apos;equipe.
            </p>

            {/* Recent searches */}
            {recentSearches.length > 0 && (
              <div className="mt-8">
                <h4 className="text-sm font-medium text-text-secondary mb-3">Recherches recentes</h4>
                <div className="flex flex-wrap justify-center gap-2">
                  {recentSearches.slice(0, 5).map((term, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setSearchQuery(term);
                        searchImmediate(term);
                        updateURL(term);
                      }}
                      className="flex items-center gap-2 px-3 py-1.5 bg-bg-subtle border border-border rounded-lg text-sm text-text hover:border-orange transition-colors"
                    >
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <circle cx="8" cy="8" r="6" />
                        <path d="M8 4v4l2.5 2.5" strokeLinecap="round" />
                      </svg>
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Results list */}
        {!isLoading && !error && hasResults && (
          <>
            <div className="space-y-3">
              {paginatedResults.map((result) => (
                <Link
                  key={`${result.type}-${result.id}`}
                  href={result.url}
                  className="group flex items-start gap-4 p-4 bg-bg-card border border-border rounded-xl hover:border-orange/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-bg-subtle flex items-center justify-center flex-shrink-0 text-text-muted group-hover:text-orange group-hover:bg-orange-muted transition-colors">
                    {getTypeIcon(result.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="text-base font-medium text-text group-hover:text-orange transition-colors truncate"
                        dangerouslySetInnerHTML={highlightMatches(result.title, query)}
                      />
                      {result.status && (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${getStatusColor(result.status)}`}>
                          {result.status}
                        </span>
                      )}
                    </div>

                    {result.subtitle && (
                      <p
                        className="text-sm text-text-muted truncate"
                        dangerouslySetInnerHTML={highlightMatches(result.subtitle, query)}
                      />
                    )}

                    {result.type === "annotation" && (
                      <p
                        className="text-sm text-text-secondary mt-1 line-clamp-2"
                        dangerouslySetInnerHTML={highlightMatches((result as { comment: string }).comment, query)}
                      />
                    )}

                    <div className="flex items-center gap-3 mt-2 text-xs text-text-muted">
                      <span className="capitalize">
                        {FILTER_TYPES.find((t) => t.value === result.type)?.label || result.type}
                      </span>
                      {result.createdAt && (
                        <>
                          <span>-</span>
                          <span>
                            {new Date(result.createdAt).toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <svg
                    className="w-5 h-5 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-2"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M7 4l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg bg-bg-subtle text-text-muted hover:bg-bg-elevated hover:text-text disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M10 4L6 8l4 4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .map((p, i, arr) => (
                      <div key={p} className="flex items-center">
                        {i > 0 && arr[i - 1] !== p - 1 && (
                          <span className="px-2 text-text-muted">...</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setPage(p)}
                          className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                            p === page
                              ? "bg-orange text-black"
                              : "bg-bg-subtle text-text-secondary hover:bg-bg-elevated hover:text-text"
                          }`}
                        >
                          {p}
                        </button>
                      </div>
                    ))}
                </div>

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-2 rounded-lg bg-bg-subtle text-text-muted hover:bg-bg-elevated hover:text-text disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Save search modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSaveModal(false)} />
          <div className="relative bg-bg-card border border-border rounded-2xl p-6 w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-lg font-semibold text-text mb-4">Sauvegarder la recherche</h3>
            <input
              type="text"
              value={savedSearchName}
              onChange={(e) => setSavedSearchName(e.target.value)}
              placeholder="Nom de la recherche"
              className="w-full px-4 py-2 bg-bg-subtle border border-border rounded-lg text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-orange/50 mb-4"
              autoFocus
            />
            <div className="text-sm text-text-muted mb-4">
              <p>Recherche : &quot;{query}&quot;</p>
              {selectedTypes.length > 0 && (
                <p>Types : {selectedTypes.map((t) => FILTER_TYPES.find((f) => f.value === t)?.label).join(", ")}</p>
              )}
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="btn btn-ghost"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSaveSearch}
                disabled={!savedSearchName.trim()}
                className="btn btn-primary disabled:opacity-50"
              >
                Sauvegarder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-bg-subtle rounded w-48 mb-4" />
          <div className="h-12 bg-bg-subtle rounded-xl mb-6" />
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-24 bg-bg-subtle rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    }>
      <SearchPageContent />
    </Suspense>
  );
}
