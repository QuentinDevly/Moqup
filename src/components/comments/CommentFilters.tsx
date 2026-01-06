"use client";

import { useState } from "react";

export type SortOption = "recent" | "oldest" | "most_reactions" | "most_replies";
export type FilterOption = "all" | "unresolved" | "pinned" | "my_comments" | "accepted";

interface CommentFiltersProps {
  sortBy: SortOption;
  filterBy: FilterOption;
  onSortChange: (sort: SortOption) => void;
  onFilterChange: (filter: FilterOption) => void;
  counts?: {
    all: number;
    unresolved: number;
    pinned: number;
    myComments: number;
    accepted: number;
  };
  brandColor?: string;
  showMyComments?: boolean;
}

export default function CommentFilters({
  sortBy,
  filterBy,
  onSortChange,
  onFilterChange,
  counts,
  brandColor = "#ff6600",
  showMyComments = true,
}: CommentFiltersProps) {
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  const sortOptions: { value: SortOption; label: string; icon: React.ReactNode }[] = [
    {
      value: "recent",
      label: "Plus recent",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.25" />
          <path d="M7 4v3l2 2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      value: "oldest",
      label: "Plus ancien",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.25" />
          <path d="M7 10V7l-2-2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      value: "most_reactions",
      label: "Plus de reactions",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.25" />
          <circle cx="5" cy="6" r="0.75" fill="currentColor" />
          <circle cx="9" cy="6" r="0.75" fill="currentColor" />
          <path d="M5 9c.5.5 1.5 1 2 1s1.5-.5 2-1" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      value: "most_replies",
      label: "Plus de reponses",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path
            d="M12 6.5a3.5 3.5 0 0 1-.4 1.6A3.56 3.56 0 0 1 8.5 10a3.5 3.5 0 0 1-1.6-.4L4 10.5l.9-2.9A3.5 3.5 0 0 1 4.5 6 3.56 3.56 0 0 1 6.4 3.1 3.5 3.5 0 0 1 8 2.7h.5a3.56 3.56 0 0 1 3.5 3.5v.3z"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
  ];

  const filterOptions: { value: FilterOption; label: string; count?: number }[] = [
    { value: "all", label: "Toutes", count: counts?.all },
    { value: "unresolved", label: "Non resolues", count: counts?.unresolved },
    { value: "pinned", label: "Epinglees", count: counts?.pinned },
    ...(showMyComments ? [{ value: "my_comments" as FilterOption, label: "Mes commentaires", count: counts?.myComments }] : []),
    { value: "accepted", label: "Avec reponse", count: counts?.accepted },
  ];

  const currentSort = sortOptions.find((s) => s.value === sortBy);

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {/* Filter buttons */}
      <div className="flex gap-1 bg-bg-elevated p-1 rounded-xl overflow-x-auto">
        {filterOptions.map((option) => (
          <button
            key={option.value}
            onClick={() => onFilterChange(option.value)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap flex items-center gap-1.5 ${
              filterBy === option.value
                ? "text-black shadow-sm"
                : "text-text-muted hover:text-text hover:bg-bg-subtle"
            }`}
            style={{
              backgroundColor: filterBy === option.value ? brandColor : undefined,
              boxShadow: filterBy === option.value ? `0 2px 8px ${brandColor}40` : undefined,
            }}
          >
            {option.label}
            {option.count !== undefined && option.count > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                  filterBy === option.value
                    ? "bg-black/20 text-black"
                    : "bg-bg-subtle text-text-muted"
                }`}
              >
                {option.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Sort dropdown */}
      <div className="relative ml-auto">
        <button
          onClick={() => setShowSortDropdown(!showSortDropdown)}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text bg-bg-elevated rounded-lg transition-colors"
        >
          {currentSort?.icon}
          <span className="hidden sm:inline">{currentSort?.label}</span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            className={`transition-transform ${showSortDropdown ? "rotate-180" : ""}`}
          >
            <path
              d="M3 4.5l3 3 3-3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Sort dropdown menu */}
        {showSortDropdown && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowSortDropdown(false)}
            />
            <div className="absolute right-0 top-full mt-1 w-44 bg-bg-card border border-border rounded-xl shadow-xl z-50 py-1 animate-in fade-in slide-in-from-top-2 duration-150">
              {sortOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    onSortChange(option.value);
                    setShowSortDropdown(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                    sortBy === option.value
                      ? "text-orange bg-orange-muted/30"
                      : "text-text hover:bg-bg-subtle"
                  }`}
                  style={{
                    color: sortBy === option.value ? brandColor : undefined,
                    backgroundColor: sortBy === option.value ? `${brandColor}15` : undefined,
                  }}
                >
                  {option.icon}
                  {option.label}
                  {sortBy === option.value && (
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      className="ml-auto"
                    >
                      <path
                        d="M2.5 6l2.5 2.5 4.5-4.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Quick filter chips for mobile/compact view
interface QuickFilterChipsProps {
  activeFilters: FilterOption[];
  onToggle: (filter: FilterOption) => void;
  brandColor?: string;
}

export function QuickFilterChips({
  activeFilters,
  onToggle,
  brandColor = "#ff6600",
}: QuickFilterChipsProps) {
  const chips: { value: FilterOption; label: string; icon: React.ReactNode }[] = [
    {
      value: "unresolved",
      label: "Non resolues",
      icon: (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.25" />
        </svg>
      ),
    },
    {
      value: "pinned",
      label: "Epinglees",
      icon: (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path
            d="M7.5 1.5L10.5 4.5L6.5 8.5L4.5 10.5L4 8L1.5 7.5L3.5 5.5L7.5 1.5Z"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      value: "accepted",
      label: "Avec reponse",
      icon: (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path
            d="M2.5 6l2.5 2.5 4.5-4.5"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="flex gap-2 flex-wrap">
      {chips.map((chip) => {
        const isActive = activeFilters.includes(chip.value);
        return (
          <button
            key={chip.value}
            onClick={() => onToggle(chip.value)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full transition-all ${
              isActive
                ? "text-black"
                : "bg-bg-subtle text-text-muted hover:bg-bg-elevated hover:text-text"
            }`}
            style={{
              backgroundColor: isActive ? brandColor : undefined,
              boxShadow: isActive ? `0 2px 8px ${brandColor}40` : undefined,
            }}
          >
            {chip.icon}
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}

// Search input for comments
interface CommentSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  brandColor?: string;
}

export function CommentSearch({
  value,
  onChange,
  placeholder = "Rechercher...",
  brandColor = "#ff6600",
}: CommentSearchProps) {
  return (
    <div className="relative">
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
      >
        <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.25" />
        <path d="M9.5 9.5l2 2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-8 py-2 text-sm bg-bg-elevated border border-border rounded-lg text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:border-transparent transition-all"
        style={{
          // @ts-ignore - CSS custom property
          "--tw-ring-color": brandColor,
        }}
      />
      {value && (
        <button
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-bg-subtle flex items-center justify-center text-text-muted hover:text-text hover:bg-bg-card transition-colors"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path
              d="M7.5 2.5L2.5 7.5M2.5 2.5l5 5"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
