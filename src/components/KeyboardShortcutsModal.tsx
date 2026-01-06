"use client";

import { useEffect, useRef } from "react";
import { useKeyboard, ShortcutScope } from "@/contexts/KeyboardContext";

// =============================================================================
// TYPES
// =============================================================================

interface ShortcutGroup {
  title: string;
  scope: ShortcutScope;
  icon: React.ReactNode;
  shortcuts: Array<{
    keys: string[];
    label: string;
    isSequence?: boolean;
  }>;
}

// =============================================================================
// ICONS
// =============================================================================

const Icons = {
  global: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="8" r="6" />
      <path d="M2 8h12M8 2c-2 2-2 4 0 6s2 4 0 6" />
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
  viewer: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <path d="M2 6h12" />
      <circle cx="8" cy="9.5" r="1.5" />
    </svg>
  ),
  annotations: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M13 9.5V13a1.5 1.5 0 01-1.5 1.5h-8A1.5 1.5 0 012 13V4.5A1.5 1.5 0 013.5 3H7" />
      <circle cx="11.5" cy="4.5" r="2.5" />
    </svg>
  ),
  close: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
    </svg>
  ),
  keyboard: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="4" width="16" height="12" rx="2" />
      <path d="M5 8h.01M8 8h.01M11 8h.01M14 8h.01M6 11h8" strokeLinecap="round" />
    </svg>
  ),
};

// =============================================================================
// SHORTCUT GROUPS DATA
// =============================================================================

const shortcutGroups: ShortcutGroup[] = [
  {
    title: "Global",
    scope: "global",
    icon: Icons.global,
    shortcuts: [
      { keys: ["mod", "k"], label: "Command palette" },
      { keys: ["mod", "/"], label: "Afficher les raccourcis" },
      { keys: ["g", "h"], label: "Aller au Dashboard", isSequence: true },
      { keys: ["g", "p"], label: "Aller aux Projets", isSequence: true },
      { keys: ["g", "c"], label: "Aller aux Clients", isSequence: true },
      { keys: ["g", "t"], label: "Aller a l'Equipe", isSequence: true },
      { keys: ["g", "s"], label: "Aller aux Parametres", isSequence: true },
    ],
  },
  {
    title: "Dashboard / Listes",
    scope: "dashboard",
    icon: Icons.dashboard,
    shortcuts: [
      { keys: ["n"], label: "Nouveau (projet/client)" },
      { keys: ["/"], label: "Focus sur recherche" },
      { keys: ["j"], label: "Element suivant" },
      { keys: ["k"], label: "Element precedent" },
      { keys: ["enter"], label: "Ouvrir l'element" },
      { keys: ["e"], label: "Modifier" },
      { keys: ["backspace"], label: "Supprimer" },
    ],
  },
  {
    title: "Visualiseur",
    scope: "viewer",
    icon: Icons.viewer,
    shortcuts: [
      { keys: ["a"], label: "Ajouter annotation" },
      { keys: ["escape"], label: "Annuler annotation" },
      { keys: ["arrowleft"], label: "Fichier precedent" },
      { keys: ["arrowright"], label: "Fichier suivant" },
      { keys: ["+"], label: "Zoom avant" },
      { keys: ["-"], label: "Zoom arriere" },
      { keys: ["0"], label: "Ajuster a l'ecran" },
      { keys: ["f"], label: "Plein ecran" },
      { keys: ["r"], label: "Marquer resolu" },
      { keys: ["space"], label: "Lecture/Pause (video)" },
    ],
  },
  {
    title: "Annotations",
    scope: "annotations",
    icon: Icons.annotations,
    shortcuts: [
      { keys: ["tab"], label: "Annotation suivante" },
      { keys: ["shift", "tab"], label: "Annotation precedente" },
      { keys: ["enter"], label: "Ouvrir pour repondre" },
      { keys: ["m"], label: "Marquer resolu/non resolu" },
    ],
  },
];

// =============================================================================
// COMPONENT
// =============================================================================

