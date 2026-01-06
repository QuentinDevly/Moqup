"use client";

import { useState, useRef, useEffect } from "react";
import { GOOGLE_FONTS, type GoogleFont } from "@/lib/branding-client";

interface FontSelectorProps {
  value: string;
  onChange: (font: string) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  category?: "all" | "sans-serif" | "serif" | "monospace";
}

export default function FontSelector({
  value,
  onChange,
  label,
  description,
  disabled = false,
  category = "all",
}: FontSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Filter fonts by category and search
  const filteredFonts = GOOGLE_FONTS.filter((font) => {
    const matchesCategory = category === "all" || font.category === category;
    const matchesSearch =
      !search || font.name.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Focus search when opening
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  // Load font preview
  const loadFont = (fontName: string) => {
    const link = document.querySelector(`link[data-font="${fontName}"]`);
    if (!link) {
      const newLink = document.createElement("link");
      newLink.rel = "stylesheet";
      newLink.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontName)}:wght@400;600&display=swap`;
      newLink.setAttribute("data-font", fontName);
      document.head.appendChild(newLink);
    }
  };

  // Load current font
  useEffect(() => {
    loadFont(value);
  }, [value]);

  const handleSelect = (font: GoogleFont) => {
    onChange(font.value);
    setIsOpen(false);
    setSearch("");
  };

  const currentFont = GOOGLE_FONTS.find((f) => f.value === value) || {
    name: value,
    value,
    category: "sans-serif" as const,
  };

  return (
    <div ref={containerRef} className="relative">
      {label && <label className="label">{label}</label>}
      {description && (
        <p className="text-text-muted text-xs mb-2">{description}</p>
      )}

      {/* Trigger button */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className="w-full input flex items-center justify-between gap-3 text-left disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span
          className="font-semibold text-lg"
          style={{ fontFamily: `"${value}", system-ui, sans-serif` }}
        >
          {currentFont.name}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-muted capitalize">
            {currentFont.category}
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
          >
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </button>

      {/* Dropdown */}
      {isOpen && !disabled && (
        <div className="absolute z-50 top-full left-0 mt-2 w-full bg-bg-card border border-border rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Search */}
          <div className="p-3 border-b border-border">
            <div className="relative">
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une police..."
                className="input pl-9"
              />
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              >
                <circle cx="7" cy="7" r="5" />
                <path d="M11 11l3 3" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Font list */}
          <div className="max-h-64 overflow-y-auto">
            {filteredFonts.length === 0 ? (
              <p className="text-text-muted text-sm p-4 text-center">
                Aucune police trouvee
              </p>
            ) : (
              filteredFonts.map((font) => {
                // Load font on render for preview
                loadFont(font.value);

                return (
                  <button
                    key={font.value}
                    type="button"
                    onClick={() => handleSelect(font)}
                    onMouseEnter={() => loadFont(font.value)}
                    className={`
                      w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors
                      ${value === font.value ? "bg-orange/10" : "hover:bg-bg-subtle"}
                    `}
                  >
                    <span
                      className="font-semibold text-lg"
                      style={{ fontFamily: `"${font.value}", system-ui, sans-serif` }}
                    >
                      {font.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-muted capitalize">
                        {font.category}
                      </span>
                      {value === font.value && (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="var(--orange)"
                          strokeWidth="2"
                        >
                          <path
                            d="M3 8l3.5 3.5L13 5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Category filter */}
          {category === "all" && (
            <div className="p-3 border-t border-border flex gap-2">
              {(["all", "sans-serif", "serif", "monospace"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSearch(`category:${cat}`)}
                  className={`
                    text-xs px-3 py-1.5 rounded-full transition-colors capitalize
                    ${cat === "all" ? "bg-bg-subtle text-text" : "text-text-muted hover:bg-bg-subtle"}
                  `}
                >
                  {cat === "all" ? "Toutes" : cat}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Preview */}
      <div
        className="mt-3 p-4 rounded-xl bg-bg-subtle border border-border"
        style={{ fontFamily: `"${value}", system-ui, sans-serif` }}
      >
        <p className="text-lg font-semibold mb-1">Apercu de la police</p>
        <p className="text-text-secondary">
          Le vif zephyr jubile sur les kumquats du clown gracieux.
        </p>
        <p className="text-sm text-text-muted mt-2">
          ABCDEFGHIJKLMNOPQRSTUVWXYZ<br />
          abcdefghijklmnopqrstuvwxyz<br />
          0123456789
        </p>
      </div>
    </div>
  );
}
