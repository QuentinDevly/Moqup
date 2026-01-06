"use client";

import { useState, useRef, useEffect } from "react";
import { ZOOM_PRESETS, formatZoomPercent } from "./types";

interface ZoomControlsProps {
  scale: number;
  minScale: number;
  maxScale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomSet: (scale: number) => void;
  onZoomFit: () => void;
  onZoomReset: () => void;
  compact?: boolean;
  className?: string;
}

export default function ZoomControls({
  scale,
  minScale,
  maxScale,
  onZoomIn,
  onZoomOut,
  onZoomSet,
  onZoomFit,
  onZoomReset,
  compact = false,
  className = "",
}: ZoomControlsProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [sliderValue, setSliderValue] = useState(scale * 100);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Update slider when scale changes
  useEffect(() => {
    setSliderValue(scale * 100);
  }, [scale]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    setSliderValue(value);
    onZoomSet(value / 100);
  };

  const currentPercent = Math.round(scale * 100);

  if (compact) {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        <button
          onClick={onZoomOut}
          disabled={scale <= minScale}
          className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="Zoom arriere (-)"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35M8 11h6" />
          </svg>
        </button>

        <span className="text-xs font-medium min-w-[40px] text-center">
          {formatZoomPercent(scale)}
        </span>

        <button
          onClick={onZoomIn}
          disabled={scale >= maxScale}
          className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="Zoom avant (+)"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`} ref={dropdownRef}>
      {/* Zoom out button */}
      <button
        onClick={onZoomOut}
        disabled={scale <= minScale}
        className="p-2 rounded-lg hover:bg-bg-subtle disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-text-muted hover:text-text"
        title="Zoom arriere (-)"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35M8 11h6" />
        </svg>
      </button>

      {/* Zoom slider + percentage display */}
      <div className="relative">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-bg-subtle hover:bg-bg-elevated transition-colors min-w-[100px] justify-center"
        >
          <span className="text-sm font-medium text-text">{formatZoomPercent(scale)}</span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`transition-transform ${showDropdown ? "rotate-180" : ""}`}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>

        {/* Dropdown */}
        {showDropdown && (
          <div className="absolute top-full left-0 mt-2 bg-bg-card border border-border rounded-xl shadow-xl py-2 min-w-[180px] z-50">
            {/* Slider */}
            <div className="px-4 py-2 border-b border-border">
              <input
                type="range"
                min={minScale * 100}
                max={maxScale * 100}
                value={sliderValue}
                onChange={handleSliderChange}
                className="w-full h-1.5 bg-bg-subtle rounded-full appearance-none cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:w-4
                  [&::-webkit-slider-thumb]:h-4
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-orange
                  [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-webkit-slider-thumb]:shadow-md
                  [&::-webkit-slider-thumb]:transition-transform
                  [&::-webkit-slider-thumb]:hover:scale-110"
              />
              <div className="flex justify-between text-xs text-text-muted mt-1">
                <span>{minScale * 100}%</span>
                <span>{maxScale * 100}%</span>
              </div>
            </div>

            {/* Preset buttons */}
            <div className="py-1">
              {ZOOM_PRESETS.map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    onZoomSet(preset / 100);
                    setShowDropdown(false);
                  }}
                  className={`w-full px-4 py-2 text-sm text-left hover:bg-bg-subtle transition-colors ${
                    currentPercent === preset ? "text-orange font-medium" : "text-text"
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>

            {/* Quick actions */}
            <div className="border-t border-border pt-1 mt-1">
              <button
                onClick={() => {
                  onZoomFit();
                  setShowDropdown(false);
                }}
                className="w-full px-4 py-2 text-sm text-left hover:bg-bg-subtle transition-colors text-text flex items-center gap-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M9 9h6v6H9z" />
                </svg>
                Adapter a l'ecran
              </button>
              <button
                onClick={() => {
                  onZoomReset();
                  setShowDropdown(false);
                }}
                className="w-full px-4 py-2 text-sm text-left hover:bg-bg-subtle transition-colors text-text flex items-center gap-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 4v6h6M23 20v-6h-6" />
                  <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15" />
                </svg>
                Taille reelle (100%)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Zoom in button */}
      <button
        onClick={onZoomIn}
        disabled={scale >= maxScale}
        className="p-2 rounded-lg hover:bg-bg-subtle disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-text-muted hover:text-text"
        title="Zoom avant (+)"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
        </svg>
      </button>

      {/* Fit to screen button */}
      <button
        onClick={onZoomFit}
        className="p-2 rounded-lg hover:bg-bg-subtle transition-colors text-text-muted hover:text-text"
        title="Adapter a l'ecran (F)"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
        </svg>
      </button>
    </div>
  );
}
