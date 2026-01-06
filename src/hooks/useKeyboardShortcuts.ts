"use client";

import { useEffect, useCallback, useRef } from "react";
import { useKeyboard, KeyboardShortcut, ShortcutScope } from "@/contexts/KeyboardContext";

// =============================================================================
// TYPES
// =============================================================================

export interface ShortcutDefinition {
  id: string;
  keys: string[];
  label: string;
  description: string;
  action: () => void;
  isSequence?: boolean;
  enabled?: boolean;
}

export interface UseKeyboardShortcutsOptions {
  scope: ShortcutScope;
  shortcuts: ShortcutDefinition[];
  enabled?: boolean;
}

// =============================================================================
// HOOK: useKeyboardShortcuts
// Register multiple shortcuts for a specific scope
// =============================================================================

export function useKeyboardShortcuts({
  scope,
  shortcuts,
  enabled = true,
}: UseKeyboardShortcutsOptions) {
  const { registerShortcut, unregisterShortcut } = useKeyboard();

  useEffect(() => {
    if (!enabled) return;

    const fullShortcuts: KeyboardShortcut[] = shortcuts.map((s) => ({
      ...s,
      scope,
      enabled: s.enabled ?? true,
    }));

    fullShortcuts.forEach(registerShortcut);

    return () => {
      fullShortcuts.forEach((s) => unregisterShortcut(s.id));
    };
  }, [scope, shortcuts, enabled, registerShortcut, unregisterShortcut]);
}

// =============================================================================
// HOOK: useSingleShortcut
// Register a single shortcut with simple API
// =============================================================================

export interface UseSingleShortcutOptions {
  keys: string[];
  action: () => void;
  scope?: ShortcutScope;
  enabled?: boolean;
  label?: string;
  description?: string;
  isSequence?: boolean;
}

