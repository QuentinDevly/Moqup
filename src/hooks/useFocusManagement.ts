"use client";

import {
  useRef,
  useEffect,
  useCallback,
  useState,
  RefObject,
  MutableRefObject,
} from "react";

/**
 * useFocusManagement Hook - WCAG 2.1 AA Compliant
 *
 * Provides utilities for managing keyboard focus in complex interfaces.
 * Supports focus restoration, roving tabindex, and focus visibility detection.
 *
 * @see https://www.w3.org/WAI/WCAG21/Understanding/focus-visible.html
 * @see https://www.w3.org/WAI/WCAG21/Understanding/focus-order.html
 */

// Selector for focusable elements
const FOCUSABLE_SELECTOR = [
  'a[href]:not([disabled]):not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
  '[contenteditable]:not([contenteditable="false"])',
].join(", ");

interface FocusManagementResult {
  /**
   * Whether focus was triggered by keyboard (vs mouse/touch)
   */
  isFocusVisible: boolean;

  /**
   * The currently focused element
   */
  focusedElement: HTMLElement | null;

  /**
   * Focus a specific element
   */
  focusElement: (element: HTMLElement | null) => void;

  /**
   * Focus the first focusable element in a container
   */
  focusFirst: (container?: HTMLElement | null) => void;

  /**
   * Focus the last focusable element in a container
   */
  focusLast: (container?: HTMLElement | null) => void;

  /**
   * Focus the next focusable element
   */
  focusNext: (container?: HTMLElement | null) => void;

  /**
   * Focus the previous focusable element
   */
  focusPrevious: (container?: HTMLElement | null) => void;

  /**
   * Get all focusable elements in a container
   */
  getFocusableElements: (container?: HTMLElement | null) => HTMLElement[];
}

/**
 * Main focus management hook
 */
export default function useFocusManagement(): FocusManagementResult {
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const [focusedElement, setFocusedElement] = useState<HTMLElement | null>(null);
  const hadKeyboardEventRef = useRef(false);

  // Track whether focus was triggered by keyboard
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Tab, arrow keys, or other navigation keys
      if (
        e.key === "Tab" ||
        e.key.startsWith("Arrow") ||
        e.key === "Enter" ||
        e.key === " "
      ) {
        hadKeyboardEventRef.current = true;
      }
    };

    const handleMouseDown = () => {
      hadKeyboardEventRef.current = false;
    };

    const handleFocus = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      setFocusedElement(target);
      setIsFocusVisible(hadKeyboardEventRef.current);
    };

    const handleBlur = () => {
      setFocusedElement(null);
    };

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("mousedown", handleMouseDown, true);
    document.addEventListener("focus", handleFocus, true);
    document.addEventListener("blur", handleBlur, true);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("mousedown", handleMouseDown, true);
      document.removeEventListener("focus", handleFocus, true);
      document.removeEventListener("blur", handleBlur, true);
    };
  }, []);

  const getFocusableElements = useCallback(
    (container?: HTMLElement | null): HTMLElement[] => {
      const root = container || document.body;
      const elements = root.querySelectorAll(FOCUSABLE_SELECTOR);
      return Array.from(elements).filter((el) => {
        const htmlEl = el as HTMLElement;
        return (
          !htmlEl.hasAttribute("inert") &&
          getComputedStyle(htmlEl).display !== "none" &&
          getComputedStyle(htmlEl).visibility !== "hidden"
        );
      }) as HTMLElement[];
    },
    []
  );

  const focusElement = useCallback((element: HTMLElement | null) => {
    if (element) {
      element.focus();
    }
  }, []);

  const focusFirst = useCallback(
    (container?: HTMLElement | null) => {
      const elements = getFocusableElements(container);
      if (elements.length > 0) {
        elements[0].focus();
      }
    },
    [getFocusableElements]
  );

  const focusLast = useCallback(
    (container?: HTMLElement | null) => {
      const elements = getFocusableElements(container);
      if (elements.length > 0) {
        elements[elements.length - 1].focus();
      }
    },
    [getFocusableElements]
  );

  const focusNext = useCallback(
    (container?: HTMLElement | null) => {
      const elements = getFocusableElements(container);
      if (elements.length === 0) return;

      const currentIndex = elements.indexOf(document.activeElement as HTMLElement);
      const nextIndex = currentIndex < elements.length - 1 ? currentIndex + 1 : 0;
      elements[nextIndex].focus();
    },
    [getFocusableElements]
  );

  const focusPrevious = useCallback(
    (container?: HTMLElement | null) => {
      const elements = getFocusableElements(container);
      if (elements.length === 0) return;

      const currentIndex = elements.indexOf(document.activeElement as HTMLElement);
      const prevIndex = currentIndex > 0 ? currentIndex - 1 : elements.length - 1;
      elements[prevIndex].focus();
    },
    [getFocusableElements]
  );

  return {
    isFocusVisible,
    focusedElement,
    focusElement,
    focusFirst,
    focusLast,
    focusNext,
    focusPrevious,
    getFocusableElements,
  };
}

/**
 * Hook for focus restoration when a component unmounts
 */
