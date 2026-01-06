/**
 * Accessibility Utility Library - WCAG 2.1 AA Compliant
 *
 * Core utilities for implementing accessible interfaces.
 * Includes color contrast checking, ARIA utilities, and
 * accessibility audit helpers.
 *
 * @see https://www.w3.org/WAI/WCAG21/Understanding/
 */

// ==================== COLOR CONTRAST UTILITIES ====================

/**
 * Parse a color string into RGB values
 */
function parseColor(color: string): { r: number; g: number; b: number } | null {
  // Handle hex colors
  if (color.startsWith("#")) {
    const hex = color.slice(1);
    if (hex.length === 3) {
      return {
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16),
      };
    }
    if (hex.length === 6) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
      };
    }
  }

  // Handle rgb/rgba
  const rgbMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    return {
      r: parseInt(rgbMatch[1], 10),
      g: parseInt(rgbMatch[2], 10),
      b: parseInt(rgbMatch[3], 10),
    };
  }

  return null;
}

/**
 * Calculate relative luminance according to WCAG 2.1
 * @see https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html
 */
export function getRelativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Calculate contrast ratio between two colors
 * @see https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html
 */
export function getContrastRatio(color1: string, color2: string): number {
  const c1 = parseColor(color1);
  const c2 = parseColor(color2);

  if (!c1 || !c2) return 0;

  const l1 = getRelativeLuminance(c1.r, c1.g, c1.b);
  const l2 = getRelativeLuminance(c2.r, c2.g, c2.b);

  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Check if contrast ratio meets WCAG AA requirements
 */
export function meetsContrastAA(
  foreground: string,
  background: string,
  isLargeText: boolean = false
): boolean {
  const ratio = getContrastRatio(foreground, background);
  return isLargeText ? ratio >= 3 : ratio >= 4.5;
}

/**
 * Check if contrast ratio meets WCAG AAA requirements
 */
export function meetsContrastAAA(
  foreground: string,
  background: string,
  isLargeText: boolean = false
): boolean {
  const ratio = getContrastRatio(foreground, background);
  return isLargeText ? ratio >= 4.5 : ratio >= 7;
}

/**
 * Determine if text is considered "large" per WCAG
 * Large text: 18pt (24px) or 14pt (18.67px) bold
 */
export function isLargeText(fontSize: number, isBold: boolean = false): boolean {
  return fontSize >= 24 || (isBold && fontSize >= 18.67);
}

/**
 * Get accessible text color for a given background
 */
export function getAccessibleTextColor(
  backgroundColor: string,
  lightColor: string = "#FFFFFF",
  darkColor: string = "#000000"
): string {
  const bgColor = parseColor(backgroundColor);
  if (!bgColor) return darkColor;

  const luminance = getRelativeLuminance(bgColor.r, bgColor.g, bgColor.b);
  return luminance > 0.179 ? darkColor : lightColor;
}

// ==================== ARIA UTILITIES ====================

/**
 * Generate unique ID for ARIA relationships
 */
export function generateAriaId(prefix: string = "a11y"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Get ARIA attributes for a label/input pair
 */
export function getInputAriaProps(
  inputId: string,
  options: {
    error?: string;
    hint?: string;
    label?: string;
    required?: boolean;
  }
): {
  inputProps: Record<string, string | boolean>;
  labelProps: Record<string, string>;
  errorProps: Record<string, string>;
  hintProps: Record<string, string>;
} {
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy = [
    options.error ? errorId : null,
    options.hint ? hintId : null,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    inputProps: {
      id: inputId,
      "aria-describedby": describedBy || undefined,
      "aria-invalid": !!options.error,
      "aria-required": !!options.required,
    } as Record<string, string | boolean>,
    labelProps: {
      htmlFor: inputId,
    },
    errorProps: {
      id: errorId,
      role: "alert",
      "aria-live": "polite",
    },
    hintProps: {
      id: hintId,
    },
  };
}

/**
 * Get ARIA attributes for expandable content
 */
export function getExpandableAriaProps(
  isExpanded: boolean,
  contentId: string
): {
  triggerProps: Record<string, string | boolean>;
  contentProps: Record<string, string | boolean>;
} {
  return {
    triggerProps: {
      "aria-expanded": isExpanded,
      "aria-controls": contentId,
    },
    contentProps: {
      id: contentId,
      "aria-hidden": !isExpanded,
    },
  };
}

/**
 * Get ARIA attributes for a tab interface
 */
export function getTabAriaProps(
  tabId: string,
  panelId: string,
  isSelected: boolean
): {
  tabProps: Record<string, string | boolean | number>;
  panelProps: Record<string, string | boolean | number>;
} {
  return {
    tabProps: {
      id: tabId,
      role: "tab",
      "aria-selected": isSelected,
      "aria-controls": panelId,
      tabIndex: isSelected ? 0 : -1,
    },
    panelProps: {
      id: panelId,
      role: "tabpanel",
      "aria-labelledby": tabId,
      tabIndex: 0,
      hidden: !isSelected,
    },
  };
}

/**
 * Get ARIA attributes for a modal dialog
 */
export function getDialogAriaProps(
  titleId: string,
  descriptionId?: string
): Record<string, string> {
  return {
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": titleId,
    ...(descriptionId ? { "aria-describedby": descriptionId } : {}),
  };
}

// ==================== KEYBOARD UTILITIES ====================

/**
 * Common key codes for keyboard navigation
 */
export const Keys = {
  ENTER: "Enter",
  SPACE: " ",
  ESCAPE: "Escape",
  TAB: "Tab",
  ARROW_UP: "ArrowUp",
  ARROW_DOWN: "ArrowDown",
  ARROW_LEFT: "ArrowLeft",
  ARROW_RIGHT: "ArrowRight",
  HOME: "Home",
  END: "End",
  PAGE_UP: "PageUp",
  PAGE_DOWN: "PageDown",
} as const;

/**
 * Check if event is an activation key (Enter or Space)
 */
export function isActivationKey(key: string): boolean {
  return key === Keys.ENTER || key === Keys.SPACE;
}

/**
 * Check if event is a navigation key
 */
export function isNavigationKey(key: string): boolean {
  return (
    key === Keys.ARROW_UP ||
    key === Keys.ARROW_DOWN ||
    key === Keys.ARROW_LEFT ||
    key === Keys.ARROW_RIGHT ||
    key === Keys.HOME ||
    key === Keys.END
  );
}

// ==================== FOCUS UTILITIES ====================

/**
 * Selector for all focusable elements
 */
export const FOCUSABLE_SELECTOR = [
  'a[href]:not([disabled]):not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
  '[contenteditable]:not([contenteditable="false"])',
].join(", ");

/**
 * Get all focusable elements within a container
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const elements = container.querySelectorAll(FOCUSABLE_SELECTOR);
  return Array.from(elements).filter((el) => {
    const htmlEl = el as HTMLElement;
    return (
      !htmlEl.hasAttribute("inert") &&
      getComputedStyle(htmlEl).display !== "none" &&
      getComputedStyle(htmlEl).visibility !== "hidden"
    );
  }) as HTMLElement[];
}

/**
 * Check if an element is focusable
 */
export function isFocusable(element: HTMLElement): boolean {
  return element.matches(FOCUSABLE_SELECTOR);
}

// ==================== SCREEN READER UTILITIES ====================

/**
 * Format a number for screen reader announcement (e.g., "1 of 5")
 */
export function formatItemPosition(current: number, total: number): string {
  return `${current} sur ${total}`;
}

/**
 * Format a percentage for screen reader announcement
 */
export function formatPercentage(value: number): string {
  return `${Math.round(value)} pour cent`;
}

/**
 * Format a time duration for screen reader announcement
 */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  if (minutes === 0) {
    return `${remainingSeconds} seconde${remainingSeconds !== 1 ? "s" : ""}`;
  }

  if (remainingSeconds === 0) {
    return `${minutes} minute${minutes !== 1 ? "s" : ""}`;
  }

  return `${minutes} minute${minutes !== 1 ? "s" : ""} et ${remainingSeconds} seconde${remainingSeconds !== 1 ? "s" : ""}`;
}

/**
 * Format a file size for screen reader announcement
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} octets`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} kilo-octets`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} mega-octets`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} giga-octets`;
}

// ==================== ACCESSIBILITY CHECKER (Dev Only) ====================

interface AccessibilityIssue {
  type: "error" | "warning" | "info";
  element: HTMLElement;
  message: string;
  wcagCriteria?: string;
}

/**
 * Run accessibility audit on a container
 * For development use only
 */
export function auditAccessibility(container: HTMLElement): AccessibilityIssue[] {
  const issues: AccessibilityIssue[] = [];

  // Check for images without alt text
  container.querySelectorAll("img").forEach((img) => {
    if (!img.hasAttribute("alt")) {
      issues.push({
        type: "error",
        element: img,
        message: "Image manque un attribut alt",
        wcagCriteria: "1.1.1 Non-text Content",
      });
    }
  });

  // Check for buttons without accessible names
  container.querySelectorAll("button").forEach((button) => {
    const hasText = button.textContent?.trim();
    const hasAriaLabel = button.hasAttribute("aria-label");
    const hasAriaLabelledBy = button.hasAttribute("aria-labelledby");

    if (!hasText && !hasAriaLabel && !hasAriaLabelledBy) {
      issues.push({
        type: "error",
        element: button,
        message: "Bouton sans nom accessible",
        wcagCriteria: "4.1.2 Name, Role, Value",
      });
    }
  });

  // Check for links without accessible names
  container.querySelectorAll("a").forEach((link) => {
    const hasText = link.textContent?.trim();
    const hasAriaLabel = link.hasAttribute("aria-label");

    if (!hasText && !hasAriaLabel) {
      issues.push({
        type: "error",
        element: link,
        message: "Lien sans nom accessible",
        wcagCriteria: "2.4.4 Link Purpose",
      });
    }
  });

  // Check for form inputs without labels
  container.querySelectorAll("input, textarea, select").forEach((input) => {
    const id = input.id;
    const hasLabel = id && container.querySelector(`label[for="${id}"]`);
    const hasAriaLabel = input.hasAttribute("aria-label");
    const hasAriaLabelledBy = input.hasAttribute("aria-labelledby");

    if (!hasLabel && !hasAriaLabel && !hasAriaLabelledBy) {
      issues.push({
        type: "error",
        element: input as HTMLElement,
        message: "Champ de formulaire sans label",
        wcagCriteria: "1.3.1 Info and Relationships",
      });
    }
  });

  // Check for missing landmark roles
  if (!container.querySelector("main, [role='main']")) {
    issues.push({
      type: "warning",
      element: container,
      message: "Manque une region principale (main)",
      wcagCriteria: "1.3.1 Info and Relationships",
    });
  }

  // Check for missing heading hierarchy
  const headings = container.querySelectorAll("h1, h2, h3, h4, h5, h6");
  let previousLevel = 0;
  headings.forEach((heading) => {
    const level = parseInt(heading.tagName[1], 10);
    if (level > previousLevel + 1 && previousLevel !== 0) {
      issues.push({
        type: "warning",
        element: heading as HTMLElement,
        message: `Hierarchie des titres incorrecte (h${previousLevel} vers h${level})`,
        wcagCriteria: "1.3.1 Info and Relationships",
      });
    }
    previousLevel = level;
  });

  // Check for positive tabindex
  container.querySelectorAll("[tabindex]").forEach((el) => {
    const tabindex = parseInt(el.getAttribute("tabindex") || "0", 10);
    if (tabindex > 0) {
      issues.push({
        type: "warning",
        element: el as HTMLElement,
        message: "Tabindex positif peut causer des problemes de navigation",
        wcagCriteria: "2.4.3 Focus Order",
      });
    }
  });

  return issues;
}

/**
 * Log accessibility issues to console (dev only)
 */
export function logAccessibilityIssues(container: HTMLElement): void {
  if (process.env.NODE_ENV === "production") return;

  const issues = auditAccessibility(container);

  if (issues.length === 0) {
    console.log("%c[A11y] Aucun probleme detecte", "color: green");
    return;
  }

  console.group(`%c[A11y] ${issues.length} probleme(s) detecte(s)`, "color: orange");

  issues.forEach((issue) => {
    const color =
      issue.type === "error" ? "red" : issue.type === "warning" ? "orange" : "blue";

    console.log(
      `%c[${issue.type.toUpperCase()}]`,
      `color: ${color}`,
      issue.message,
      issue.wcagCriteria ? `(${issue.wcagCriteria})` : "",
      issue.element
    );
  });

  console.groupEnd();
}