export function useSingleShortcut({
  keys,
  action,
  scope = "global",
  enabled = true,
  label = "",
  description = "",
  isSequence = false,
}: UseSingleShortcutOptions) {
  const { registerShortcut, unregisterShortcut } = useKeyboard();
  const id = useRef(`shortcut-${keys.join("-")}-${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    if (!enabled) return;

    const shortcut: KeyboardShortcut = {
      id: id.current,
      keys,
      label,
      description,
      scope,
      action,
      isSequence,
      enabled,
    };

    registerShortcut(shortcut);

    return () => {
      unregisterShortcut(id.current);
    };
  }, [keys, action, scope, enabled, label, description, isSequence, registerShortcut, unregisterShortcut]);
}

// =============================================================================
// HOOK: useListNavigation
// Handle J/K/Arrow navigation in lists
// =============================================================================

export interface UseListNavigationOptions<T> {
  items: T[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onOpen?: (item: T, index: number) => void;
  onEdit?: (item: T, index: number) => void;
  onDelete?: (item: T, index: number) => void;
  enabled?: boolean;
}

export function useListNavigation<T>({
  items,
  selectedIndex,
  onSelect,
  onOpen,
  onEdit,
  onDelete,
  enabled = true,
}: UseListNavigationOptions<T>) {
  const { registerShortcut, unregisterShortcut, currentScope } = useKeyboard();

  const moveUp = useCallback(() => {
    if (items.length === 0) return;
    const newIndex = selectedIndex > 0 ? selectedIndex - 1 : items.length - 1;
    onSelect(newIndex);
  }, [items.length, selectedIndex, onSelect]);

  const moveDown = useCallback(() => {
    if (items.length === 0) return;
    const newIndex = selectedIndex < items.length - 1 ? selectedIndex + 1 : 0;
    onSelect(newIndex);
  }, [items.length, selectedIndex, onSelect]);

  const openItem = useCallback(() => {
    if (items.length === 0 || !onOpen) return;
    const item = items[selectedIndex];
    if (item) onOpen(item, selectedIndex);
  }, [items, selectedIndex, onOpen]);

  const editItem = useCallback(() => {
    if (items.length === 0 || !onEdit) return;
    const item = items[selectedIndex];
    if (item) onEdit(item, selectedIndex);
  }, [items, selectedIndex, onEdit]);

  const deleteItem = useCallback(() => {
    if (items.length === 0 || !onDelete) return;
    const item = items[selectedIndex];
    if (item) onDelete(item, selectedIndex);
  }, [items, selectedIndex, onDelete]);

  useEffect(() => {
    if (!enabled || currentScope !== "dashboard" && currentScope !== "list") return;

    const shortcuts: KeyboardShortcut[] = [
      {
        id: "list-nav-up-j",
        keys: ["k"],
        label: "Precedent",
        description: "Element precedent dans la liste",
        scope: "list",
        action: moveUp,
      },
      {
        id: "list-nav-down-k",
        keys: ["j"],
        label: "Suivant",
        description: "Element suivant dans la liste",
        scope: "list",
        action: moveDown,
      },
    ];

    if (onOpen) {
      shortcuts.push({
        id: "list-open",
        keys: ["enter"],
        label: "Ouvrir",
        description: "Ouvrir l'element selectionne",
        scope: "list",
        action: openItem,
      });
    }

    if (onEdit) {
      shortcuts.push({
        id: "list-edit",
        keys: ["e"],
        label: "Modifier",
        description: "Modifier l'element selectionne",
        scope: "list",
        action: editItem,
      });
    }

    if (onDelete) {
      shortcuts.push({
        id: "list-delete",
        keys: ["backspace"],
        label: "Supprimer",
        description: "Supprimer l'element selectionne",
        scope: "list",
        action: deleteItem,
      });
    }

    shortcuts.forEach(registerShortcut);

    return () => {
      shortcuts.forEach((s) => unregisterShortcut(s.id));
    };
  }, [
    enabled,
    currentScope,
    moveUp,
    moveDown,
    openItem,
    editItem,
    deleteItem,
    onOpen,
    onEdit,
    onDelete,
    registerShortcut,
    unregisterShortcut,
  ]);
}

// =============================================================================
// HOOK: useViewerShortcuts
// Shortcuts for file viewer (images/videos)
// =============================================================================

export interface UseViewerShortcutsOptions {
  onAddAnnotation?: () => void;
  onCancelAnnotation?: () => void;
  onPrevFile?: () => void;
  onNextFile?: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onFitToScreen?: () => void;
  onFullscreen?: () => void;
  onPlayPause?: () => void;
  enabled?: boolean;
}

export function useViewerShortcuts({
  onAddAnnotation,
  onCancelAnnotation,
  onPrevFile,
  onNextFile,
  onZoomIn,
  onZoomOut,
  onFitToScreen,
  onFullscreen,
  onPlayPause,
  enabled = true,
}: UseViewerShortcutsOptions) {
  const { registerShortcut, unregisterShortcut } = useKeyboard();

  useEffect(() => {
    if (!enabled) return;

    const shortcuts: KeyboardShortcut[] = [];

    if (onAddAnnotation) {
      shortcuts.push({
        id: "viewer-add-annotation",
        keys: ["a"],
        label: "Annoter",
        description: "Ajouter une annotation",
        scope: "viewer",
        action: onAddAnnotation,
      });
    }

    if (onCancelAnnotation) {
      shortcuts.push({
        id: "viewer-cancel-annotation",
        keys: ["escape"],
        label: "Annuler",
        description: "Annuler l'annotation en cours",
        scope: "viewer",
        action: onCancelAnnotation,
      });
    }

    if (onPrevFile) {
      shortcuts.push({
        id: "viewer-prev-file",
        keys: ["arrowleft"],
        label: "Precedent",
        description: "Fichier precedent",
        scope: "viewer",
        action: onPrevFile,
      });
    }

    if (onNextFile) {
      shortcuts.push({
        id: "viewer-next-file",
        keys: ["arrowright"],
        label: "Suivant",
        description: "Fichier suivant",
        scope: "viewer",
        action: onNextFile,
      });
    }

    if (onZoomIn) {
      shortcuts.push({
        id: "viewer-zoom-in",
        keys: ["+"],
        label: "Zoom +",
        description: "Zoomer",
        scope: "viewer",
        action: onZoomIn,
      });
    }

    if (onZoomOut) {
      shortcuts.push({
        id: "viewer-zoom-out",
        keys: ["-"],
        label: "Zoom -",
        description: "Dezoomer",
        scope: "viewer",
        action: onZoomOut,
      });
    }

    if (onFitToScreen) {
      shortcuts.push({
        id: "viewer-fit-screen",
        keys: ["0"],
        label: "Ajuster",
        description: "Ajuster a l'ecran",
        scope: "viewer",
        action: onFitToScreen,
      });
    }

    if (onFullscreen) {
      shortcuts.push({
        id: "viewer-fullscreen",
        keys: ["f"],
        label: "Plein ecran",
        description: "Basculer en plein ecran",
        scope: "viewer",
        action: onFullscreen,
      });
    }

    if (onPlayPause) {
      shortcuts.push({
        id: "viewer-play-pause",
        keys: ["space"],
        label: "Lecture",
        description: "Lecture/Pause video",
        scope: "viewer",
        action: onPlayPause,
      });
    }

    shortcuts.forEach(registerShortcut);

    return () => {
      shortcuts.forEach((s) => unregisterShortcut(s.id));
    };
  }, [
    enabled,
    onAddAnnotation,
    onCancelAnnotation,
    onPrevFile,
    onNextFile,
    onZoomIn,
    onZoomOut,
    onFitToScreen,
    onFullscreen,
    onPlayPause,
    registerShortcut,
    unregisterShortcut,
  ]);
}

// =============================================================================
// HOOK: useAnnotationShortcuts
// Shortcuts for annotation navigation and actions
// =============================================================================

export interface UseAnnotationShortcutsOptions {
  onNextAnnotation?: () => void;
  onPrevAnnotation?: () => void;
  onOpenReply?: () => void;
  onToggleResolved?: () => void;
  enabled?: boolean;
}

export function useAnnotationShortcuts({
  onNextAnnotation,
  onPrevAnnotation,
  onOpenReply,
  onToggleResolved,
  enabled = true,
}: UseAnnotationShortcutsOptions) {
  const { registerShortcut, unregisterShortcut } = useKeyboard();

  useEffect(() => {
    if (!enabled) return;

    const shortcuts: KeyboardShortcut[] = [];

    if (onNextAnnotation) {
      shortcuts.push({
        id: "annotation-next",
        keys: ["tab"],
        label: "Suivante",
        description: "Annotation suivante",
        scope: "annotations",
        action: onNextAnnotation,
      });
    }

    if (onPrevAnnotation) {
      shortcuts.push({
        id: "annotation-prev",
        keys: ["shift", "tab"],
        label: "Precedente",
        description: "Annotation precedente",
        scope: "annotations",
        action: onPrevAnnotation,
      });
    }

    if (onOpenReply) {
      shortcuts.push({
        id: "annotation-reply",
        keys: ["enter"],
        label: "Repondre",
        description: "Ouvrir pour repondre",
        scope: "annotations",
        action: onOpenReply,
      });
    }

    if (onToggleResolved) {
      shortcuts.push({
        id: "annotation-toggle-resolved",
        keys: ["m"],
        label: "Resoudre",
        description: "Marquer resolu/non resolu",
        scope: "annotations",
        action: onToggleResolved,
      });

      shortcuts.push({
        id: "annotation-resolve-r",
        keys: ["r"],
        label: "Resoudre",
        description: "Marquer comme resolu",
        scope: "viewer",
        action: onToggleResolved,
      });
    }

    shortcuts.forEach(registerShortcut);

    return () => {
      shortcuts.forEach((s) => unregisterShortcut(s.id));
    };
  }, [
    enabled,
    onNextAnnotation,
    onPrevAnnotation,
    onOpenReply,
    onToggleResolved,
    registerShortcut,
    unregisterShortcut,
  ]);
}

// =============================================================================
// HOOK: useDashboardShortcuts
// Dashboard-specific shortcuts
// =============================================================================

export interface UseDashboardShortcutsOptions {
  onNew?: () => void;
  onFocusSearch?: () => void;
  enabled?: boolean;
}

export function useDashboardShortcuts({
  onNew,
  onFocusSearch,
  enabled = true,
}: UseDashboardShortcutsOptions) {
  const { registerShortcut, unregisterShortcut } = useKeyboard();

  useEffect(() => {
    if (!enabled) return;

    const shortcuts: KeyboardShortcut[] = [];

    if (onNew) {
      shortcuts.push({
        id: "dashboard-new",
        keys: ["n"],
        label: "Nouveau",
        description: "Creer un nouvel element",
        scope: "dashboard",
        action: onNew,
      });
    }

    if (onFocusSearch) {
      shortcuts.push({
        id: "dashboard-search",
        keys: ["/"],
        label: "Rechercher",
        description: "Focus sur la recherche",
        scope: "dashboard",
        action: onFocusSearch,
      });
    }

    shortcuts.forEach(registerShortcut);

    return () => {
      shortcuts.forEach((s) => unregisterShortcut(s.id));
    };
  }, [enabled, onNew, onFocusSearch, registerShortcut, unregisterShortcut]);
}

// =============================================================================
// HOOK: useEscapeKey
// Simple hook for escape key handling
// =============================================================================

export function useEscapeKey(onEscape: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onEscape();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onEscape, enabled]);
}
