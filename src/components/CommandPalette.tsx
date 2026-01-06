"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useCommandPalette, RecentItem } from "@/contexts/CommandPaletteContext";

// =============================================================================
// TYPES
// =============================================================================

interface CommandItem {
  id: string;
  name: string;
  href: string;
  category: CommandCategory;
  shortcut?: string;
  icon: React.ReactNode;
  keywords?: string[];
}

type CommandCategory =
  | "recent"
  | "projects"
  | "clients"
  | "files"
  | "actions"
  | "navigation";

interface SearchResult extends CommandItem {
  matchScore: number;
  highlightedName: React.ReactNode;
}

interface CategoryGroup {
  category: CommandCategory;
  label: string;
  items: SearchResult[];
}

// =============================================================================
// ICONS
// =============================================================================

const Icons = {
  search: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="9" cy="9" r="6" />
      <path d="M13.5 13.5L17 17" strokeLinecap="round" />
    </svg>
  ),
  project: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <path d="M2 6h12" />
    </svg>
  ),
  client: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="5" r="2.5" />
      <path d="M3 14c0-2.5 2.5-4.5 5-4.5s5 2 5 4.5" />
    </svg>
  ),
  file: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M9 2H4.5A1.5 1.5 0 003 3.5v9A1.5 1.5 0 004.5 14h7a1.5 1.5 0 001.5-1.5V6L9 2z" />
      <path d="M9 2v4h4" />
    </svg>
  ),
  plus: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 3v10M3 8h10" strokeLinecap="round" />
    </svg>
  ),
  analytics: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2 14l3.5-5 3 3.5 5.5-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  team: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="6" cy="5" r="2" />
      <circle cx="11" cy="5" r="2" />
      <path d="M2 13c0-2 1.5-3.5 4-3.5 1 0 1.8.2 2.5.6M9 13c0-2 1.5-3.5 4-3.5" />
    </svg>
  ),
  settings: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="8" r="2" />
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2M2.93 2.93l1.41 1.41M11.66 11.66l1.41 1.41M2.93 13.07l1.41-1.41M11.66 4.34l1.41-1.41" />
    </svg>
  ),
  dashboard: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
      <rect x="9" y="9" width="5" height="5" rx="1" />
    </svg>
  ),
  notifications: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 5.5A4 4 0 004 5.5c0 4.67-2 6-2 6h12s-2-1.33-2-6" />
      <path d="M9.15 13a1.5 1.5 0 01-2.3 0" />
    </svg>
  ),
  billing: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="4" width="12" height="8" rx="1.5" />
      <path d="M2 7h12" />
    </svg>
  ),
  clock: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.5v4l2.5 1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  arrow: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M5 3l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

// =============================================================================
// FUZZY SEARCH
// =============================================================================

function fuzzyMatch(text: string, query: string): { match: boolean; score: number; indices: number[] } {
  const textLower = text.toLowerCase();
  const queryLower = query.toLowerCase();

  if (!query) {
    return { match: true, score: 0, indices: [] };
  }

  // Exact match
  if (textLower === queryLower) {
    return { match: true, score: 100, indices: Array.from({ length: text.length }, (_, i) => i) };
  }

  // Starts with
  if (textLower.startsWith(queryLower)) {
    return { match: true, score: 90, indices: Array.from({ length: query.length }, (_, i) => i) };
  }

  // Contains
  const containsIndex = textLower.indexOf(queryLower);
  if (containsIndex !== -1) {
    return {
      match: true,
      score: 70,
      indices: Array.from({ length: query.length }, (_, i) => containsIndex + i),
    };
  }

  // Fuzzy match
  let queryIndex = 0;
  const indices: number[] = [];
  let consecutiveBonus = 0;
  let score = 0;

  for (let i = 0; i < text.length && queryIndex < query.length; i++) {
    if (textLower[i] === queryLower[queryIndex]) {
      indices.push(i);

      // Bonus for consecutive matches
      if (indices.length > 1 && indices[indices.length - 1] === indices[indices.length - 2] + 1) {
        consecutiveBonus += 5;
      }

      // Bonus for match at start of word
      if (i === 0 || text[i - 1] === " " || text[i - 1] === "-" || text[i - 1] === "_") {
        score += 10;
      }

      queryIndex++;
    }
  }

  if (queryIndex === query.length) {
    // Base score + consecutive bonus - penalty for gaps
    const gaps = indices.length > 1
      ? indices[indices.length - 1] - indices[0] - (indices.length - 1)
      : 0;
    score += 50 + consecutiveBonus - gaps * 2;
    return { match: true, score: Math.max(score, 1), indices };
  }

  return { match: false, score: 0, indices: [] };
}

