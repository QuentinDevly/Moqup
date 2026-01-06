"use client";

import { useState, useRef, useCallback } from "react";
import type { FileVersion, AnnotationWithReplies } from "@/types/database";

// =============================================================================
// TYPES
// =============================================================================

interface OnionSkinViewProps {
  versionA: FileVersion | null;
  versionB: FileVersion | null;
  annotationsA?: AnnotationWithReplies[];
  annotationsB?: AnnotationWithReplies[];
  showAnnotations?: boolean;
  opacity?: number;
  onOpacityChange?: (opacity: number) => void;
  activeLayer?: "A" | "B";
  onActiveLayerChange?: (layer: "A" | "B") => void;
  zoom?: number;
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function OnionSkinView({
  versionA,
  versionB,
  annotationsA = [],
  annotationsB = [],
  showAnnotations = true,
  opacity = 50,
  onOpacityChange,
  activeLayer = "B",
  onActiveLayerChange,
  zoom = 100,
}: OnionSkinViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [imageLoadedA, setImageLoadedA] = useState(false);
  const [imageLoadedB, setImageLoadedB] = useState(false);
  const [hoveredAnnotation, setHoveredAnnotation] = useState<string | null>(null);

  const handleToggleLayer = useCallback(() => {
    onActiveLayerChange?.(activeLayer === "A" ? "B" : "A");
  }, [activeLayer, onActiveLayerChange]);

  // Render annotation markers
  const renderAnnotations = (
    annotations: AnnotationWithReplies[],
    prefix: string
  ) => {
    if (!showAnnotations) return null;

    return annotations.map((annotation, index) => (
      <div
        key={`${prefix}-${annotation.id}`}
        className={`absolute w-6 h-6 -ml-3 -mt-3 rounded-full flex items-center justify-center text-[10px] font-bold cursor-pointer transition-all ${
          hoveredAnnotation === annotation.id
            ? "scale-125 bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.5)] z-20"
            : annotation.resolved
              ? "bg-success/70"
              : "bg-orange shadow-[0_2px_10px_rgba(255,102,0,0.4)]"
        }`}
        style={{
          left: `${annotation.x_percent}%`,
          top: `${annotation.y_percent}%`,
        }}
        onMouseEnter={() => setHoveredAnnotation(annotation.id)}
        onMouseLeave={() => setHoveredAnnotation(null)}
      >
        <span className="text-black">{index + 1}</span>

        {/* Tooltip */}
        {hoveredAnnotation === annotation.id && (
          <div className="absolute left-8 top-0 bg-bg-card border border-border rounded-lg p-3 min-w-[180px] text-left z-30 shadow-xl pointer-events-none">
            <p className="text-xs font-semibold text-orange mb-1">
              {annotation.author_name}
            </p>
            <p className="text-xs text-text-secondary line-clamp-2">
              {annotation.comment}
            </p>
          </div>
        )}
      </div>
    ));
  };

  const bothLoaded = imageLoadedA && imageLoadedB;

  // The bottom layer is always the non-active one
  const bottomVersion = activeLayer === "B" ? versionA : versionB;
  const topVersion = activeLayer === "B" ? versionB : versionA;
  const bottomAnnotations = activeLayer === "B" ? annotationsA : annotationsB;
  const topAnnotations = activeLayer === "B" ? annotationsB : annotationsA;

  return (
    <div className="h-full flex flex-col bg-bg-elevated/20 rounded-xl overflow-hidden border border-border">
      {/* Main comparison area */}
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden flex items-center justify-center"
      >
        {versionA && versionB ? (
          <>
            {/* Loading overlay */}
            {(!imageLoadedA || !imageLoadedB) && (
              <div className="absolute inset-0 flex items-center justify-center bg-bg-elevated z-30">
                <div className="text-center">
                  <div className="w-10 h-10 border-2 border-orange border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-sm text-text-muted">Chargement des images...</p>
                </div>
              </div>
            )}

            {/* Image container */}
            <div
              className="relative"
              style={{
                transform: `scale(${zoom / 100})`,
                transformOrigin: "center center",
              }}
            >
              {/* Bottom layer (full opacity) */}
              <div className="relative">
                <img
                  src={bottomVersion?.url}
                  alt={`Version ${bottomVersion?.version_number}`}
                  className={`max-w-full max-h-[calc(100vh-350px)] object-contain rounded-lg shadow-lg transition-opacity ${
                    (activeLayer === "B" ? imageLoadedA : imageLoadedB) ? "opacity-100" : "opacity-0"
                  }`}
                  onLoad={() => activeLayer === "B" ? setImageLoadedA(true) : setImageLoadedB(true)}
                  draggable={false}
                />
                {/* Annotations for bottom layer */}
                {bothLoaded && opacity < 100 && renderAnnotations(bottomAnnotations, "bottom")}
              </div>

              {/* Top layer (with opacity) */}
              <div
                className="absolute inset-0 transition-opacity duration-200"
                style={{ opacity: opacity / 100 }}
              >
                <img
                  src={topVersion?.url}
                  alt={`Version ${topVersion?.version_number}`}
                  className={`max-w-full max-h-[calc(100vh-350px)] object-contain rounded-lg shadow-lg transition-opacity ${
                    (activeLayer === "B" ? imageLoadedB : imageLoadedA) ? "opacity-100" : "opacity-0"
                  }`}
                  onLoad={() => activeLayer === "B" ? setImageLoadedB(true) : setImageLoadedA(true)}
                  draggable={false}
                />
                {/* Annotations for top layer */}
                {bothLoaded && opacity > 0 && renderAnnotations(topAnnotations, "top")}
              </div>
            </div>

            {/* Layer labels */}
            {bothLoaded && (
              <>
                <div className="absolute top-4 left-4 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium z-10">
                  <span className="text-text-muted">Dessous:</span>{" "}
                  <span className="text-orange">v{bottomVersion?.version_number}</span>
                </div>
                <div className="absolute top-4 right-4 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium z-10">
                  <span className="text-text-muted">Dessus:</span>{" "}
                  <span className="text-orange">v{topVersion?.version_number}</span>
                </div>
              </>
            )}
          </>
        ) : (
          // Empty state
          <div className="text-center text-text-muted">
            <svg
              width="64"
              height="64"
              viewBox="0 0 24 24"
              fill="none"
              className="mx-auto mb-4 opacity-50"
            >
              <rect
                x="3"
                y="3"
                width="18"
                height="18"
                rx="2"
                stroke="currentColor"
                strokeWidth="2"
              />
              <rect
                x="7"
                y="7"
                width="10"
                height="10"
                rx="1"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="2 2"
              />
            </svg>
            <p className="text-lg font-medium mb-1">Mode Superposition</p>
            <p className="text-sm">
              Selectionnez deux versions pour comparer
            </p>
          </div>
        )}
      </div>

      {/* Controls */}
      {versionA && versionB && bothLoaded && (
        <div className="px-6 py-4 bg-bg-card/50 border-t border-border">
          <div className="flex items-center justify-between gap-6">
            {/* Layer toggle */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-text-muted">Couche active:</span>
              <div className="flex items-center gap-1 bg-bg-subtle rounded-lg p-1">
                <button
                  onClick={() => onActiveLayerChange?.("A")}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                    activeLayer === "A"
                      ? "bg-orange text-black"
                      : "text-text-muted hover:text-text"
                  }`}
                >
                  v{versionA.version_number}
                </button>
                <button
                  onClick={() => onActiveLayerChange?.("B")}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                    activeLayer === "B"
                      ? "bg-orange text-black"
                      : "text-text-muted hover:text-text"
                  }`}
                >
                  v{versionB.version_number}
                </button>
              </div>
              <button
                onClick={handleToggleLayer}
                className="p-1.5 rounded-lg hover:bg-bg-subtle transition-colors"
                title="Echanger (T)"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="text-text-muted"
                >
                  <path
                    d="M7 16l-4-4m0 0l4-4m-4 4h18M17 8l4 4m0 0l-4 4m4-4H3"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {/* Opacity slider */}
            <div className="flex-1 flex items-center gap-4">
              <span className="text-xs text-text-muted">Opacite:</span>
              <div className="flex-1 max-w-md flex items-center gap-3">
                <button
                  onClick={() => onOpacityChange?.(0)}
                  className="text-xs text-text-muted hover:text-orange transition-colors px-2 py-1 rounded hover:bg-bg-subtle"
                >
                  0%
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={opacity}
                  onChange={(e) => onOpacityChange?.(Number(e.target.value))}
                  className="flex-1 h-2 bg-bg-subtle rounded-full appearance-none cursor-pointer accent-orange"
                />
                <button
                  onClick={() => onOpacityChange?.(100)}
                  className="text-xs text-text-muted hover:text-orange transition-colors px-2 py-1 rounded hover:bg-bg-subtle"
                >
                  100%
                </button>
              </div>
              <span className="text-sm text-orange font-medium min-w-[3rem] text-right">
                {opacity}%
              </span>
            </div>

            {/* Quick presets */}
            <div className="flex items-center gap-1">
              {[0, 25, 50, 75, 100].map((preset) => (
                <button
                  key={preset}
                  onClick={() => onOpacityChange?.(preset)}
                  className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                    opacity === preset
                      ? "bg-orange text-black"
                      : "bg-bg-subtle text-text-muted hover:text-text hover:bg-bg-elevated"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Keyboard hint */}
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-center gap-4 text-xs text-text-muted">
            <span>
              <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-[10px]">T</kbd> pour echanger les couches
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-[10px]">+</kbd>
              <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-[10px] ml-0.5">-</kbd> pour ajuster l&apos;opacite
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
