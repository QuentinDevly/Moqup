"use client";

import { useThemeContext, type Theme, type ResolvedTheme } from "@/contexts/ThemeContext";

interface UseThemeReturn {
  /** The current theme setting ('light', 'dark', or 'system') */
  theme: Theme;
  /** The resolved theme based on system preference if theme is 'system' */
  resolvedTheme: ResolvedTheme;
  /** Set the theme to a specific value */
  setTheme: (theme: Theme) => void;
  /** Toggle between light, dark, and system themes */
  toggleTheme: () => void;
  /** Check if the current resolved theme is dark */
  isDark: boolean;
  /** Check if the current resolved theme is light */
  isLight: boolean;
  /** Check if the theme follows system preference */
  isSystem: boolean;
}

/**
 * Hook to access and control the theme
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { theme, resolvedTheme, setTheme, isDark } = useTheme();
 *
 *   return (
 *     <button onClick={() => setTheme(isDark ? 'light' : 'dark')}>
 *       Current theme: {resolvedTheme}
 *     </button>
 *   );
 * }
 * ```
 */
export function useTheme(): UseThemeReturn {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useThemeContext();

  return {
    theme,
    resolvedTheme,
    setTheme,
    toggleTheme,
    isDark: resolvedTheme === "dark",
    isLight: resolvedTheme === "light",
    isSystem: theme === "system",
  };
}

export type { Theme, ResolvedTheme };
