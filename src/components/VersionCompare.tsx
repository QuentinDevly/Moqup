"use client";

import { useState, useRef, useEffect } from "react";
import type { FileVersion } from "@/types/database";

interface VersionCompareProps {
  versions: FileVersion[];
  onClose: () => void;
}

type CompareMode = "side-by-side" | "slider" | "overlay";

export default function VersionCompare({ versions, onClose }: VersionCompareProps) {
  const [leftVersion, setLeftVersion] = useState<FileVersion | null>(
    versions.length > 1 ? versions[versions.length - 1] : null
  );
  const [rightVersion, setRightVersion] = useState<FileVersion | null>(
    versions.length > 0 ? versions[0] : null
  );
  const [compareMode, setCompareMode] = useState<CompareMode>("slider");
  const [sliderPosition, setSliderPosition] = useState(50);
  const [overlayOpacity, setOverlayOpacity] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Trier les versions par numero
  const sortedVersions = [...versions].sort(
    (a, b) => b.version_number - a.version_number
  );

  const handleMouseDown = () => {
    setIsDragging(true);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = (x / rect.width) * 100;
    setSliderPosition(Math.min(100, Math.max(0, percentage)));
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener("mouseup", handleMouseUp);
      return () => document.removeEventListener("mouseup", handleMouseUp);
    }
  }, [isDragging]);

  if (versions.length < 2) {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="card p-8 max-w-md text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange/20 flex items-center justify-center mx-auto mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
              <rect x="9" y="3" width="6" height="4" rx="1" stroke="var(--orange)" strokeWidth="2"/>
            </svg>
          </div>
          <h3 className="text-subtitle mb-2">Comparaison impossible</h3>
          <p className="text-text-muted mb-6">
            Il faut au moins 2 versions pour comparer.
          </p>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-orange text-black font-medium rounded-lg hover:bg-orange-hover transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex flex-col z-50">
      {/* Header */}
      <header className="border-b border-border bg-bg-card/90 backdrop-blur-xl shrink-0">
        <div className="px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-xl hover:bg-bg-subtle flex items-center justify-center transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </button>
            <h1 className="font-semibold text-lg">Comparaison de versions</h1>
          </div>

          {/* Mode toggle */}
          <div className="flex items-center gap-2 bg-bg-subtle rounded-xl p-1">
            <button
              onClick={() => setCompareMode("side-by-side")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                compareMode === "side-by-side"
                  ? "bg-orange text-black"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Cote a cote
            </button>
            <button
              onClick={() => setCompareMode("slider")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                compareMode === "slider"
                  ? "bg-orange text-black"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Slider
            </button>
            <button
              onClick={() => setCompareMode("overlay")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                compareMode === "overlay"
                  ? "bg-orange text-black"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Superposition
            </button>
          </div>
        </div>
      </header>

      {/* Version selectors */}
      <div className="border-b border-border bg-bg-card/50 px-6 py-3 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-sm text-text-muted">Ancienne:</span>
          <select
            value={leftVersion?.id || ""}
            onChange={(e) => {
              const v = versions.find((v) => v.id === e.target.value);
              setLeftVersion(v || null);
            }}
            className="input py-2 px-3 text-sm min-w-[200px]"
          >
            {sortedVersions.map((v) => (
              <option key={v.id} value={v.id} disabled={v.id === rightVersion?.id}>
                Version {v.version_number}
                {v.changelog ? ` - ${v.changelog.substring(0, 30)}...` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-text-muted">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-text-muted">Nouvelle:</span>
          <select
            value={rightVersion?.id || ""}
            onChange={(e) => {
              const v = versions.find((v) => v.id === e.target.value);
              setRightVersion(v || null);
            }}
            className="input py-2 px-3 text-sm min-w-[200px]"
          >
            {sortedVersions.map((v) => (
              <option key={v.id} value={v.id} disabled={v.id === leftVersion?.id}>
                Version {v.version_number}
                {v.changelog ? ` - ${v.changelog.substring(0, 30)}...` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Compare area */}
      <div className="flex-1 relative overflow-hidden p-6">
        {compareMode === "side-by-side" && (
          <div className="h-full flex gap-4">
            {/* Left image */}
            <div className="flex-1 relative rounded-xl overflow-hidden border border-border bg-bg-elevated">
              <div className="absolute top-3 left-3 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium text-orange z-10">
                v{leftVersion?.version_number}
              </div>
              {leftVersion && (
                <img
                  src={leftVersion.url}
                  alt={`Version ${leftVersion.version_number}`}
                  className="w-full h-full object-contain"
                />
              )}
            </div>

            {/* Right image */}
            <div className="flex-1 relative rounded-xl overflow-hidden border border-border bg-bg-elevated">
              <div className="absolute top-3 left-3 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium text-orange z-10">
                v{rightVersion?.version_number}
              </div>
              {rightVersion && (
                <img
                  src={rightVersion.url}
                  alt={`Version ${rightVersion.version_number}`}
                  className="w-full h-full object-contain"
                />
              )}
            </div>
          </div>
        )}

        {compareMode === "slider" && (
          <div
            ref={containerRef}
            className="h-full relative rounded-xl overflow-hidden border border-border bg-bg-elevated cursor-ew-resize select-none"
            onMouseMove={handleMouseMove}
          >
            {/* Right image (full) */}
            {rightVersion && (
              <img
                src={rightVersion.url}
                alt={`Version ${rightVersion.version_number}`}
                className="absolute inset-0 w-full h-full object-contain"
              />
            )}

            {/* Left image (clipped) */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${sliderPosition}%` }}
            >
              {leftVersion && (
                <img
                  src={leftVersion.url}
                  alt={`Version ${leftVersion.version_number}`}
                  className="absolute inset-0 w-full h-full object-contain"
                  style={{
                    width: `${containerRef.current?.offsetWidth || 100}px`,
                    maxWidth: "none",
                  }}
                />
              )}
            </div>

            {/* Slider handle */}
            <div
              className="absolute top-0 bottom-0 w-1 bg-orange cursor-ew-resize z-10"
              style={{ left: `${sliderPosition}%`, transform: "translateX(-50%)" }}
              onMouseDown={handleMouseDown}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-orange flex items-center justify-center shadow-lg">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="black">
                  <path d="M8 12h8M8 12l3-3M8 12l3 3M16 12l-3-3M16 12l-3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>

            {/* Version labels */}
            <div className="absolute top-3 left-3 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium text-orange z-10">
              v{leftVersion?.version_number}
            </div>
            <div className="absolute top-3 right-3 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium text-orange z-10">
              v{rightVersion?.version_number}
            </div>
          </div>
        )}

        {compareMode === "overlay" && (
          <div className="h-full relative rounded-xl overflow-hidden border border-border bg-bg-elevated">
            {/* Bottom image */}
            {leftVersion && (
              <img
                src={leftVersion.url}
                alt={`Version ${leftVersion.version_number}`}
                className="absolute inset-0 w-full h-full object-contain"
              />
            )}

            {/* Top image with opacity */}
            {rightVersion && (
              <img
                src={rightVersion.url}
                alt={`Version ${rightVersion.version_number}`}
                className="absolute inset-0 w-full h-full object-contain"
                style={{ opacity: overlayOpacity / 100 }}
              />
            )}

            {/* Version labels */}
            <div className="absolute top-3 left-3 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium z-10">
              <span className="text-text-muted">Dessous:</span> <span className="text-orange">v{leftVersion?.version_number}</span>
            </div>
            <div className="absolute top-3 right-3 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium z-10">
              <span className="text-text-muted">Dessus:</span> <span className="text-orange">v{rightVersion?.version_number}</span>
            </div>

            {/* Opacity slider */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-sm rounded-xl px-4 py-3 flex items-center gap-4 z-10">
              <span className="text-sm text-text-muted">Opacite:</span>
              <input
                type="range"
                min="0"
                max="100"
                value={overlayOpacity}
                onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                className="w-40 accent-orange"
              />
              <span className="text-sm text-orange font-medium w-10">{overlayOpacity}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
