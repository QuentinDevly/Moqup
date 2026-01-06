"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { auditAccessibility, getContrastRatio, meetsContrastAA } from "@/lib/accessibility";

/**
 * AccessibilityChecker Component - Development Tool
 *
 * A visual debugging tool that checks for common accessibility issues.
 * Only renders in development mode.
 *
 * Features:
 * - Real-time accessibility audit
 * - Color contrast checking
 * - Focus order visualization
 * - ARIA attribute validation
 * - Missing alt text detection
 */

interface Issue {
  type: "error" | "warning" | "info";
  element: HTMLElement;
  message: string;
  wcagCriteria?: string;
}

interface AccessibilityCheckerProps {
  enabled?: boolean;
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  autoRun?: boolean;
}

export default function AccessibilityChecker({
  enabled = true,
  position = "bottom-right",
  autoRun = false,
}: AccessibilityCheckerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [highlightedElement, setHighlightedElement] = useState<HTMLElement | null>(null);
  const [showFocusOrder, setShowFocusOrder] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Only render in development
  if (process.env.NODE_ENV === "production" || !enabled) {
    return null;
  }

  const positionClasses = {
    "top-left": "top-4 left-4",
    "top-right": "top-4 right-4",
    "bottom-left": "bottom-4 left-4",
    "bottom-right": "bottom-4 right-4",
  };

  const runAudit = useCallback(() => {
    setIsRunning(true);

    // Run the accessibility audit
    const auditResults = auditAccessibility(document.body);
    setIssues(auditResults);

    setIsRunning(false);
  }, []);

  // Auto-run on mount if enabled
  useEffect(() => {
    if (autoRun) {
      runAudit();
    }
  }, [autoRun, runAudit]);

  // Highlight element on hover
  const highlightElement = (element: HTMLElement | null) => {
    setHighlightedElement(element);
  };

  // Show focus order indicators
  const toggleFocusOrder = () => {
    setShowFocusOrder(!showFocusOrder);
  };

  // Get focusable elements with their order
  const getFocusableOrder = () => {
    const elements = document.querySelectorAll(
      'a[href], button, input, textarea, select, [tabindex]:not([tabindex="-1"])'
    );
    return Array.from(elements).filter((el) => {
      const htmlEl = el as HTMLElement;
      return (
        getComputedStyle(htmlEl).display !== "none" &&
        getComputedStyle(htmlEl).visibility !== "hidden" &&
        !htmlEl.hasAttribute("disabled")
      );
    }) as HTMLElement[];
  };

  const issueColors = {
    error: "bg-red-500",
    warning: "bg-yellow-500",
    info: "bg-blue-500",
  };

  const errorCount = issues.filter((i) => i.type === "error").length;
  const warningCount = issues.filter((i) => i.type === "warning").length;

  return (
    <>
      {/* Highlight overlay */}
      {highlightedElement && (
        <div
          ref={overlayRef}
          className="fixed pointer-events-none z-[9998]"
          style={{
            top: highlightedElement.getBoundingClientRect().top - 2,
            left: highlightedElement.getBoundingClientRect().left - 2,
            width: highlightedElement.getBoundingClientRect().width + 4,
            height: highlightedElement.getBoundingClientRect().height + 4,
            border: "2px dashed #ff0000",
            backgroundColor: "rgba(255, 0, 0, 0.1)",
          }}
        />
      )}

      {/* Focus order indicators */}
      {showFocusOrder &&
        getFocusableOrder().map((el, index) => {
          const rect = el.getBoundingClientRect();
          return (
            <div
              key={index}
              className="fixed pointer-events-none z-[9997] bg-orange text-black text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center"
              style={{
                top: rect.top - 12,
                left: rect.left - 12,
              }}
            >
              {index + 1}
            </div>
          );
        })}

      {/* Main panel */}
      <div className={`fixed ${positionClasses[position]} z-[9999]`}>
        {/* Toggle button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(!isOpen)}
          className={`
            flex items-center gap-2 px-4 py-2
            rounded-full shadow-lg
            font-medium text-sm
            ${errorCount > 0 ? "bg-red-500 text-white" : "bg-bg-card text-text border border-border"}
          `}
          aria-label="Ouvrir le verificateur d'accessibilite"
          aria-expanded={isOpen}
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
          <span>A11y</span>
          {errorCount > 0 && (
            <span className="bg-white text-red-500 px-2 py-0.5 rounded-full text-xs">
              {errorCount}
            </span>
          )}
        </motion.button>

        {/* Panel content */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute bottom-full mb-2 right-0 w-96 bg-bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="p-4 border-b border-border">
                <h3 className="font-semibold text-text">Verificateur d'Accessibilite</h3>
                <p className="text-sm text-text-muted mt-1">
                  WCAG 2.1 AA - Mode developpement
                </p>
              </div>

              {/* Actions */}
              <div className="p-4 border-b border-border flex gap-2">
                <button
                  onClick={runAudit}
                  disabled={isRunning}
                  className="flex-1 px-3 py-2 bg-orange text-black rounded-lg text-sm font-medium hover:bg-orange-light disabled:opacity-50"
                >
                  {isRunning ? "Analyse..." : "Lancer l'audit"}
                </button>
                <button
                  onClick={toggleFocusOrder}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border ${
                    showFocusOrder
                      ? "bg-orange text-black border-orange"
                      : "border-border text-text hover:bg-bg-subtle"
                  }`}
                >
                  Focus
                </button>
              </div>

              {/* Stats */}
              <div className="p-4 border-b border-border grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-2xl font-bold text-error">{errorCount}</div>
                  <div className="text-xs text-text-muted">Erreurs</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-warning">{warningCount}</div>
                  <div className="text-xs text-text-muted">Avertissements</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-success">
                    {issues.length === 0 ? "OK" : issues.filter((i) => i.type === "info").length}
                  </div>
                  <div className="text-xs text-text-muted">Infos</div>
                </div>
              </div>

              {/* Issues list */}
              <div className="max-h-64 overflow-y-auto">
                {issues.length === 0 ? (
                  <div className="p-4 text-center text-text-muted">
                    <svg className="w-12 h-12 mx-auto mb-2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M8 12l2 2 4-4" />
                    </svg>
                    <p className="text-sm">Lancez un audit pour verifier l'accessibilite</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {issues.map((issue, index) => (
                      <li
                        key={index}
                        className="p-3 hover:bg-bg-subtle cursor-pointer"
                        onMouseEnter={() => highlightElement(issue.element)}
                        onMouseLeave={() => highlightElement(null)}
                        onClick={() => {
                          issue.element.scrollIntoView({ behavior: "smooth", block: "center" });
                          issue.element.focus();
                        }}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${issueColors[issue.type]}`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-text">{issue.message}</p>
                            {issue.wcagCriteria && (
                              <p className="text-xs text-text-muted mt-1">
                                {issue.wcagCriteria}
                              </p>
                            )}
                            <p className="text-xs text-text-muted mt-1 truncate">
                              &lt;{issue.element.tagName.toLowerCase()}
                              {issue.element.id && ` id="${issue.element.id}"`}
                              {issue.element.className && ` class="${issue.element.className.slice(0, 30)}..."`}
                              &gt;
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Footer */}
              <div className="p-3 border-t border-border bg-bg-subtle">
                <p className="text-xs text-text-muted text-center">
                  Cliquez sur un probleme pour le localiser
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

/**
 * Color Contrast Checker Component
 */
interface ContrastCheckerProps {
  foreground: string;
  background: string;
  isLargeText?: boolean;
}

export function ContrastChecker({
  foreground,
  background,
  isLargeText = false,
}: ContrastCheckerProps) {
  const ratio = getContrastRatio(foreground, background);
  const meetsAA = meetsContrastAA(foreground, background, isLargeText);

  return (
    <div className="p-3 rounded-lg border border-border">
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded"
          style={{ backgroundColor: background }}
        >
          <div
            className="w-full h-full flex items-center justify-center text-sm font-bold"
            style={{ color: foreground }}
          >
            Aa
          </div>
        </div>
        <div>
          <div className="text-sm font-medium">
            Ratio: {ratio.toFixed(2)}:1
          </div>
          <div
            className={`text-xs ${meetsAA ? "text-success" : "text-error"}`}
          >
            {meetsAA ? "WCAG AA" : "Non conforme AA"}
          </div>
        </div>
      </div>
    </div>
  );
}