export function useFocusRestore(): {
  saveFocus: () => void;
  restoreFocus: () => void;
  previousFocusRef: MutableRefObject<HTMLElement | null>;
} {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const saveFocus = useCallback(() => {
    previousFocusRef.current = document.activeElement as HTMLElement;
  }, []);

  const restoreFocus = useCallback(() => {
    if (previousFocusRef.current && document.body.contains(previousFocusRef.current)) {
      previousFocusRef.current.focus();
    }
  }, []);

  return { saveFocus, restoreFocus, previousFocusRef };
}

/**
 * Hook for roving tabindex pattern (for toolbars, menus, etc.)
 */
interface RovingTabindexResult<T extends HTMLElement> {
  containerRef: RefObject<T | null>;
  focusedIndex: number;
  setFocusedIndex: (index: number) => void;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  getTabIndex: (index: number) => 0 | -1;
}

export function useRovingTabindex<T extends HTMLElement>(
  itemCount: number,
  options: {
    orientation?: "horizontal" | "vertical" | "both";
    loop?: boolean;
    initialIndex?: number;
  } = {}
): RovingTabindexResult<T> {
  const {
    orientation = "horizontal",
    loop = true,
    initialIndex = 0,
  } = options;

  const containerRef = useRef<T>(null);
  const [focusedIndex, setFocusedIndex] = useState(initialIndex);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const isHorizontal = orientation === "horizontal" || orientation === "both";
      const isVertical = orientation === "vertical" || orientation === "both";

      let newIndex = focusedIndex;

      switch (e.key) {
        case "ArrowRight":
          if (isHorizontal) {
            e.preventDefault();
            newIndex = loop
              ? (focusedIndex + 1) % itemCount
              : Math.min(focusedIndex + 1, itemCount - 1);
          }
          break;
        case "ArrowLeft":
          if (isHorizontal) {
            e.preventDefault();
            newIndex = loop
              ? (focusedIndex - 1 + itemCount) % itemCount
              : Math.max(focusedIndex - 1, 0);
          }
          break;
        case "ArrowDown":
          if (isVertical) {
            e.preventDefault();
            newIndex = loop
              ? (focusedIndex + 1) % itemCount
              : Math.min(focusedIndex + 1, itemCount - 1);
          }
          break;
        case "ArrowUp":
          if (isVertical) {
            e.preventDefault();
            newIndex = loop
              ? (focusedIndex - 1 + itemCount) % itemCount
              : Math.max(focusedIndex - 1, 0);
          }
          break;
        case "Home":
          e.preventDefault();
          newIndex = 0;
          break;
        case "End":
          e.preventDefault();
          newIndex = itemCount - 1;
          break;
      }

      if (newIndex !== focusedIndex) {
        setFocusedIndex(newIndex);
        // Focus the new element
        if (containerRef.current) {
          const items = containerRef.current.querySelectorAll('[role="menuitem"], [role="option"], [role="tab"], button, a');
          const item = items[newIndex] as HTMLElement;
          if (item) {
            item.focus();
          }
        }
      }
    },
    [focusedIndex, itemCount, loop, orientation]
  );

  const getTabIndex = useCallback(
    (index: number): 0 | -1 => {
      return index === focusedIndex ? 0 : -1;
    },
    [focusedIndex]
  );

  return {
    containerRef,
    focusedIndex,
    setFocusedIndex,
    handleKeyDown,
    getTabIndex,
  };
}

/**
 * Hook for managing focus within a modal or dialog
 */
export function useDialogFocus(isOpen: boolean): {
  dialogRef: RefObject<HTMLDivElement | null>;
  handleKeyDown: (e: React.KeyboardEvent) => void;
} {
  const dialogRef = useRef<HTMLDivElement>(null);
  const { saveFocus, restoreFocus } = useFocusRestore();

  // Save focus when dialog opens
  useEffect(() => {
    if (isOpen) {
      saveFocus();

      // Focus first focusable element in dialog
      if (dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
        if (focusable.length > 0) {
          (focusable[0] as HTMLElement).focus();
        } else {
          // If no focusable elements, focus the dialog itself
          dialogRef.current.focus();
        }
      }
    } else {
      restoreFocus();
    }
  }, [isOpen, saveFocus, restoreFocus]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !dialogRef.current) return;

    const focusable = dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
    if (focusable.length === 0) return;

    const firstElement = focusable[0] as HTMLElement;
    const lastElement = focusable[focusable.length - 1] as HTMLElement;

    if (e.shiftKey && document.activeElement === firstElement) {
      e.preventDefault();
      lastElement.focus();
    } else if (!e.shiftKey && document.activeElement === lastElement) {
      e.preventDefault();
      firstElement.focus();
    }
  }, []);

  return { dialogRef, handleKeyDown };
}

/**
 * Hook for focus visibility detection (keyboard vs mouse)
 */
export function useFocusVisible(): {
  isFocusVisible: boolean;
  focusProps: {
    onFocus: () => void;
    onBlur: () => void;
    onMouseDown: () => void;
    onKeyDown: () => void;
  };
} {
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const hadKeyboardEventRef = useRef(false);

  const focusProps = {
    onFocus: () => {
      setIsFocusVisible(hadKeyboardEventRef.current);
    },
    onBlur: () => {
      setIsFocusVisible(false);
    },
    onMouseDown: () => {
      hadKeyboardEventRef.current = false;
    },
    onKeyDown: () => {
      hadKeyboardEventRef.current = true;
    },
  };

  return { isFocusVisible, focusProps };
}
