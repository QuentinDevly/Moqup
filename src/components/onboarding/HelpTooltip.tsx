"use client";

import { useState, useRef, useEffect } from "react";

interface HelpTooltipProps {
  content: string;
  title?: string;
  position?: "top" | "bottom" | "left" | "right";
  maxWidth?: number;
  children?: React.ReactNode;
}

export default function HelpTooltip({
  content,
  title,
  position = "top",
  maxWidth = 280,
  children,
}: HelpTooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    if (!triggerRef.current || !tooltipRef.current) return;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const padding = 8;

    let x = 0;
    let y = 0;

    switch (position) {
      case "top":
        x = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
        y = triggerRect.top - tooltipRect.height - padding;
        break;
      case "bottom":
        x = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
        y = triggerRect.bottom + padding;
        break;
      case "left":
        x = triggerRect.left - tooltipRect.width - padding;
        y = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
        break;
      case "right":
        x = triggerRect.right + padding;
        y = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
        break;
    }

    // Keep in viewport
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    if (x < 8) x = 8;
    if (x + tooltipRect.width > viewportWidth - 8) {
      x = viewportWidth - tooltipRect.width - 8;
    }
    if (y < 8) y = 8;
    if (y + tooltipRect.height > viewportHeight - 8) {
      y = viewportHeight - tooltipRect.height - 8;
    }

    setCoords({ x, y });
  };

  useEffect(() => {
    if (isVisible) {
      updatePosition();
      window.addEventListener("scroll", updatePosition);
      window.addEventListener("resize", updatePosition);

      return () => {
        window.removeEventListener("scroll", updatePosition);
        window.removeEventListener("resize", updatePosition);
      };
    }
  }, [isVisible]);

  const handleMouseEnter = () => {
    setIsVisible(true);
  };

  const handleMouseLeave = () => {
    setIsVisible(false);
  };

  const handleFocus = () => {
    setIsVisible(true);
  };

  const handleBlur = () => {
    setIsVisible(false);
  };

  return (
    <>
      <div
        ref={triggerRef}
        className="inline-flex items-center"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        tabIndex={0}
        role="button"
        aria-describedby="help-tooltip"
      >
        {children || (
          <div className="w-5 h-5 rounded-full bg-bg-subtle border border-border flex items-center justify-center cursor-help hover:border-orange hover:bg-orange-subtle transition-colors">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-text-muted">
              <path d="M6 9v-.5M6 7c0-1.5 1.5-1.5 1.5-3C7.5 3.172 6.828 2.5 6 2.5S4.5 3.172 4.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
          </div>
        )}
      </div>

      {/* Tooltip portal */}
      {isVisible && (
        <div
          ref={tooltipRef}
          id="help-tooltip"
          role="tooltip"
          className="fixed z-[9999] animate-in fade-in zoom-in-95 duration-150"
          style={{
            left: coords.x,
            top: coords.y,
            maxWidth,
          }}
        >
          <div className="bg-bg-elevated border border-border rounded-xl shadow-lg overflow-hidden">
            {title && (
              <div className="px-3 py-2 border-b border-border bg-bg-subtle">
                <p className="font-semibold text-sm">{title}</p>
              </div>
            )}
            <div className="px-3 py-2">
              <p className="text-sm text-text-secondary leading-relaxed">{content}</p>
            </div>
          </div>

          {/* Arrow */}
          <div
            className={`absolute w-2.5 h-2.5 bg-bg-elevated border border-border rotate-45 ${
              position === "top" ? "-bottom-1.5 left-1/2 -translate-x-1/2 border-t-0 border-l-0" :
              position === "bottom" ? "-top-1.5 left-1/2 -translate-x-1/2 border-b-0 border-r-0" :
              position === "left" ? "-right-1.5 top-1/2 -translate-y-1/2 border-l-0 border-b-0" :
              "-left-1.5 top-1/2 -translate-y-1/2 border-r-0 border-t-0"
            }`}
          />
        </div>
      )}
    </>
  );
}

// Variant for inline help icon with question mark
interface InlineHelpProps {
  content: string;
  title?: string;
  className?: string;
}

export function InlineHelp({ content, title, className = "" }: InlineHelpProps) {
  return (
    <HelpTooltip content={content} title={title}>
      <span className={`inline-flex items-center justify-center w-4 h-4 rounded-full bg-bg-subtle border border-border text-text-muted hover:border-orange hover:text-orange cursor-help transition-colors ${className}`}>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M5 7.5v-.5M5 6c0-1.25 1.25-1.25 1.25-2.5C6.25 2.672 5.69 2 5 2s-1.25.672-1.25 1.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
        </svg>
      </span>
    </HelpTooltip>
  );
}

// Feature badge with help tooltip
interface FeatureHelpBadgeProps {
  label: string;
  helpContent: string;
  variant?: "new" | "beta" | "pro";
}

export function FeatureHelpBadge({ label, helpContent, variant = "new" }: FeatureHelpBadgeProps) {
  const variantStyles = {
    new: "bg-success/10 text-success border-success/20",
    beta: "bg-warning/10 text-warning border-warning/20",
    pro: "bg-orange/10 text-orange border-orange/20",
  };

  return (
    <HelpTooltip content={helpContent}>
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${variantStyles[variant]}`}>
        {label}
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1"/>
          <path d="M5 4v2M5 7h.01" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
        </svg>
      </span>
    </HelpTooltip>
  );
}