function highlightMatches(text: string, indices: number[]): React.ReactNode {
  if (indices.length === 0) return text;

  const result: React.ReactNode[] = [];
  let lastIndex = 0;

  indices.forEach((index, i) => {
    if (index > lastIndex) {
      result.push(text.slice(lastIndex, index));
    }
    result.push(
      <span key={i} className="text-orange font-medium">
        {text[index]}
      </span>
    );
    lastIndex = index + 1;
  });

  if (lastIndex < text.length) {
    result.push(text.slice(lastIndex));
  }

  return <>{result}</>;
}

// =============================================================================
// STATIC DATA
// =============================================================================

const quickActions: CommandItem[] = [
  {
    id: "new-project",
    name: "Nouveau projet",
    href: "/projects/new",
    category: "actions",
    shortcut: "N",
    icon: Icons.plus,
    keywords: ["create", "add", "project", "nouveau"],
  },
  {
    id: "new-client",
    name: "Nouveau client",
    href: "/clients/new",
    category: "actions",
    shortcut: "C",
    icon: Icons.client,
    keywords: ["create", "add", "client", "nouveau"],
  },
  {
    id: "analytics",
    name: "Analytics",
    href: "/analytics",
    category: "actions",
    shortcut: "A",
    icon: Icons.analytics,
    keywords: ["stats", "statistics", "graphs", "charts"],
  },
  {
    id: "team",
    name: "Equipe",
    href: "/team",
    category: "actions",
    shortcut: "T",
    icon: Icons.team,
    keywords: ["members", "users", "team", "equipe"],
  },
  {
    id: "settings",
    name: "Parametres",
    href: "/settings",
    category: "actions",
    shortcut: "S",
    icon: Icons.settings,
    keywords: ["config", "preferences", "parametres"],
  },
];

const navigationItems: CommandItem[] = [
  {
    id: "nav-dashboard",
    name: "Dashboard",
    href: "/dashboard",
    category: "navigation",
    icon: Icons.dashboard,
    keywords: ["home", "accueil", "main"],
  },
  {
    id: "nav-projects",
    name: "Projets",
    href: "/dashboard",
    category: "navigation",
    icon: Icons.project,
    keywords: ["projects", "projets"],
  },
  {
    id: "nav-clients",
    name: "Clients",
    href: "/clients",
    category: "navigation",
    icon: Icons.client,
    keywords: ["customers", "clients"],
  },
  {
    id: "nav-analytics",
    name: "Analytics",
    href: "/analytics",
    category: "navigation",
    icon: Icons.analytics,
    keywords: ["stats", "statistics"],
  },
  {
    id: "nav-team",
    name: "Equipe",
    href: "/team",
    category: "navigation",
    icon: Icons.team,
    keywords: ["members", "team"],
  },
  {
    id: "nav-settings",
    name: "Parametres",
    href: "/settings",
    category: "navigation",
    icon: Icons.settings,
    keywords: ["config", "preferences"],
  },
  {
    id: "nav-notifications",
    name: "Notifications",
    href: "/notifications",
    category: "navigation",
    icon: Icons.notifications,
    keywords: ["alerts", "messages"],
  },
  {
    id: "nav-billing",
    name: "Facturation",
    href: "/settings/billing",
    category: "navigation",
    icon: Icons.billing,
    keywords: ["billing", "payment", "subscription"],
  },
  {
    id: "nav-integrations",
    name: "Integrations",
    href: "/settings/integrations",
    category: "navigation",
    icon: Icons.settings,
    keywords: ["slack", "webhooks", "api"],
  },
];

const categoryLabels: Record<CommandCategory, string> = {
  recent: "Recent",
  projects: "Projets",
  clients: "Clients",
  files: "Fichiers",
  actions: "Actions rapides",
  navigation: "Navigation",
};

const categoryOrder: CommandCategory[] = [
  "recent",
  "actions",
  "projects",
  "clients",
  "files",
  "navigation",
];

// =============================================================================
// HOOKS
// =============================================================================

interface SearchableData {
  projects: CommandItem[];
  clients: CommandItem[];
  files: CommandItem[];
}

