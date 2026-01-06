"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import type { FileVersion, AnnotationWithReplies } from "@/types/database";

// =============================================================================
// TYPES
// =============================================================================

interface SliderViewProps {
  versionA: FileVersion | null;
  versionB: FileVersion | null;
  annotationsA?: AnnotationWithReplies[];
  annotationsB?: AnnotationWithReplies[];
  showAnnotations?: boolean;
  sliderPosition?: number;
  onSliderChange?: (position: number) => void;
  zoom?: number;
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function SliderView({
  versionA,
  versionB,
  annotationsA = [],
  annotationsB = [],
  showAnnotations = true,
  sliderPosition = 50,
  onSliderChange,
  zoom = 100,
}: SliderViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [imageLoadedA, setImageLoadedA] = useState(false);
  const [imageLoadedB, setImageLoadedB] = useState(false);
  const [hoveredAnnotation, setHoveredAnnotation] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  // Track container width for proper image sizing
  useEffect(() => {
    if (!containerRef.current) return;

    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };

    updateWidth();
    const resizeObserver = new ResizeObserver(updateWidth);
    resizeObserver.observe(containerRef.current);

    return () => resizeObserver.disconnect();
  }, []);

  // Handle mouse/touch drag for slider
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging || !containerRef.current || !onSliderChange) return;

      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percentage = Math.min(100, Math.max(0, (x / rect.width) * 100));
      onSliderChange(percentage);
    },
    [isDragging, onSliderChange]
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Handle click anywhere on the container to move slider
  const handleContainerClick = useCallback(
    (e: React.MouseEvent) => {
      if (!containerRef.current || !onSliderChange) return;
      if ((e.target as HTMLElement).closest(".slider-handle")) return;

      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percentage = Math.min(100, Math.max(0, (x / rect.width) * 100));
      onSliderChange(percentage);
    },
    [onSliderChange]
  );

  // Render annotation markers
  const renderAnnotations = (
    annotations: AnnotationWithReplies[],
    isVisible: boolean,
    prefix: string
  ) => {
    if (!showAnnotations || !isVisible) return null;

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

  return (
    <div className="h-full flex flex-col bg-bg-elevated/20 rounded-xl overflow-hidden border border-border">
      {/* Slider Container */}
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden cursor-ew-resize select-none"
        onClick={handleContainerClick}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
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

            {/* Right/After image (Version B) - Full width background */}
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{
                transform: `scale(${zoom / 100})`,
                transformOrigin: "center center",
              }}
            >
              <div className="relative">
                <img
                  src={versionB.url}
                  alt={`Version ${versionB.version_number}`}
                  className={`max-w-full max-h-[calc(100vh-300px)] object-contain rounded-lg shadow-lg transition-opacity ${
                    imageLoadedB ? "opacity-100" : "opacity-0"
                  }`}
                  onLoad={() => setImageLoadedB(true)}
                  draggable={false}
                />
                {/* Annotations for version B (visible on right side) */}
                {bothLoaded && renderAnnotations(annotationsB, true, "b")}
              </div>
            </div>

            {/* Left/Before image (Version A) - Clipped by slider */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${sliderPosition}%` }}
            >
              <div
                className="h-full flex items-center justify-center"
                style={{
                  width: `${containerWidth}px`,
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: "center center",
                }}
              >
                <div className="relative">
                  <img
                    src={versionA.url}
                    alt={`Version ${versionA.version_number}`}
                    className={`max-w-full max-h-[calc(100vh-300px)] object-contain rounded-lg shadow-lg transition-opacity ${
                      imageLoadedA ? "opacity-100" : "opacity-0"
                    }`}
                    style={{ maxWidth: "none" }}
                    onLoad={() => setImageLoadedA(true)}
                    draggable={false}
                  />
                  {/* Annotations for version A (visible on left side) */}
                  {bothLoaded && renderAnnotations(annotationsA, true, "a")}
                </div>
              </div>
            </div>

            {/* Slider line and handle */}
            {bothLoaded && (
              <>
                {/* Slider line */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-orange z-10 pointer-events-none"
                  style={{
                    left: `${sliderPosition}%`,
                    transform: "translateX(-50%)",
                    boxShadow: "0 0 10px rgba(255, 102, 0, 0.5)",
                  }}
                />

                {/* Slider handle */}
                <div
                  className="slider-handle absolute top-1/2 z-20 cursor-ew-resize"
                  style={{
                    left: `${sliderPosition}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                  onPointerDown={handlePointerDown}
                >
                  <div
                    className={`w-12 h-12 rounded-full bg-orange flex items-center justify-center shadow-lg transition-transform ${
                      isDragging ? "scale-110" : "hover:scale-105"
                    }`}
                    style={{
                      boxShadow: isDragging
                        ? "0 0 20px rgba(255, 102, 0, 0.6)"
                        : "0 4px 15px rgba(255, 102, 0, 0.4)",
                    }}
                  >
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="text-black"
                    >
                      <path
                        d="M8 12h8M8 12l3-3M8 12l3 3M16 12l-3-3M16 12l-3 3"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </div>
              </>
            )}

            {/* Version labels */}
            {bothLoaded && (
              <>
                <div className="absolute top-4 left-4 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium text-orange z-10">
                  v{versionA.version_number}
                </div>
                <div className="absolute top-4 right-4 px-3 py-1.5 bg-black/70 backdrop-blur-sm rounded-lg text-sm font-medium text-orange z-10">
                  v{versionB.version_number}
                </div>
              </>
            )}
          </>
        ) : (
          // Empty state
          <div className="h-full flex items-center justify-center">
            <div className="text-center text-text-muted">
              <svg
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                className="mx-auto mb-4 opacity-50"
              >
                <path
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <rect
                  x="9"
                  y="3"
                  width="6"
                  height="4"
                  rx="1"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
              <p className="text-lg font-medium mb-1">Mode Slider</p>
              <p className="text-sm">
                Selectionnez deux versions pour comparer
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Position indicator */}
      {versionA && versionB && bothLoaded && (
        <div className="px-4 py-2 bg-bg-card/50 border-t border-border">
          <div className="flex items-center justify-center gap-4">
            <span className="text-xs text-text-muted">
              Position: <span className="text-orange font-medium">{Math.round(sliderPosition)}%</span>
            </span>
            <div className="flex-1 max-w-xs">
              <input
                type="range"
                min="0"
                max="100"
                value={sliderPosition}
                onChange={(e) => onSliderChange?.(Number(e.target.value))}
                className="w-full h-1 bg-bg-subtle rounded-full appearance-none cursor-pointer accent-orange"
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <button
                onClick={() => onSliderChange?.(0)}
                className="px-2 py-1 rounded hover:bg-bg-subtle transition-colors"
              >
                0%
              </button>
              <button
                onClick={() => onSliderChange?.(50)}
                className="px-2 py-1 rounded hover:bg-bg-subtle transition-colors"
              >
                50%
              </button>
              <button
                onClick={() => onSliderChange?.(100)}
                className="px-2 py-1 rounded hover:bg-bg-subtle transition-colors"
              >
                100%
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
