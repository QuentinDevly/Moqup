"use client";

import { useKeyboard, ShortcutScope } from "@/contexts/KeyboardContext";
import { ShortcutHint } from "./ShortcutHint";

// =============================================================================
// TYPES
// =============================================================================

interface ShortcutsFooterProps {
  scope?: ShortcutScope;
  showGlobal?: boolean;
  className?: string;
  maxShortcuts?: number;
}

interface ShortcutItem {
  keys: string[];
  label: string;
  isSequence?: boolean;
}

// =============================================================================
// SHORTCUT PRESETS BY SCOPE
// =============================================================================

const scopeShortcuts: Record<ShortcutScope, ShortcutItem[]> = {
  global: [
    { keys: ["mod", "k"], label: "Recherche" },
    { keys: ["mod", "/"], label: "Raccourcis" },
    { keys: ["g", "h"], label: "Dashboard", isSequence: true },
  ],
  dashboard: [
    { keys: ["n"], label: "Nouveau" },
    { keys: ["/"], label: "Rechercher" },
    { keys: ["j"], label: "Suivant" },
    { keys: ["k"], label: "Precedent" },
    { keys: ["enter"], label: "Ouvrir" },
  ],
  list: [
    { keys: ["j"], label: "Bas" },
    { keys: ["k"], label: "Haut" },
    { keys: ["enter"], label: "Ouvrir" },
    { keys: ["e"], label: "Modifier" },
  ],
  viewer: [
    { keys: ["a"], label: "Annoter" },
    { keys: ["arrowleft"], label: "Precedent" },
    { keys: ["arrowright"], label: "Suivant" },
    { keys: ["f"], label: "Plein ecran" },
  ],
  annotations: [
    { keys: ["tab"], label: "Suivante" },
    { keys: ["m"], label: "Resoudre" },
    { keys: ["enter"], label: "Repondre" },
  ],
};

// =============================================================================
// COMPONENT
// =============================================================================

export default function ShortcutsFooter({
  scope,
  showGlobal = true,
  className = "",
  maxShortcuts = 6,
}: ShortcutsFooterProps) {
  const { currentScope, openShortcutsModal, isMac } = useKeyboard();

  // Determine which scope to show
  const activeScope = scope || currentScope;

  // Get shortcuts for the scope
  const scopeItems = scopeShortcuts[activeScope] || [];
  const globalItems = showGlobal ? scopeShortcuts.global.slice(0, 2) : [];

  // Combine and limit
  const allItems = [...scopeItems, ...globalItems].slice(0, maxShortcuts);

  if (allItems.length === 0) return null;

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 pointer-events-none ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 pb-4">
        <div className="flex items-center justify-center gap-4 py-2.5 px-4 rounded-xl bg-bg-card/95 backdrop-blur-xl border border-border shadow-lg pointer-events-auto">
          {/* Shortcuts */}
          {allItems.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-2 text-sm text-text-muted"
            >
              {item.isSequence ? (
                <span className="flex items-center gap-1">
                  {item.keys.map((key, j) => (
                    <span key={j} className="flex items-center">
                      <kbd className="px-1.5 py-0.5 rounded bg-bg-elevated text-text-secondary text-xs font-medium border border-border">
                        {key.toUpperCase()}
                      </kbd>
                      {j < item.keys.length - 1 && (
                        <span className="mx-0.5 text-text-muted text-xs">+</span>
                      )}
                    </span>
                  ))}
                </span>
              ) : (
                <ShortcutHint keys={item.keys} size="sm" />
              )}
              <span>{item.label}</span>
            </div>
          ))}

          {/* Divider */}
          <div className="w-px h-4 bg-border" />

          {/* Show all shortcuts button */}
          <button
            onClick={openShortcutsModal}
            className="flex items-center gap-2 text-sm text-text-muted hover:text-orange transition-colors"
          >
            <span>Tous les raccourcis</span>
            <ShortcutHint keys={["mod", "/"]} size="sm" variant="subtle" />
          </button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// COMPACT VARIANT
// A smaller version for tight spaces
// =============================================================================

interface CompactShortcutsFooterProps {
  shortcuts: ShortcutItem[];
  className?: string;
}