function useSearchableData(): SearchableData {
  const [data, setData] = useState<SearchableData>({
    projects: [],
    clients: [],
    files: [],
  });

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch projects
        const projectsRes = await fetch("/api/search?type=projects");
        if (projectsRes.ok) {
          const projectsData = await projectsRes.json();
          const projects: CommandItem[] = (projectsData.items || []).map(
            (p: { id: string; name: string; client_name?: string }) => ({
              id: `project-${p.id}`,
              name: p.name,
              href: `/projects/${p.id}`,
              category: "projects" as CommandCategory,
              icon: Icons.project,
              keywords: [p.client_name].filter(Boolean),
            })
          );
          setData((prev) => ({ ...prev, projects }));
        }

        // Fetch clients
        const clientsRes = await fetch("/api/search?type=clients");
        if (clientsRes.ok) {
          const clientsData = await clientsRes.json();
          const clients: CommandItem[] = (clientsData.items || []).map(
            (c: { id: string; name: string; email?: string }) => ({
              id: `client-${c.id}`,
              name: c.name,
              href: `/clients/${c.id}`,
              category: "clients" as CommandCategory,
              icon: Icons.client,
              keywords: [c.email].filter(Boolean),
            })
          );
          setData((prev) => ({ ...prev, clients }));
        }

        // Fetch files
        const filesRes = await fetch("/api/search?type=files");
        if (filesRes.ok) {
          const filesData = await filesRes.json();
          const files: CommandItem[] = (filesData.items || []).map(
            (f: { id: string; name: string; project_id: string; project_name?: string }) => ({
              id: `file-${f.id}`,
              name: f.name,
              href: `/projects/${f.project_id}/files/${f.id}`,
              category: "files" as CommandCategory,
              icon: Icons.file,
              keywords: [f.project_name].filter(Boolean),
            })
          );
          setData((prev) => ({ ...prev, files }));
        }
      } catch (error) {
        console.error("Failed to fetch searchable data:", error);
      }
    }

    fetchData();
  }, []);

  return data;
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function CommandPalette() {
  const { isOpen, close, recentItems, addRecentItem } = useCommandPalette();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const searchableData = useSearchableData();

  // Convert recent items to command items
  const recentCommandItems: CommandItem[] = useMemo(() => {
    return recentItems.map((item: RecentItem) => ({
      id: `recent-${item.id}`,
      name: item.name,
      href: item.href,
      category: "recent" as CommandCategory,
      icon: item.type === "project" ? Icons.project
          : item.type === "client" ? Icons.client
          : item.type === "file" ? Icons.file
          : Icons.dashboard,
      keywords: [],
    }));
  }, [recentItems]);

  // All searchable items
  const allItems = useMemo(() => {
    return [
      ...quickActions,
      ...navigationItems,
      ...searchableData.projects,
      ...searchableData.clients,
      ...searchableData.files,
    ];
  }, [searchableData]);

  // Search and filter results
  const searchResults = useMemo((): CategoryGroup[] => {
    if (!query.trim()) {
      // Show recent items + quick actions when no query
      const groups: CategoryGroup[] = [];

      if (recentCommandItems.length > 0) {
        groups.push({
          category: "recent",
          label: categoryLabels.recent,
          items: recentCommandItems.map((item) => ({
            ...item,
            matchScore: 100,
            highlightedName: item.name,
          })),
        });
      }

      groups.push({
        category: "actions",
        label: categoryLabels.actions,
        items: quickActions.map((item) => ({
          ...item,
          matchScore: 100,
          highlightedName: item.name,
        })),
      });

      return groups;
    }

    // Search all items
    const results: SearchResult[] = [];

    for (const item of allItems) {
      // Match against name
      const nameMatch = fuzzyMatch(item.name, query);

      // Match against keywords
      let keywordScore = 0;
      if (item.keywords) {
        for (const keyword of item.keywords) {
          const kwMatch = fuzzyMatch(keyword, query);
          if (kwMatch.match) {
            keywordScore = Math.max(keywordScore, kwMatch.score * 0.8);
          }
        }
      }

      const bestScore = Math.max(nameMatch.score, keywordScore);

      if (nameMatch.match || keywordScore > 0) {
        results.push({
          ...item,
          matchScore: bestScore,
          highlightedName: nameMatch.match
            ? highlightMatches(item.name, nameMatch.indices)
            : item.name,
        });
      }
    }

    // Sort by score
    results.sort((a, b) => b.matchScore - a.matchScore);

    // Group by category
    const groupedMap = new Map<CommandCategory, SearchResult[]>();

    for (const result of results) {
      const existing = groupedMap.get(result.category) || [];
      if (existing.length < 5) { // Limit to 5 per category
        existing.push(result);
        groupedMap.set(result.category, existing);
      }
    }

    // Convert to array and sort by category order
    const groups: CategoryGroup[] = [];
    for (const category of categoryOrder) {
      const items = groupedMap.get(category);
      if (items && items.length > 0) {
        groups.push({
          category,
          label: categoryLabels[category],
          items,
        });
      }
    }

    return groups;
  }, [query, allItems, recentCommandItems]);

  // Flatten results for keyboard navigation
  const flatResults = useMemo(() => {
    return searchResults.flatMap((group) => group.items);
  }, [searchResults]);

  // Reset selection when results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchResults]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isOpen]);

  // Scroll selected item into view
  useEffect(() => {
    if (!listRef.current) return;
    const selectedElement = listRef.current.querySelector('[data-selected="true"]');
    if (selectedElement) {
      selectedElement.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex]);

  // Handle item selection
  const handleSelect = useCallback(
    (item: CommandItem | SearchResult) => {
      // Add to recent items
      const type = item.category === "projects" ? "project"
        : item.category === "clients" ? "client"
        : item.category === "files" ? "file"
        : "page";

      addRecentItem({
        id: item.id.replace(/^(recent-|project-|client-|file-)/, ""),
        type,
        name: item.name,
        href: item.href,
      });

      close();
      router.push(item.href);
    },
    [close, router, addRecentItem]
  );

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < flatResults.length - 1 ? prev + 1 : 0
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : flatResults.length - 1
          );
          break;
        case "Enter":
          e.preventDefault();
          if (flatResults[selectedIndex]) {
            handleSelect(flatResults[selectedIndex]);
          }
          break;
        case "Escape":
          e.preventDefault();
          close();
          break;
      }
    },
    [flatResults, selectedIndex, handleSelect, close]
  );

  if (!isOpen) return null;

  let currentIndex = 0;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={close}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="flex min-h-full items-start justify-center p-4 pt-[15vh]">
        <div
          className="relative w-full max-w-xl transform overflow-hidden rounded-2xl bg-bg-card border border-border shadow-2xl transition-all animate-in fade-in zoom-in-95 duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="command-palette-title"
        >
          {/* Search input */}
          <div className="flex items-center gap-3 px-4 border-b border-border">
            <span className="text-text-muted">{Icons.search}</span>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Rechercher des projets, clients, actions..."
              className="flex-1 py-4 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none"
              id="command-palette-title"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
            <kbd className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-md bg-bg-subtle text-text-muted text-xs font-medium">
              esc
            </kbd>
          </div>

          {/* Results */}
          <div
            ref={listRef}
            className="max-h-[60vh] overflow-y-auto overscroll-contain py-2"
          >
            {searchResults.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <div className="w-12 h-12 rounded-xl bg-bg-subtle flex items-center justify-center mx-auto mb-3">
                  {Icons.search}
                </div>
                <p className="text-text-secondary text-sm">
                  Aucun resultat pour &quot;{query}&quot;
                </p>
              </div>
            ) : (
              searchResults.map((group) => (
                <div key={group.category} className="mb-2">
                  {/* Category header */}
                  <div className="px-4 py-2 text-xs font-semibold text-text-muted uppercase tracking-wider">
                    {group.label}
                  </div>

                  {/* Items */}
                  <div>
                    {group.items.map((item) => {
                      const index = currentIndex++;
                      const isSelected = index === selectedIndex;

                      return (
                        <button
                          key={item.id}
                          onClick={() => handleSelect(item)}
                          onMouseEnter={() => setSelectedIndex(index)}
                          data-selected={isSelected}
                          className={`w-full px-4 py-2.5 flex items-center gap-3 text-left transition-colors ${
                            isSelected
                              ? "bg-orange-subtle text-text"
                              : "text-text-secondary hover:bg-bg-subtle hover:text-text"
                          }`}
                        >
                          {/* Icon */}
                          <span
                            className={`flex-shrink-0 ${
                              isSelected ? "text-orange" : "text-text-muted"
                            }`}
                          >
                            {item.icon}
                          </span>

                          {/* Name */}
                          <span className="flex-1 truncate">
                            {item.highlightedName}
                          </span>

                          {/* Shortcut */}
                          {item.shortcut && (
                            <kbd
                              className={`hidden sm:flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${
                                isSelected
                                  ? "bg-orange-muted text-orange"
                                  : "bg-bg-subtle text-text-muted"
                              }`}
                            >
                              {item.shortcut}
                            </kbd>
                          )}

                          {/* Arrow indicator for selected */}
                          {isSelected && (
                            <span className="text-orange">{Icons.arrow}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-border flex items-center justify-between text-xs text-text-muted">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-bg-subtle">↑↓</kbd>
                Naviguer
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-bg-subtle">↵</kbd>
                Selectionner
              </span>
              <span className="hidden sm:flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-bg-subtle">esc</kbd>
                Fermer
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-bg-subtle">⌘</kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-bg-subtle">K</kbd>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// TRIGGER BUTTON (optional, can be used in the header)
// =============================================================================

export function CommandPaletteTrigger() {
  const { open } = useCommandPalette();

  return (
    <button
      onClick={open}
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-bg-subtle border border-border text-text-secondary text-sm hover:bg-bg-card hover:border-border-light transition-colors"
    >
      {Icons.search}
      <span className="hidden sm:inline">Rechercher...</span>
      <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-bg-elevated text-text-muted text-xs">
        <span>⌘</span>K
      </kbd>
    </button>
  );
}
