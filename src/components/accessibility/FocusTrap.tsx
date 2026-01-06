"use client";

import {
  useRef,
  useEffect,
  useCallback,
  ReactNode,
  KeyboardEvent,
} from "react";

/**
 * FocusTrap Component - WCAG 2.1 AA Compliant
 *
 * Traps keyboard focus within a container, essential for modal dialogs
 * and other overlay components. Ensures users cannot tab outside the
 * trapped region until it is dismissed.
 *
 * Features:
 * - Traps Tab and Shift+Tab navigation
 * - Restores focus to triggering element on unmount
 * - Supports escape key to close
 * - Auto-focuses first focusable element
 *
 * @see https://www.w3.org/WAI/WCAG21/Understanding/focus-order.html
 * @see https://www.w3.org/WAI/WCAG21/Understanding/no-keyboard-trap.html
 */

// Selector for all focusable elements
const FOCUSABLE_ELEMENTS = [
  'a[href]:not([disabled]):not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
  '[contenteditable]:not([contenteditable="false"])',
].join(", ");

interface FocusTrapProps {
  children: ReactNode;
  active?: boolean;
  autoFocus?: boolean;
  restoreFocus?: boolean;
  onEscape?: () => void;
  className?: string;
  initialFocusRef?: React.RefObject<HTMLElement>;
  returnFocusRef?: React.RefObject<HTMLElement>;
}

export default function FocusTrap({
  children,
  active = true,
  autoFocus = true,
  restoreFocus = true,
  onEscape,
  className = "",
  initialFocusRef,
  returnFocusRef,
}: FocusTrapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Get all focusable elements within the trap
  const getFocusableElements = useCallback(() => {
    if (!containerRef.current) return [];
    const elements = containerRef.current.querySelectorAll(FOCUSABLE_ELEMENTS);
    return Array.from(elements).filter(
      (el) => !el.hasAttribute("inert") && getComputedStyle(el).display !== "none"
    ) as HTMLElement[];
  }, []);

  // Store the previously focused element
  useEffect(() => {
    if (active && restoreFocus) {
      previouslyFocusedRef.current = document.activeElement as HTMLElement;
    }
  }, [active, restoreFocus]);

  // Auto-focus first element or custom initial focus
  useEffect(() => {
    if (!active || !autoFocus) return;

    const timer = setTimeout(() => {
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
        return;
      }

      const focusableElements = getFocusableElements();
      if (focusableElements.length > 0) {
        focusableElements[0].focus();
      } else if (containerRef.current) {
        // If no focusable elements, focus the container itself
        containerRef.current.focus();
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [active, autoFocus, getFocusableElements, initialFocusRef]);

  // Restore focus on unmount or deactivation
  useEffect(() => {
    return () => {
      if (!restoreFocus) return;

      const elementToFocus =
        returnFocusRef?.current || previouslyFocusedRef.current;

      if (elementToFocus && document.body.contains(elementToFocus)) {
        // Use requestAnimationFrame to ensure the focus happens after unmount
        requestAnimationFrame(() => {
          elementToFocus.focus();
        });
      }
    };
  }, [restoreFocus, returnFocusRef]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (!active) return;

      // Handle Escape key
      if (e.key === "Escape" && onEscape) {
        e.preventDefault();
        e.stopPropagation();
        onEscape();
        return;
      }

      // Only trap Tab key
      if (e.key !== "Tab") return;

      const focusableElements = getFocusableElements();

      if (focusableElements.length === 0) {
        e.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      // Shift + Tab: If on first element, go to last
      if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
        return;
      }

      // Tab: If on last element, go to first
      if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
        return;
      }
    },
    [active, getFocusableElements, onEscape]
  );

  if (!active) {
    return <>{children}</>;
  }

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      className={`focus:outline-none ${className}`}
      style={{ outline: "none" }}
    >
      {children}
    </div>
  );
}

/**
 * Hook version for more flexible focus trap control
 */
export function useFocusTrap(active: boolean = true) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const getFocusableElements = useCallback(() => {
    if (!containerRef.current) return [];
    const elements = containerRef.current.querySelectorAll(FOCUSABLE_ELEMENTS);
    return Array.from(elements).filter(
      (el) =>
        !el.hasAttribute("inert") && getComputedStyle(el).display !== "none"
    ) as HTMLElement[];
  }, []);

  const focusFirst = useCallback(() => {
    const elements = getFocusableElements();
    if (elements.length > 0) {
      elements[0].focus();
    }
  }, [getFocusableElements]);

  const focusLast = useCallback(() => {
    const elements = getFocusableElements();
    if (elements.length > 0) {
      elements[elements.length - 1].focus();
    }
  }, [getFocusableElements]);

  useEffect(() => {
    if (active) {
      previouslyFocusedRef.current = document.activeElement as HTMLElement;
    }
  }, [active]);

  useEffect(() => {
    return () => {
      if (previouslyFocusedRef.current) {
        previouslyFocusedRef.current.focus();
      }
    };
  }, []);

  return {
    containerRef,
    focusFirst,
    focusLast,
    getFocusableElements,
  };
}
