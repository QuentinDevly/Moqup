"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import { useCommandPalette } from "./CommandPaletteContext";

// =============================================================================
// TYPES
// =============================================================================

export type ShortcutScope =
  | "global"
  | "dashboard"
  | "viewer"
  | "annotations"
  | "list";

export interface KeyboardShortcut {
  id: string;
  keys: string[]; // e.g., ["meta", "k"] or ["g", "h"] for sequences
  label: string;
  description: string;
  scope: ShortcutScope;
  action: () => void;
  isSequence?: boolean; // For G+H style shortcuts
  enabled?: boolean;
}

interface KeyboardContextType {
  // Shortcuts Modal
  isShortcutsModalOpen: boolean;
  openShortcutsModal: () => void;
  closeShortcutsModal: () => void;
  toggleShortcutsModal: () => void;

  // Shortcut Registration
  registerShortcut: (shortcut: KeyboardShortcut) => void;
  unregisterShortcut: (id: string) => void;
  shortcuts: KeyboardShortcut[];

  // Current scope
  currentScope: ShortcutScope;
  setCurrentScope: (scope: ShortcutScope) => void;

  // For showing available shortcuts in UI
  getShortcutsForScope: (scope: ShortcutScope) => KeyboardShortcut[];

  // Utility
  formatShortcut: (keys: string[]) => string;
  isMac: boolean;
}

const KeyboardContext = createContext<KeyboardContextType | undefined>(undefined);

// =============================================================================
// UTILS
// =============================================================================

function detectMac(): boolean {
  if (typeof window === "undefined") return false;
  return navigator.platform.toUpperCase().indexOf("MAC") >= 0;
}

function formatShortcutKeys(keys: string[], isMac: boolean): string {
  return keys
    .map((key) => {
      switch (key.toLowerCase()) {
        case "meta":
        case "mod":
          return isMac ? "\u2318" : "Ctrl";
        case "ctrl":
          return isMac ? "\u2303" : "Ctrl";
        case "alt":
          return isMac ? "\u2325" : "Alt";
        case "shift":
          return "\u21E7";
        case "enter":
          return "\u21B5";
        case "escape":
        case "esc":
          return "Esc";
        case "backspace":
          return "\u232B";
        case "delete":
          return "Del";
        case "arrowup":
          return "\u2191";
        case "arrowdown":
          return "\u2193";
        case "arrowleft":
          return "\u2190";
        case "arrowright":
          return "\u2192";
        case "space":
          return "Space";
        case "tab":
          return "Tab";
        default:
          return key.toUpperCase();
      }
    })
    .join(keys.length === 2 && !["meta", "ctrl", "alt", "shift", "mod"].includes(keys[0].toLowerCase()) ? " puis " : "");
}

// =============================================================================
// PROVIDER
// =============================================================================

