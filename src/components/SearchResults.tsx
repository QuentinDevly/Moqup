"use client";

import Link from "next/link";
import { memo, useMemo } from "react";
import type {
  GroupedSearchResults,
  SearchResult,
  ProjectSearchResult,
  ClientSearchResult,
  FileSearchResult,
  AnnotationSearchResult,
  MemberSearchResult,
  SearchResultType,
} from "@/hooks/useSearch";
import { highlightMatches } from "@/hooks/useSearch";

interface SearchResultsProps {
  results: GroupedSearchResults;
  query: string;
  maxPerCategory?: number;
  onResultClick?: (result: SearchResult) => void;
  showSeeAll?: boolean;
  compact?: boolean;
}

// Icon components
const ProjectIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="2" y="3" width="12" height="10" rx="1.5" />
    <path d="M2 6h12" />
  </svg>
);

const ClientIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="8" cy="5" r="2.5" />
    <path d="M3 14c0-2.5 2.5-4.5 5-4.5s5 2 5 4.5" />
  </svg>
);

const FileIcon = ({ type }: { type: "image" | "video" | "pdf" }) => {
  if (type === "video") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="2" y="3" width="12" height="10" rx="1.5" />
        <path d="M6.5 6l4 2-4 2V6z" fill="currentColor" />
      </svg>
    );
  }
  if (type === "pdf") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M4 2h5l4 4v8a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z" />
        <path d="M9 2v4h4" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <circle cx="5.5" cy="7" r="1" />
      <path d="M14 11l-3-3-2 2-2-2-4 4" />
    </svg>
  );
};

const AnnotationIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M14 8.5c0 2.5-2.5 4.5-6 4.5-.6 0-1.2-.05-1.75-.15L3 14l1.25-2.5C3.46 10.7 3 9.65 3 8.5 3 6 5.5 4 9 4c3 0 5 2 5 4.5z" />
  </svg>
);

const MemberIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="6" cy="5" r="2" />
    <circle cx="11" cy="5" r="2" />
    <path d="M2 13c0-2 1.5-3.5 4-3.5 1 0 1.8.2 2.5.6M9 13c0-2 1.5-3.5 4-3.5" />
  </svg>
);

const getCategoryInfo = (type: SearchResultType) => {
  switch (type) {
    case "project":
      return { label: "Projets", icon: <ProjectIcon />, color: "text-blue-400" };
    case "client":
      return { label: "Clients", icon: <ClientIcon />, color: "text-purple-400" };
    case "file":
      return { label: "Fichiers", icon: <FileIcon type="image" />, color: "text-green-400" };
    case "annotation":
      return { label: "Annotations", icon: <AnnotationIcon />, color: "text-yellow-400" };
    case "member":
      return { label: "Membres", icon: <MemberIcon />, color: "text-pink-400" };
    default:
      return { label: "Autres", icon: null, color: "text-text-secondary" };
  }
};

// Status badge component
const StatusBadge = ({ status }: { status: string }) => {
  const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
    active: { bg: "bg-green-500/20", text: "text-green-400", label: "Actif" },
    archived: { bg: "bg-gray-500/20", text: "text-gray-400", label: "Archive" },
    draft: { bg: "bg-yellow-500/20", text: "text-yellow-400", label: "Brouillon" },
    review: { bg: "bg-blue-500/20", text: "text-blue-400", label: "En revue" },
    approved: { bg: "bg-green-500/20", text: "text-green-400", label: "Approuve" },
    rejected: { bg: "bg-red-500/20", text: "text-red-400", label: "Rejete" },
    pending: { bg: "bg-yellow-500/20", text: "text-yellow-400", label: "En attente" },
  };

  const config = statusConfig[status] || statusConfig.active;

  return (
    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
};

