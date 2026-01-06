// Accessibility hooks
export {
  useAccessibility,
  AccessibilityProvider,
  useShouldReduceMotion,
  useFontSizeMultiplier,
  useAccessibilityMode,
  useHighContrast,
} from "./useAccessibility";

export {
  default as useReducedMotion,
  usePrefersReducedMotion,
  useMotionSafeStyles,
  useMotionConfig,
  useReducedMotionVariants,
} from "./useReducedMotion";

export {
  default as useFocusManagement,
  useFocusRestore,
  useRovingTabindex,
  useDialogFocus,
  useFocusVisible,
} from "./useFocusManagement";

// Realtime collaboration hooks
export { useRealtimeAnnotations } from "./useRealtimeAnnotations";
export { useRealtimeReplies } from "./useRealtimeReplies";
export { usePresence, type PresenceUser } from "./usePresence";
export { useDashboardRealtime, useRealtimeActivities } from "./useDashboardRealtime";

// Multi-select and batch actions
export {
  useMultiSelect,
  type SelectionContext,
} from "./useMultiSelect";

// Presence and cursor tracking
export {
  useRealtimeCursors,
  useFileViewers,
  type CursorWithMeta,
} from "./useRealtimeCursors";

// PWA and offline hooks
export {
  useOfflineQueue,
  useOfflineAnnotations,
  useOfflineFileUpload,
} from "./useOfflineQueue";

export {
  usePushNotifications,
  NotificationSettingsUI,
  type NotificationSettings,
} from "./usePushNotifications";

// Mobile gesture hooks
export {
  useSwipe,
  usePinchZoom,
  usePullToRefresh,
  useLongPress,
  useDoubleTap,
  type SwipeDirection,
} from "./useMobileGestures";

// Onboarding
export { useOnboarding, useOnboardingContext, type TourStep } from "./useOnboarding";

// Theme
export { useTheme, type Theme, type ResolvedTheme } from "./useTheme";

// Mentions
export { useMentions } from "./useMentions";

// Search
export {
  useSearch,
  useSavedSearches,
  parseSearchQuery,
  highlightMatches,
  type SearchResultType,
  type SearchResult,
  type SearchFilters,
  type GroupedSearchResults,
  type UseSearchOptions,
} from "./useSearch";

// Version Comparison
export {
  useVersionComparison,
  useComparisonShortcuts,
  type ComparisonMode,
  type ComparisonState,
  type ComparisonActions,
  type UseVersionComparisonOptions,
  type UseVersionComparisonReturn,
} from "./useVersionComparison";

// AI Hooks
export {
  useAISummary,
  useAISuggestions,
  useAITranslate,
  useAICategorize,
  useAISearch,
  useAI,
  type UseAISummaryOptions,
  type UseAISuggestionsOptions,
  type UseAITranslateOptions,
  type UseAICategorizeOptions,
  type UseAISearchOptions,
} from "./useAI";