export function KeyboardProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toggle: toggleCommandPalette } = useCommandPalette();

  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const [shortcuts, setShortcuts] = useState<KeyboardShortcut[]>([]);
  const [currentScope, setCurrentScope] = useState<ShortcutScope>("global");
  const [isMac, setIsMac] = useState(false);

  // For sequence detection (G+H style)
  const sequenceBuffer = useRef<string[]>([]);
  const sequenceTimeout = useRef<NodeJS.Timeout | null>(null);

  // Detect Mac on mount
  useEffect(() => {
    setIsMac(detectMac());
  }, []);

  // Update scope based on pathname
  useEffect(() => {
    if (pathname?.includes("/projects/") && pathname?.includes("/files/")) {
      setCurrentScope("viewer");
    } else if (pathname?.includes("/dashboard") || pathname?.includes("/projects") || pathname?.includes("/clients")) {
      setCurrentScope("dashboard");
    } else {
      setCurrentScope("global");
    }
  }, [pathname]);

  // Modal controls
  const openShortcutsModal = useCallback(() => setIsShortcutsModalOpen(true), []);
  const closeShortcutsModal = useCallback(() => setIsShortcutsModalOpen(false), []);
  const toggleShortcutsModal = useCallback(() => setIsShortcutsModalOpen((prev) => !prev), []);

  // Register/Unregister shortcuts
  const registerShortcut = useCallback((shortcut: KeyboardShortcut) => {
    setShortcuts((prev) => {
      // Replace if exists, otherwise add
      const exists = prev.find((s) => s.id === shortcut.id);
      if (exists) {
        return prev.map((s) => (s.id === shortcut.id ? shortcut : s));
      }
      return [...prev, shortcut];
    });
  }, []);

  const unregisterShortcut = useCallback((id: string) => {
    setShortcuts((prev) => prev.filter((s) => s.id !== id));
  }, []);

  // Get shortcuts for a scope
  const getShortcutsForScope = useCallback(
    (scope: ShortcutScope) => {
      return shortcuts.filter((s) => s.scope === scope || s.scope === "global");
    },
    [shortcuts]
  );

  // Format shortcut for display
  const formatShortcut = useCallback(
    (keys: string[]) => formatShortcutKeys(keys, isMac),
    [isMac]
  );

  // Register default global shortcuts
  useEffect(() => {
    const defaultShortcuts: KeyboardShortcut[] = [
      // Command palette (already handled by CommandPaletteContext, but listed for reference)
      {
        id: "command-palette",
        keys: ["mod", "k"],
        label: "Command palette",
        description: "Recherche rapide et navigation",
        scope: "global",
        action: toggleCommandPalette,
      },
      // Show shortcuts help
      {
        id: "show-shortcuts",
        keys: ["mod", "/"],
        label: "Raccourcis clavier",
        description: "Afficher cette aide",
        scope: "global",
        action: toggleShortcutsModal,
      },
      // Navigation sequences
      {
        id: "go-home",
        keys: ["g", "h"],
        label: "Dashboard",
        description: "Aller au tableau de bord",
        scope: "global",
        action: () => router.push("/dashboard"),
        isSequence: true,
      },
      {
        id: "go-projects",
        keys: ["g", "p"],
        label: "Projets",
        description: "Aller aux projets",
        scope: "global",
        action: () => router.push("/dashboard"),
        isSequence: true,
      },
      {
        id: "go-clients",
        keys: ["g", "c"],
        label: "Clients",
        description: "Aller aux clients",
        scope: "global",
        action: () => router.push("/clients"),
        isSequence: true,
      },
      {
        id: "go-team",
        keys: ["g", "t"],
        label: "Equipe",
        description: "Aller a l'equipe",
        scope: "global",
        action: () => router.push("/team"),
        isSequence: true,
      },
      {
        id: "go-settings",
        keys: ["g", "s"],
        label: "Parametres",
        description: "Aller aux parametres",
        scope: "global",
        action: () => router.push("/settings"),
        isSequence: true,
      },
    ];

    defaultShortcuts.forEach(registerShortcut);

    return () => {
      defaultShortcuts.forEach((s) => unregisterShortcut(s.id));
    };
  }, [router, toggleCommandPalette, toggleShortcutsModal, registerShortcut, unregisterShortcut]);

  // Global keyboard handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if in input/textarea/contenteditable
      const target = e.target as HTMLElement;
      const isEditable =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      // Allow some shortcuts even in editable
      const allowInEditable = e.key === "Escape";

      if (isEditable && !allowInEditable) return;

      // Handle Cmd/Ctrl+/ for shortcuts modal
      if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault();
        toggleShortcutsModal();
        return;
      }

      // Handle Escape
      if (e.key === "Escape") {
        if (isShortcutsModalOpen) {
          e.preventDefault();
          closeShortcutsModal();
          return;
        }
      }

      // Handle sequence shortcuts (G+H style)
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1) {
        const key = e.key.toLowerCase();

        // Clear previous timeout
        if (sequenceTimeout.current) {
          clearTimeout(sequenceTimeout.current);
        }

        // Add to buffer
        sequenceBuffer.current.push(key);

        // Limit buffer size
        if (sequenceBuffer.current.length > 2) {
          sequenceBuffer.current = sequenceBuffer.current.slice(-2);
        }

        // Check for sequence matches
        const sequenceShortcuts = shortcuts.filter((s) => s.isSequence && s.enabled !== false);
        for (const shortcut of sequenceShortcuts) {
          if (
            shortcut.keys.length === sequenceBuffer.current.length &&
            shortcut.keys.every((k, i) => k.toLowerCase() === sequenceBuffer.current[i])
          ) {
            e.preventDefault();
            shortcut.action();
            sequenceBuffer.current = [];
            return;
          }
        }

        // Clear buffer after timeout
        sequenceTimeout.current = setTimeout(() => {
          sequenceBuffer.current = [];
        }, 500);
      }

      // Handle modifier shortcuts
      const modKey = isMac ? e.metaKey : e.ctrlKey;
      const modShortcuts = shortcuts.filter(
        (s) =>
          !s.isSequence &&
          s.enabled !== false &&
          (s.scope === "global" || s.scope === currentScope)
      );

      for (const shortcut of modShortcuts) {
        const [modifier, key] = shortcut.keys;

        if (
          ((modifier === "mod" || modifier === "meta" || modifier === "ctrl") && modKey) ||
          (modifier === "alt" && e.altKey) ||
          (modifier === "shift" && e.shiftKey)
        ) {
          if (key && key.toLowerCase() === e.key.toLowerCase()) {
            e.preventDefault();
            shortcut.action();
            return;
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    shortcuts,
    currentScope,
    isMac,
    isShortcutsModalOpen,
    toggleShortcutsModal,
    closeShortcutsModal,
  ]);

  return (
    <KeyboardContext.Provider
      value={{
        isShortcutsModalOpen,
        openShortcutsModal,
        closeShortcutsModal,
        toggleShortcutsModal,
        registerShortcut,
        unregisterShortcut,
        shortcuts,
        currentScope,
        setCurrentScope,
        getShortcutsForScope,
        formatShortcut,
        isMac,
      }}
    >
      {children}
    </KeyboardContext.Provider>
  );
}

// =============================================================================
// HOOK
// =============================================================================

export function useKeyboard() {
  const context = useContext(KeyboardContext);
  if (context === undefined) {
    throw new Error("useKeyboard must be used within a KeyboardProvider");
  }
  return context;
}