export default function KeyboardShortcutsModal() {
  const { isShortcutsModalOpen, closeShortcutsModal, formatShortcut, isMac } = useKeyboard();
  const modalRef = useRef<HTMLDivElement>(null);

  // Focus trap
  useEffect(() => {
    if (!isShortcutsModalOpen) return;

    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !modalRef.current) return;

      const focusableElements = modalRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

      if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleTab);
    return () => document.removeEventListener("keydown", handleTab);
  }, [isShortcutsModalOpen]);

  // Format keys for display
  const formatKeys = (keys: string[], isSequence?: boolean) => {
    if (isSequence) {
      return keys.map((key, i) => (
        <span key={i} className="inline-flex items-center">
          <kbd className="px-2 py-1 rounded-md bg-bg-elevated text-text-secondary text-xs font-medium border border-border shadow-sm">
            {key.toUpperCase()}
          </kbd>
          {i < keys.length - 1 && (
            <span className="mx-1.5 text-text-muted text-xs">puis</span>
          )}
        </span>
      ));
    }

    return (
      <span className="inline-flex items-center gap-0.5">
        {keys.map((key, i) => (
          <kbd
            key={i}
            className="px-2 py-1 rounded-md bg-bg-elevated text-text-secondary text-xs font-medium border border-border shadow-sm"
          >
            {formatShortcut([key])}
          </kbd>
        ))}
      </span>
    );
  };

  if (!isShortcutsModalOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={closeShortcutsModal}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          ref={modalRef}
          className="relative w-full max-w-2xl transform overflow-hidden rounded-2xl bg-bg-card border border-border shadow-2xl transition-all animate-in fade-in zoom-in-95 duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-modal-title"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-3">
              <span className="text-orange">{Icons.keyboard}</span>
              <div>
                <h2 id="shortcuts-modal-title" className="text-lg font-semibold">
                  Raccourcis clavier
                </h2>
                <p className="text-sm text-text-muted">
                  {isMac ? "Utilise \u2318 pour les raccourcis" : "Utilise Ctrl pour les raccourcis"}
                </p>
              </div>
            </div>
            <button
              onClick={closeShortcutsModal}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-bg-elevated transition-colors text-text-muted hover:text-text"
              aria-label="Fermer"
            >
              {Icons.close}
            </button>
          </div>

          {/* Content */}
          <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {shortcutGroups.map((group) => (
                <div key={group.scope} className="space-y-3">
                  {/* Group Header */}
                  <div className="flex items-center gap-2 text-orange">
                    {group.icon}
                    <span className="font-semibold text-sm">{group.title}</span>
                  </div>

                  {/* Shortcuts */}
                  <div className="space-y-2">
                    {group.shortcuts.map((shortcut, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between py-1.5 group"
                      >
                        <span className="text-sm text-text-secondary group-hover:text-text transition-colors">
                          {shortcut.label}
                        </span>
                        <div className="flex-shrink-0">
                          {formatKeys(shortcut.keys, shortcut.isSequence)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border bg-bg-elevated/50">
            <div className="flex items-center justify-between">
              <p className="text-xs text-text-muted">
                Appuie sur <kbd className="px-1.5 py-0.5 mx-1 rounded bg-bg-elevated border border-border text-text-secondary">Esc</kbd> pour fermer
              </p>
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <span>Ouvrir avec</span>
                <kbd className="px-1.5 py-0.5 rounded bg-bg-elevated border border-border text-text-secondary">
                  {isMac ? "\u2318" : "Ctrl"}
                </kbd>
                <kbd className="px-1.5 py-0.5 rounded bg-bg-elevated border border-border text-text-secondary">
                  /
                </kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// TRIGGER BUTTON
// =============================================================================

export function KeyboardShortcutsTrigger() {
  const { openShortcutsModal, isMac } = useKeyboard();

  return (
    <button
      onClick={openShortcutsModal}
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-text-muted hover:text-text hover:bg-bg-elevated transition-colors text-sm"
      aria-label="Afficher les raccourcis clavier"
    >
      {Icons.keyboard}
      <span className="hidden sm:inline">Raccourcis</span>
      <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-bg-elevated text-text-muted text-xs border border-border">
        <span>{isMac ? "\u2318" : "Ctrl"}</span>/
      </kbd>
    </button>
  );
}