// Individual result item component
const ResultItem = memo(function ResultItem({
  result,
  query,
  onResultClick,
  compact,
}: {
  result: SearchResult;
  query: string;
  onResultClick?: (result: SearchResult) => void;
  compact?: boolean;
}) {
  const handleClick = () => {
    onResultClick?.(result);
  };

  const renderIcon = () => {
    switch (result.type) {
      case "project":
        return <ProjectIcon />;
      case "client":
        return <ClientIcon />;
      case "file":
        return <FileIcon type={(result as FileSearchResult).fileType} />;
      case "annotation":
        return <AnnotationIcon />;
      case "member":
        return <MemberIcon />;
    }
  };

  const renderSubtitle = () => {
    switch (result.type) {
      case "project": {
        const project = result as ProjectSearchResult;
        return project.clientName || "Sans client";
      }
      case "client": {
        const client = result as ClientSearchResult;
        return client.email || "Pas d'email";
      }
      case "file": {
        const file = result as FileSearchResult;
        return file.projectName;
      }
      case "annotation": {
        const annotation = result as AnnotationSearchResult;
        return `${annotation.projectName} - ${annotation.fileName}`;
      }
      case "member": {
        const member = result as MemberSearchResult;
        return member.email;
      }
    }
  };

  const categoryInfo = getCategoryInfo(result.type);

  return (
    <Link
      href={result.url}
      onClick={handleClick}
      className={`group flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-bg-subtle transition-colors ${
        compact ? "py-2" : ""
      }`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-bg-subtle group-hover:bg-bg-elevated transition-colors ${categoryInfo.color}`}
      >
        {renderIcon()}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p
            className="text-sm font-medium text-text truncate"
            dangerouslySetInnerHTML={highlightMatches(result.title, query)}
          />
          {result.status && <StatusBadge status={result.status} />}
        </div>
        <p
          className="text-xs text-text-muted truncate mt-0.5"
          dangerouslySetInnerHTML={highlightMatches(renderSubtitle(), query)}
        />
        {result.type === "annotation" && !compact && (
          <p
            className="text-xs text-text-secondary mt-1 line-clamp-2"
            dangerouslySetInnerHTML={highlightMatches(
              (result as AnnotationSearchResult).comment,
              query
            )}
          />
        )}
      </div>

      <svg
        className="w-4 h-4 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="M5 3l6 5-6 5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
});

// Category section component
const CategorySection = memo(function CategorySection({
  type,
  results,
  query,
  onResultClick,
  showSeeAll,
  maxResults,
  totalCount,
  compact,
}: {
  type: SearchResultType;
  results: SearchResult[];
  query: string;
  onResultClick?: (result: SearchResult) => void;
  showSeeAll?: boolean;
  maxResults: number;
  totalCount?: number;
  compact?: boolean;
}) {
  if (results.length === 0) return null;

  const categoryInfo = getCategoryInfo(type);
  const hasMore = totalCount ? totalCount > results.length : results.length >= maxResults;

  return (
    <div className="py-2">
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <span className={categoryInfo.color}>{categoryInfo.icon}</span>
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
            {categoryInfo.label}
          </span>
          {totalCount && (
            <span className="text-xs text-text-muted">({totalCount})</span>
          )}
        </div>
        {showSeeAll && hasMore && (
          <Link
            href={`/search?q=${encodeURIComponent(query)}&type=${type}`}
            className="text-xs text-orange hover:text-orange-light transition-colors"
          >
            Voir tous
          </Link>
        )}
      </div>
      <div className="space-y-0.5">
        {results.map((result) => (
          <ResultItem
            key={result.id}
            result={result}
            query={query}
            onResultClick={onResultClick}
            compact={compact}
          />
        ))}
      </div>
    </div>
  );
});

// Main component
export const SearchResults = memo(function SearchResults({
  results,
  query,
  maxPerCategory = 5,
  onResultClick,
  showSeeAll = true,
  compact = false,
}: SearchResultsProps) {
  const hasResults = useMemo(() => {
    return (
      results.projects.length > 0 ||
      results.clients.length > 0 ||
      results.files.length > 0 ||
      results.annotations.length > 0 ||
      results.members.length > 0
    );
  }, [results]);

  if (!hasResults) {
    return (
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
        <h3 className="text-base font-medium text-text mb-1">Aucun resultat</h3>
        <p className="text-sm text-text-muted max-w-xs mx-auto">
          Aucun resultat pour &quot;{query}&quot;. Essayez avec d&apos;autres termes.
        </p>
        <div className="mt-4 space-y-1 text-xs text-text-secondary">
          <p>Suggestions:</p>
          <ul className="text-left max-w-xs mx-auto pl-4">
            <li>- Verifiez l&apos;orthographe</li>
            <li>- Utilisez des termes plus generaux</li>
            <li>- Utilisez &quot;terme exact&quot; pour une recherche precise</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {results.projects.length > 0 && (
        <CategorySection
          type="project"
          results={results.projects.map((p) => ({
            ...p,
            type: "project" as const,
          }))}
          query={query}
          onResultClick={onResultClick}
          showSeeAll={showSeeAll}
          maxResults={maxPerCategory}
          compact={compact}
        />
      )}
      {results.clients.length > 0 && (
        <CategorySection
          type="client"
          results={results.clients.map((c) => ({
            ...c,
            type: "client" as const,
          }))}
          query={query}
          onResultClick={onResultClick}
          showSeeAll={showSeeAll}
          maxResults={maxPerCategory}
          compact={compact}
        />
      )}
      {results.files.length > 0 && (
        <CategorySection
          type="file"
          results={results.files.map((f) => ({
            ...f,
            type: "file" as const,
          }))}
          query={query}
          onResultClick={onResultClick}
          showSeeAll={showSeeAll}
          maxResults={maxPerCategory}
          compact={compact}
        />
      )}
      {results.annotations.length > 0 && (
        <CategorySection
          type="annotation"
          results={results.annotations.map((a) => ({
            ...a,
            type: "annotation" as const,
          }))}
          query={query}
          onResultClick={onResultClick}
          showSeeAll={showSeeAll}
          maxResults={maxPerCategory}
          compact={compact}
        />
      )}
      {results.members.length > 0 && (
        <CategorySection
          type="member"
          results={results.members.map((m) => ({
            ...m,
            type: "member" as const,
          }))}
          query={query}
          onResultClick={onResultClick}
          showSeeAll={showSeeAll}
          maxResults={maxPerCategory}
          compact={compact}
        />
      )}
    </div>
  );
});

// Loading skeleton
export const SearchResultsSkeleton = memo(function SearchResultsSkeleton({
  count = 5,
}: {
  count?: number;
}) {
  return (
    <div className="py-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-start gap-3 px-3 py-2.5">
          <div className="w-8 h-8 rounded-lg bg-bg-subtle animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-bg-subtle rounded animate-pulse w-3/4" />
            <div className="h-3 bg-bg-subtle rounded animate-pulse w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
});

export default SearchResults;
