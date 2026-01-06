"use client";

import { useState, useRef, useEffect } from "react";
import { useTheme, type Theme } from "@/hooks/useTheme";

interface ThemeOption {
  value: Theme;
  label: string;
  icon: React.ReactNode;
}

const themeOptions: ThemeOption[] = [
  {
    value: "light",
    label: "Clair",
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="8" cy="8" r="3" />
        <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41" />
      </svg>
    ),
  },
  {
    value: "dark",
    label: "Sombre",
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 10.5A6.5 6.5 0 0 1 5.5 2c0-.5.05-1 .15-1.5A7 7 0 1 0 14 10.5z" />
      </svg>
    ),
  },
  {
    value: "system",
    label: "Systeme",
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2" y="3" width="12" height="9" rx="1" />
        <path d="M5 15h6M8 12v3" />
      </svg>
    ),
  },
];

function SunIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="transition-transform duration-300"
    >
      <circle cx="9" cy="9" r="3.5" />
      <path d="M9 1.5v2M9 14.5v2M1.5 9h2M14.5 9h2M3.4 3.4l1.4 1.4M13.2 13.2l1.4 1.4M3.4 14.6l1.4-1.4M13.2 4.8l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="transition-transform duration-300"
    >
      <path d="M15.5 11.5a7.5 7.5 0 0 1-9-9 7.5 7.5 0 1 0 9 9z" />
    </svg>
  );
}

interface ThemeToggleProps {
  /** Show as a simple button that cycles through themes */
  simple?: boolean;
  /** Custom class name */
  className?: string;
}

export function ThemeToggle({ simple = false, className = "" }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme, isDark } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close menu on escape key
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  }, [isOpen]);

  // Simple toggle button mode
  if (simple) {
    return (
      <button
        onClick={() => setTheme(isDark ? "light" : "dark")}
        className={`btn btn-ghost p-2 ${className}`}
        aria-label={isDark ? "Passer au mode clair" : "Passer au mode sombre"}
        title={isDark ? "Mode clair" : "Mode sombre"}
      >
        <div className="relative w-[18px] h-[18px]">
          <div
            className={`absolute inset-0 transition-all duration-300 ${
              isDark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
            }`}
          >
            <SunIcon />
          </div>
          <div
            className={`absolute inset-0 transition-all duration-300 ${
              isDark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
            }`}
          >
            <MoonIcon />
          </div>
        </div>
      </button>
    );
  }

  // Dropdown menu mode
  return (
    <div className={`relative ${className}`} ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn btn-ghost p-2 relative"
        aria-label="Changer le theme"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <div className="relative w-[18px] h-[18px]">
          <div
            className={`absolute inset-0 transition-all duration-300 ${
              isDark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
            }`}
          >
            <SunIcon />
          </div>
          <div
            className={`absolute inset-0 transition-all duration-300 ${
              isDark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
            }`}
          >
            <MoonIcon />
          </div>
        </div>
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-44 py-1.5 bg-bg-card border border-border rounded-xl shadow-lg animate-in fade-in slide-in-from-top-2 duration-200 z-50"
          role="menu"
          aria-orientation="vertical"
        >
          <div className="px-3 py-2 border-b border-border mb-1.5">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
              Theme
            </p>
          </div>
          {themeOptions.map((option) => {
            const isSelected = theme === option.value;
            return (
              <button
                key={option.value}
                onClick={() => {
                  setTheme(option.value);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${
                  isSelected
                    ? "text-orange bg-orange-subtle"
                    : "text-text-secondary hover:text-text hover:bg-bg-subtle"
                }`}
                role="menuitem"
              >
                <span
                  className={`flex-shrink-0 ${
                    isSelected ? "text-orange" : "text-text-muted"
                  }`}
                >
                  {option.icon}
                </span>
                <span className="flex-1 text-left">{option.label}</span>
                {isSelected && (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="flex-shrink-0 text-orange"
                  >
                    <path d="M11.5 4L5.5 10 2.5 7" />
                  </svg>
                )}
              </button>
            );
          })}

          {/* Current status indicator */}
          <div className="px-3 py-2 mt-1.5 border-t border-border">
            <p className="text-xs text-text-muted">
              Actuellement:{" "}
              <span className="font-medium text-text-secondary">
                {resolvedTheme === "dark" ? "Sombre" : "Clair"}
              </span>
              {theme === "system" && (
                <span className="text-text-muted"> (systeme)</span>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// Compact version for mobile or tight spaces
export function ThemeToggleCompact({ className = "" }: { className?: string }) {
  const { isDark, setTheme } = useTheme();

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`relative w-12 h-7 rounded-full transition-colors duration-300 ${
        isDark ? "bg-bg-subtle" : "bg-orange-subtle"
      } ${className}`}
      aria-label={isDark ? "Passer au mode clair" : "Passer au mode sombre"}
    >
      <div
        className={`absolute top-1 w-5 h-5 rounded-full transition-all duration-300 flex items-center justify-center ${
          isDark
            ? "left-6 bg-bg-card text-text"
            : "left-1 bg-orange text-white"
        }`}
      >
        {isDark ? (
          <MoonIcon />
        ) : (
          <SunIcon />
        )}
      </div>
    </button>
  );
}

export default ThemeToggle;
