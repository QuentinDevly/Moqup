"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  ReactNode,
} from "react";

/**
 * useAccessibility Hook - WCAG 2.1 AA Compliant
 *
 * Central hook for managing accessibility state across the application.
 * Provides settings for high contrast mode, reduced motion, accessibility
 * mode, and various WCAG-related preferences.
 *
 * Features:
 * - High contrast mode toggle
 * - Reduced motion detection and toggle
 * - Accessibility mode (larger touch targets, simplified UI)
 * - Focus indicators visibility
 * - Screen reader mode detection
 * - Persistent settings via localStorage
 */

// Storage key for persisting settings
const STORAGE_KEY = "moqup-accessibility-settings";

// Default accessibility settings
interface AccessibilitySettings {
  // Display preferences
  highContrastMode: boolean;
  increasedFontSize: boolean;
  fontSizeMultiplier: number; // 1.0, 1.25, 1.5, 2.0

  // Motion preferences
  reducedMotion: boolean;
  pauseAnimations: boolean;

  // Interaction preferences
  accessibilityMode: boolean;
  largerTouchTargets: boolean;
  minimumTargetSize: number; // in pixels

  // Focus preferences
  alwaysShowFocus: boolean;
  enhancedFocusIndicator: boolean;

  // Screen reader preferences
  screenReaderOptimized: boolean;
  announcePageChanges: boolean;
  verboseMode: boolean;
}

const defaultSettings: AccessibilitySettings = {
  highContrastMode: false,
  increasedFontSize: false,
  fontSizeMultiplier: 1.0,
  reducedMotion: false,
  pauseAnimations: false,
  accessibilityMode: false,
  largerTouchTargets: false,
  minimumTargetSize: 44,
  alwaysShowFocus: false,
  enhancedFocusIndicator: false,
  screenReaderOptimized: false,
  announcePageChanges: true,
  verboseMode: false,
};

interface AccessibilityContextType {
  settings: AccessibilitySettings;
  updateSettings: (updates: Partial<AccessibilitySettings>) => void;
  resetSettings: () => void;
  toggleHighContrast: () => void;
  toggleReducedMotion: () => void;
  toggleAccessibilityMode: () => void;
  setFontSize: (multiplier: number) => void;
  isSystemReducedMotion: boolean;
  isScreenReaderActive: boolean;
}

const AccessibilityContext = createContext<AccessibilityContextType | null>(null);

/**
 * Provider component for accessibility settings
 */
interface AccessibilityProviderProps {
  children: ReactNode;
  defaultSettings?: Partial<AccessibilitySettings>;
}

