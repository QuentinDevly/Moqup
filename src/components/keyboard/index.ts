// =============================================================================
// KEYBOARD SHORTCUTS COMPONENTS & HOOKS INDEX
// =============================================================================

// Context
export { KeyboardProvider, useKeyboard } from "@/contexts/KeyboardContext";
export type { KeyboardShortcut, ShortcutScope } from "@/contexts/KeyboardContext";

// Modal
export { default as KeyboardShortcutsModal, KeyboardShortcutsTrigger } from "../KeyboardShortcutsModal";

// Hints & UI
export {
  default as ShortcutHint,
  TooltipWithShortcut,
  InlineShortcut,
  ButtonWithShortcut,
  ActionCard,
} from "../ShortcutHint";

// Footer bars
export {
  default as ShortcutsFooter,
  CompactShortcutsFooter,
  InlineShortcuts,
  ViewerShortcutsBar,
  DashboardShortcutsBar,
} from "../ShortcutsFooter";

// Hooks
export {
  useKeyboardShortcuts,
  useSingleShortcut,
  useListNavigation,
  useViewerShortcuts,
  useAnnotationShortcuts,
  useDashboardShortcuts,
  useEscapeKey,
} from "@/hooks/useKeyboardShortcuts";

export type {
  ShortcutDefinition,
  UseKeyboardShortcutsOptions,
  UseSingleShortcutOptions,
  UseListNavigationOptions,
  UseViewerShortcutsOptions,
  UseAnnotationShortcutsOptions,
  UseDashboardShortcutsOptions,
} from "@/hooks/useKeyboardShortcuts";
