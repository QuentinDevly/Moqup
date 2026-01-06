"use client";

import { useKeyboard } from "@/contexts/KeyboardContext";
import { ReactNode } from "react";

// =============================================================================
// TYPES
// =============================================================================

interface ShortcutHintProps {
  keys: string[];
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "subtle" | "prominent";
}

interface TooltipWithShortcutProps {
  children: ReactNode;
  tooltip: string;
  shortcut?: string[];
  position?: "top" | "bottom" | "left" | "right";
  className?: string;
}

// =============================================================================
// SHORTCUT HINT COMPONENT
// Displays keyboard shortcut keys in a styled format
// =============================================================================

export function ShortcutHint({
  keys,
  className = "",
  size = "sm",
  variant = "default",
}: ShortcutHintProps) {
  const { formatShortcut, isMac } = useKeyboard();

  const sizeClasses = {
    sm: "text-[10px] px-1 py-0.5",
    md: "text-xs px-1.5 py-0.5",
    lg: "text-sm px-2 py-1",
  };

  const variantClasses = {
    default: "bg-bg-elevated text-text-muted border border-border",
    subtle: "bg-bg-subtle text-text-muted",
    prominent: "bg-orange-muted text-orange border border-orange/20",
  };

  // Format each key
  const formatKey = (key: string) => {
    switch (key.toLowerCase()) {
      case "mod":
      case "meta":
        return isMac ? "\u2318" : "Ctrl";
      case "ctrl":
        return isMac ? "\u2303" : "Ctrl";
      case "alt":
        return isMac ? "\u2325" : "Alt";
      case "shift":
        return "\u21E7";
      case "enter":
        return "\u21B5";
      case "escape":
      case "esc":
        return "Esc";
      case "backspace":
        return "\u232B";
      case "delete":
        return "Del";
      case "arrowup":
        return "\u2191";
      case "arrowdown":
        return "\u2193";
      case "arrowleft":
        return "\u2190";
      case "arrowright":
        return "\u2192";
      case "space":
        return "Space";
      case "tab":
        return "Tab";
      default:
        return key.toUpperCase();
    }
  };

  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`}>
      {keys.map((key, i) => (
        <kbd
          key={i}
          className={`inline-flex items-center justify-center rounded font-medium shadow-sm ${sizeClasses[size]} ${variantClasses[variant]}`}
        >
          {formatKey(key)}
        </kbd>
      ))}
    </span>
  );
}

// =============================================================================
// TOOLTIP WITH SHORTCUT
// A tooltip that shows both description and keyboard shortcut
// =============================================================================

export function TooltipWithShortcut({
  children,
  tooltip,
  shortcut,
  position = "top",
  className = "",
}: TooltipWithShortcutProps) {
  const positionClasses = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2",
  };

  const arrowClasses = {
    top: "top-full left-1/2 -translate-x-1/2 border-t-bg-card border-x-transparent border-b-transparent",
    bottom: "bottom-full left-1/2 -translate-x-1/2 border-b-bg-card border-x-transparent border-t-transparent",
    left: "left-full top-1/2 -translate-y-1/2 border-l-bg-card border-y-transparent border-r-transparent",
    right: "right-full top-1/2 -translate-y-1/2 border-r-bg-card border-y-transparent border-l-transparent",
  };

  return (
    <div className={`relative group ${className}`}>
      {children}

      {/* Tooltip */}
      <div
        className={`absolute ${positionClasses[position]} z-50 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150`}
      >
        <div className="bg-bg-card border border-border rounded-lg px-3 py-2 shadow-lg whitespace-nowrap">
          <div className="flex items-center gap-2">
            <span className="text-sm text-text">{tooltip}</span>
            {shortcut && shortcut.length > 0 && (
              <ShortcutHint keys={shortcut} size="sm" variant="subtle" />
            )}
          </div>
        </div>

        {/* Arrow */}
        <div
          className={`absolute w-0 h-0 border-4 ${arrowClasses[position]}`}
        />
      </div>
    </div>
  );
}

// =============================================================================
// INLINE SHORTCUT
// For displaying shortcuts inline with text
// =============================================================================

interface InlineShortcutProps {
  keys: string[];
  label?: string;
  className?: string;
}

export function InlineShortcut({ keys, label, className = "" }: InlineShortcutProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {label && <span className="text-text-secondary">{label}</span>}
      <ShortcutHint keys={keys} size="sm" />
    </span>
  );
}

// =============================================================================
// BUTTON WITH SHORTCUT
// A button that shows its shortcut on hover or always
// =============================================================================

interface ButtonWithShortcutProps {
  children: ReactNode;
  shortcut?: string[];
  onClick?: () => void;
  className?: string;
  showShortcut?: "always" | "hover" | "never";
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}

export function ButtonWithShortcut({
  children,
  shortcut,
  onClick,
  className = "",
  showShortcut = "hover",
  disabled = false,
  type = "button",
}: ButtonWithShortcutProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`group relative ${className}`}
    >
      <span className="flex items-center gap-2">
        {children}
        {shortcut && showShortcut !== "never" && (
          <span
            className={`${
              showShortcut === "hover"
                ? "opacity-0 group-hover:opacity-100 transition-opacity"
                : ""
            }`}
          >
            <ShortcutHint keys={shortcut} size="sm" variant="subtle" />
          </span>
        )}
      </span>
    </button>
  );
}

// =============================================================================
// ACTION CARD WITH SHORTCUT
// A card-style action with prominent shortcut display
// =============================================================================

interface ActionCardProps {
  icon: ReactNode;
  title: string;
  description?: string;
  shortcut: string[];
  onClick?: () => void;
  className?: string;
}

export function ActionCard({
  icon,
  title,
  description,
  shortcut,
  onClick,
  className = "",
}: ActionCardProps) {
  return (
    <button
      onClick={onClick}
      className={`flex items-start gap-4 p-4 rounded-xl bg-bg-card border border-border hover:border-orange/30 hover:bg-bg-card-hover transition-all text-left group ${className}`}
    >
      <div className="w-10 h-10 rounded-lg bg-orange-muted flex items-center justify-center text-orange flex-shrink-0 group-hover:bg-orange group-hover:text-black transition-colors">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-text group-hover:text-orange transition-colors">
            {title}
          </span>
          <ShortcutHint keys={shortcut} size="md" variant="prominent" />
        </div>
        {description && (
          <p className="text-sm text-text-muted mt-1">{description}</p>
        )}
      </div>
    </button>
  );
}

// =============================================================================
// EXPORT DEFAULT
// =============================================================================

export default ShortcutHint;