export function CompactShortcutsFooter({
  shortcuts,
  className = "",
}: CompactShortcutsFooterProps) {
  const { openShortcutsModal } = useKeyboard();

  return (
    <div
      className={`flex items-center gap-3 text-xs text-text-muted ${className}`}
    >
      {shortcuts.map((item, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <ShortcutHint keys={item.keys} size="sm" />
          <span>{item.label}</span>
        </div>
      ))}

      <button
        onClick={openShortcutsModal}
        className="flex items-center gap-1.5 hover:text-orange transition-colors ml-2"
      >
        <ShortcutHint keys={["mod", "/"]} size="sm" />
        <span>Plus</span>
      </button>
    </div>
  );
}

// =============================================================================
// INLINE VARIANT
// For use inside other components
// =============================================================================

interface InlineShortcutsProps {
  shortcuts: ShortcutItem[];
  className?: string;
}

export function InlineShortcuts({ shortcuts, className = "" }: InlineShortcutsProps) {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      {shortcuts.map((item, i) => (
        <div key={i} className="flex items-center gap-1.5 text-text-muted">
          <ShortcutHint keys={item.keys} size="sm" />
          <span className="text-xs">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

// =============================================================================
// VIEWER SHORTCUTS BAR
// Specific for the file viewer context
// =============================================================================

interface ViewerShortcutsBarProps {
  isVideo?: boolean;
  className?: string;
}

export function ViewerShortcutsBar({ isVideo = false, className = "" }: ViewerShortcutsBarProps) {
  const { openShortcutsModal } = useKeyboard();

  const shortcuts: ShortcutItem[] = isVideo
    ? [
        { keys: ["a"], label: "Annoter" },
        { keys: ["space"], label: "Lecture" },
        { keys: ["arrowleft"], label: "Prec." },
        { keys: ["arrowright"], label: "Suiv." },
        { keys: ["r"], label: "Resoudre" },
      ]
    : [
        { keys: ["a"], label: "Annoter" },
        { keys: ["+"], label: "Zoom +" },
        { keys: ["-"], label: "Zoom -" },
        { keys: ["0"], label: "Ajuster" },
        { keys: ["f"], label: "Plein ecran" },
      ];

  return (
    <div
      className={`flex items-center justify-between px-4 py-2 bg-bg-card/80 backdrop-blur-sm border-t border-border ${className}`}
    >
      <div className="flex items-center gap-3 text-xs">
        {shortcuts.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5 text-text-muted">
            <ShortcutHint keys={item.keys} size="sm" />
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      <button
        onClick={openShortcutsModal}
        className="flex items-center gap-1.5 text-xs text-text-muted hover:text-orange transition-colors"
      >
        <ShortcutHint keys={["mod", "/"]} size="sm" variant="subtle" />
        <span>Tous</span>
      </button>
    </div>
  );
}

// =============================================================================
// DASHBOARD SHORTCUTS BAR
// Specific for dashboard/list contexts
// =============================================================================

interface DashboardShortcutsBarProps {
  context?: "projects" | "clients" | "files";
  className?: string;
}

export function DashboardShortcutsBar({
  context = "projects",
  className = "",
}: DashboardShortcutsBarProps) {
  const { openShortcutsModal } = useKeyboard();

  const contextLabel = {
    projects: "projet",
    clients: "client",
    files: "fichier",
  };

  const shortcuts: ShortcutItem[] = [
    { keys: ["n"], label: `Nouveau ${contextLabel[context]}` },
    { keys: ["/"], label: "Rechercher" },
    { keys: ["j"], label: "Suivant" },
    { keys: ["k"], label: "Precedent" },
  ];

  return (
    <div
      className={`flex items-center justify-between px-4 py-2 bg-bg-elevated/50 border-t border-border ${className}`}
    >
      <div className="flex items-center gap-4 text-xs">
        {shortcuts.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5 text-text-muted">
            <ShortcutHint keys={item.keys} size="sm" />
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      <button
        onClick={openShortcutsModal}
        className="flex items-center gap-1.5 text-xs text-text-muted hover:text-orange transition-colors"
      >
        <ShortcutHint keys={["mod", "/"]} size="sm" variant="subtle" />
        <span>Tous les raccourcis</span>
      </button>
    </div>
  );
}