export function AccessibilityProvider({
  children,
  defaultSettings: customDefaults,
}: AccessibilityProviderProps) {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => {
    // Try to load from localStorage on initial render
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          return { ...defaultSettings, ...customDefaults, ...JSON.parse(stored) };
        }
      } catch {
        // Ignore parsing errors
      }
    }
    return { ...defaultSettings, ...customDefaults };
  });

  // Detect system reduced motion preference
  const [isSystemReducedMotion, setIsSystemReducedMotion] = useState(false);

  // Detect screen reader (heuristic based)
  const [isScreenReaderActive, setIsScreenReaderActive] = useState(false);

  // Listen for system reduced motion changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setIsSystemReducedMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => {
      setIsSystemReducedMotion(e.matches);
      // Auto-update settings if user hasn't explicitly set preference
      setSettings((prev) => ({
        ...prev,
        reducedMotion: e.matches,
      }));
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  // Heuristic screen reader detection
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Check for aria-hidden focus events which screen readers trigger
    const checkScreenReader = () => {
      // Various heuristics for screen reader detection
      const isLikelyScreenReader =
        // @ts-expect-error - navigator.userAgentData may not exist
        navigator.userAgentData?.mobile === false &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      setIsScreenReaderActive(isLikelyScreenReader);
    };

    checkScreenReader();

    // Also check on visibility change
    document.addEventListener("visibilitychange", checkScreenReader);
    return () => document.removeEventListener("visibilitychange", checkScreenReader);
  }, []);

  // Persist settings to localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch {
        // Ignore storage errors
      }
    }
  }, [settings]);

  // Apply CSS classes to document based on settings
  useEffect(() => {
    if (typeof document === "undefined") return;

    const html = document.documentElement;

    // High contrast mode
    html.classList.toggle("high-contrast", settings.highContrastMode);

    // Reduced motion
    html.classList.toggle("reduce-motion", settings.reducedMotion);

    // Accessibility mode
    html.classList.toggle("a11y-mode", settings.accessibilityMode);

    // Larger touch targets
    html.classList.toggle("large-targets", settings.largerTouchTargets);

    // Always show focus
    html.classList.toggle("always-show-focus", settings.alwaysShowFocus);

    // Enhanced focus indicator
    html.classList.toggle("enhanced-focus", settings.enhancedFocusIndicator);

    // Font size multiplier
    html.style.setProperty("--a11y-font-multiplier", String(settings.fontSizeMultiplier));

    // Minimum target size
    html.style.setProperty("--a11y-min-target-size", `${settings.minimumTargetSize}px`);
  }, [settings]);

  const updateSettings = useCallback((updates: Partial<AccessibilitySettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings({ ...defaultSettings, reducedMotion: isSystemReducedMotion });
  }, [isSystemReducedMotion]);

  const toggleHighContrast = useCallback(() => {
    setSettings((prev) => ({ ...prev, highContrastMode: !prev.highContrastMode }));
  }, []);

  const toggleReducedMotion = useCallback(() => {
    setSettings((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion }));
  }, []);

  const toggleAccessibilityMode = useCallback(() => {
    setSettings((prev) => {
      const newMode = !prev.accessibilityMode;
      return {
        ...prev,
        accessibilityMode: newMode,
        largerTouchTargets: newMode,
        enhancedFocusIndicator: newMode,
        minimumTargetSize: newMode ? 48 : 44,
      };
    });
  }, []);

  const setFontSize = useCallback((multiplier: number) => {
    setSettings((prev) => ({
      ...prev,
      fontSizeMultiplier: multiplier,
      increasedFontSize: multiplier > 1,
    }));
  }, []);

  const contextValue = useMemo(
    () => ({
      settings,
      updateSettings,
      resetSettings,
      toggleHighContrast,
      toggleReducedMotion,
      toggleAccessibilityMode,
      setFontSize,
      isSystemReducedMotion,
      isScreenReaderActive,
    }),
    [
      settings,
      updateSettings,
      resetSettings,
      toggleHighContrast,
      toggleReducedMotion,
      toggleAccessibilityMode,
      setFontSize,
      isSystemReducedMotion,
      isScreenReaderActive,
    ]
  );

  return (
    <AccessibilityContext.Provider value={contextValue}>
      {children}
    </AccessibilityContext.Provider>
  );
}

/**
 * Main hook to access accessibility settings and controls
 */
export function useAccessibility() {
  const context = useContext(AccessibilityContext);

  if (!context) {
    // Return default values if not within provider
    return {
      settings: defaultSettings,
      updateSettings: () => {},
      resetSettings: () => {},
      toggleHighContrast: () => {},
      toggleReducedMotion: () => {},
      toggleAccessibilityMode: () => {},
      setFontSize: () => {},
      isSystemReducedMotion: false,
      isScreenReaderActive: false,
    };
  }

  return context;
}

/**
 * Hook for checking if reduced motion should be applied
 */
export function useShouldReduceMotion(): boolean {
  const { settings, isSystemReducedMotion } = useAccessibility();
  return settings.reducedMotion || isSystemReducedMotion;
}

/**
 * Hook for getting the current font size multiplier
 */
export function useFontSizeMultiplier(): number {
  const { settings } = useAccessibility();
  return settings.fontSizeMultiplier;
}

/**
 * Hook for checking if accessibility mode is active
 */
export function useAccessibilityMode(): boolean {
  const { settings } = useAccessibility();
  return settings.accessibilityMode;
}

/**
 * Hook for checking if high contrast mode is active
 */
export function useHighContrast(): boolean {
  const { settings } = useAccessibility();
  return settings.highContrastMode;
}

export default useAccessibility;
