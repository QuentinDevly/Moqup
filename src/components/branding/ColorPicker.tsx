"use client";

import { useState, useRef, useEffect } from "react";
import { isValidColor, getContrastColor } from "@/lib/branding-client";

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  presetColors?: string[];
}

// Default preset colors
const DEFAULT_PRESETS = [
  "#ff6600", // Moqup orange
  "#ef4444", // Red
  "#f59e0b", // Amber
  "#10b981", // Emerald
  "#06b6d4", // Cyan
  "#3b82f6", // Blue
  "#6366f1", // Indigo
  "#8b5cf6", // Violet
  "#ec4899", // Pink
  "#1a1a1a", // Black
  "#374151", // Gray
  "#ffffff", // White
];

export default function ColorPicker({
  value,
  onChange,
  label,
  description,
  disabled = false,
  presetColors = DEFAULT_PRESETS,
}: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Update input when value prop changes
  useEffect(() => {
    setInputValue(value);
  }, [value]);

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    // Only update parent if valid color
    if (isValidColor(newValue)) {
      onChange(newValue);
    }
  };

  const handlePresetClick = (color: string) => {
    setInputValue(color);
    onChange(color);
    setIsOpen(false);
  };

  const handleNativePickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    onChange(newValue);
  };

  const textColor = getContrastColor(value);

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="label">{label}</label>
      )}
      {description && (
        <p className="text-text-muted text-xs mb-2">{description}</p>
      )}

      <div className="flex items-center gap-3">
        {/* Color preview button */}
        <button
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className="w-12 h-12 rounded-xl border-2 border-border transition-all hover:border-border-light hover:scale-105 focus:outline-none focus:ring-2 focus:ring-orange/50 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: value }}
          aria-label="Choisir une couleur"
        >
          <span className="sr-only">Couleur actuelle: {value}</span>
        </button>

        {/* Hex input */}
        <div className="flex-1 relative">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            disabled={disabled}
            className="input font-mono uppercase pr-12"
            placeholder="#ff6600"
            maxLength={7}
          />
          {/* Native color picker trigger */}
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            <input
              type="color"
              value={value}
              onChange={handleNativePickerChange}
              disabled={disabled}
              className="w-8 h-8 cursor-pointer rounded border-0 bg-transparent"
              style={{ padding: 0 }}
            />
          </div>
        </div>
      </div>

      {/* Dropdown with presets */}
      {isOpen && !disabled && (
        <div className="absolute z-50 top-full left-0 mt-2 w-full bg-bg-card border border-border rounded-xl shadow-xl p-4 animate-in fade-in slide-in-from-top-2 duration-200">
          <p className="text-xs text-text-muted mb-3">Couleurs predefinies</p>
          <div className="grid grid-cols-6 gap-2">
            {presetColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => handlePresetClick(color)}
                className={`
                  w-10 h-10 rounded-lg border-2 transition-all hover:scale-110
                  ${value === color ? "ring-2 ring-orange ring-offset-2 ring-offset-bg-card" : "border-transparent hover:border-border"}
                `}
                style={{ backgroundColor: color }}
                title={color}
              >
                {value === color && (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="mx-auto"
                    style={{ color: getContrastColor(color) }}
                  >
                    <path
                      d="M3 8l3.5 3.5L13 5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            ))}
          </div>

          {/* Color preview with contrast info */}
          <div className="mt-4 p-3 rounded-lg" style={{ backgroundColor: value }}>
            <p className="text-sm font-medium" style={{ color: textColor }}>
              Apercu du texte
            </p>
            <p className="text-xs opacity-80" style={{ color: textColor }}>
              Cette couleur sera utilisee comme accent
            </p>
          </div>
        </div>
      )}

      {/* Validation error */}
      {inputValue && !isValidColor(inputValue) && (
        <p className="text-error text-xs mt-1">
          Format invalide. Utilisez le format hexadecimal (#RRGGBB)
        </p>
      )}
    </div>
  );
}
