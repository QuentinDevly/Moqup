/**
 * Accessibility Components - WCAG 2.1 AA Compliant
 *
 * Export all accessibility components and utilities for easy imports.
 */

// Core components
export { default as SkipLinks, MainContent, MainNavigation } from "./SkipLinks";
export { default as FocusTrap, useFocusTrap } from "./FocusTrap";
export {
  default as LiveRegion,
  LiveRegionProvider,
  useLiveRegion,
  Alert,
  Status,
  Log,
  Timer,
  ProgressAnnouncer,
} from "./LiveRegion";
export {
  default as VisuallyHidden,
  IconLabel,
  LinkContext,
  HiddenHeading,
  FieldDescription,
  LoadingAnnouncement,
  SelectionAnnouncement,
  HiddenCaption,
  Decorative,
  ExternalLinkIndicator,
} from "./VisuallyHidden";
export { default as AccessibilityChecker } from "./AccessibilityChecker";
export { default as AccessibilitySettings } from "./AccessibilitySettings";
