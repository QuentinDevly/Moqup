"use client";

import { useState, useEffect, useMemo } from "react";

/**
 * useReducedMotion Hook - WCAG 2.1 AA Compliant
 *
 * Detects user preference for reduced motion and provides
 * utilities for implementing motion-reduced alternatives.
 *
 * Respects:
 * - prefers-reduced-motion media query
 * - User's explicit preference in app settings
 * - Provides fallback animation values
 *
 * @see https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html
 * @see https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
 */

interface ReducedMotionResult {
  /**
   * Whether reduced motion is preferred (system or user setting)
   */
  prefersReducedMotion: boolean;

  /**
   * System preference only (ignores user override)
   */
  systemPreference: boolean;

  /**
   * Whether user has explicitly set a preference
   */
  hasExplicitPreference: boolean;

  /**
   * Returns the appropriate value based on motion preference
   */
  motion: <T>(normal: T, reduced: T) => T;

  /**
   * Returns animation duration (0 if reduced motion)
   */
  duration: (normalDuration: number) => number;

  /**
   * Returns transition config for framer-motion
   */
  transition: (normalTransition: object) => object;
}

/**
 * Storage key for explicit user preference
 */
const REDUCED_MOTION_KEY = "moqup-reduced-motion";

export default function useReducedMotion(): ReducedMotionResult {
  // System preference
  const [systemPreference, setSystemPreference] = useState(false);

  // User's explicit preference (null = follow system)
  const [explicitPreference, setExplicitPreference] = useState<boolean | null>(null);

  // Detect system preference
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Set initial value
    setSystemPreference(mediaQuery.matches);

    // Listen for changes
    const handler = (e: MediaQueryListEvent) => {
      setSystemPreference(e.matches);
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  // Load explicit preference from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const stored = localStorage.getItem(REDUCED_MOTION_KEY);
      if (stored !== null) {
        setExplicitPreference(stored === "true");
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Combined preference
  const prefersReducedMotion = useMemo(() => {
    if (explicitPreference !== null) {
      return explicitPreference;
    }
    return systemPreference;
  }, [explicitPreference, systemPreference]);

  // Utility: Return appropriate value based on motion preference
  const motion = useMemo(
    () =>
      <T,>(normal: T, reduced: T): T => {
        return prefersReducedMotion ? reduced : normal;
      },
    [prefersReducedMotion]
  );

  // Utility: Return duration (0 if reduced motion)
  const duration = useMemo(
    () =>
      (normalDuration: number): number => {
        return prefersReducedMotion ? 0 : normalDuration;
      },
    [prefersReducedMotion]
  );

  // Utility: Return transition config for framer-motion
  const transition = useMemo(
    () =>
      (normalTransition: object): object => {
        if (prefersReducedMotion) {
          return { duration: 0 };
        }
        return normalTransition;
      },
    [prefersReducedMotion]
  );

  return {
    prefersReducedMotion,
    systemPreference,
    hasExplicitPreference: explicitPreference !== null,
    motion,
    duration,
    transition,
  };
}

/**
 * Simple hook that just returns the boolean preference
 */
export function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  return prefersReducedMotion;
}

/**
 * Hook that returns motion-safe CSS values
 */
interface MotionSafeStyles {
  transform: string;
  transition: string;
  animation: string;
}

export function useMotionSafeStyles(): MotionSafeStyles {
  const prefersReducedMotion = usePrefersReducedMotion();

  return useMemo(
    () => ({
      transform: prefersReducedMotion ? "none" : "",
      transition: prefersReducedMotion ? "none" : "",
      animation: prefersReducedMotion ? "none" : "",
    }),
    [prefersReducedMotion]
  );
}

/**
 * Hook for framer-motion animations with reduced motion support
 */
interface MotionConfig {
  animate: object;
  initial: object;
  exit?: object;
  transition: object;
}

export function useMotionConfig(
  normalConfig: MotionConfig,
  reducedConfig?: Partial<MotionConfig>
): MotionConfig {
  const prefersReducedMotion = usePrefersReducedMotion();

  return useMemo(() => {
    if (!prefersReducedMotion) {
      return normalConfig;
    }

    // Merge with reduced config or use instant values
    const defaultReducedConfig: MotionConfig = {
      animate: normalConfig.animate,
      initial: normalConfig.animate, // Start at final state
      exit: normalConfig.exit,
      transition: { duration: 0 },
    };

    return { ...defaultReducedConfig, ...reducedConfig };
  }, [prefersReducedMotion, normalConfig, reducedConfig]);
}

/**
 * Hook that provides safe animation variants for framer-motion
 */
export function useReducedMotionVariants<T extends object>(
  normalVariants: T,
  reducedVariants?: T
): T {
  const prefersReducedMotion = usePrefersReducedMotion();

  return useMemo(() => {
    if (!prefersReducedMotion) {
      return normalVariants;
    }

    // If reduced variants provided, use them
    if (reducedVariants) {
      return reducedVariants;
    }

    // Otherwise, create reduced versions by removing motion
    const reduced = { ...normalVariants } as Record<string, unknown>;

    for (const key in reduced) {
      const variant = reduced[key];
      if (typeof variant === "object" && variant !== null) {
        reduced[key] = {
          ...variant,
          transition: { duration: 0 },
        };
      }
    }

    return reduced as T;
  }, [prefersReducedMotion, normalVariants, reducedVariants]);
}
