"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import type { FileVersion, AnnotationWithReplies } from "@/types/database";

// =============================================================================
// TYPES
// =============================================================================

interface SideBySideViewProps {
  versionA: FileVersion | null;
  versionB: FileVersion | null;
  annotationsA?: AnnotationWithReplies[];
  annotationsB?: AnnotationWithReplies[];
  showAnnotations?: boolean;
  syncScroll?: boolean;
  syncZoom?: boolean;
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
}

interface ScrollState {
  scrollTop: number;
  scrollLeft: number;
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function SideBySideView({
  versionA,
  versionB,
  annotationsA = [],
  annotationsB = [],
  showAnnotations = true,
  syncScroll = true,
  syncZoom = true,
  zoom = 100,
  onZoomChange,
}: SideBySideViewProps) {
  const containerARef = useRef<HTMLDivElement>(null);
  const containerBRef = useRef<HTMLDivElement>(null);
  const [isScrollingA, setIsScrollingA] = useState(false);
  const [isScrollingB, setIsScrollingB] = useState(false);
  const [hoveredAnnotation, setHoveredAnnotation] = useState<string | null>(null);
  const [imageLoadedA, setImageLoadedA] = useState(false);
  const [imageLoadedB, setImageLoadedB] = useState(false);

  // Sync scroll between panels
  const handleScrollA = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!syncScroll || isScrollingB) return;
      setIsScrollingA(true);

      const { scrollTop, scrollLeft } = e.currentTarget;
      if (containerBRef.current) {
        containerBRef.current.scrollTop = scrollTop;
        containerBRef.current.scrollLeft = scrollLeft;
      }

      setTimeout(() => setIsScrollingA(false), 50);
    },
    [syncScroll, isScrollingB]
  );

  const handleScrollB = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!syncScroll || isScrollingA) return;
      setIsScrollingB(true);

      const { scrollTop, scrollLeft } = e.currentTarget;
      if (containerARef.current) {
        containerARef.current.scrollTop = scrollTop;
        containerARef.current.scrollLeft = scrollLeft;
      }

      setTimeout(() => setIsScrollingB(false), 50);
    },
    [syncScroll, isScrollingA]
  );

  // Handle wheel zoom
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      if (!syncZoom || !e.ctrlKey || !onZoomChange) return;
      e.preventDefault();

      const delta = e.deltaY > 0 ? -10 : 10;
      const newZoom = Math.min(400, Math.max(25, zoom + delta));
      onZoomChange(newZoom);
    },
    [syncZoom, zoom, onZoomChange]
  );

  useEffect(() => {
    const containerA = containerARef.current;
    const containerB = containerBRef.current;

    if (containerA) {
      containerA.addEventListener("wheel", handleWheel, { passive: false });
    }
    if (containerB) {
      containerB.addEventListener("wheel", handleWheel, { passive: false });
    }

    return () => {
      if (containerA) {
        containerA.removeEventListener("wheel", handleWheel);
      }
      if (containerB) {
        containerB.removeEventListener("wheel", handleWheel);
      }
    };
  }, [handleWheel]);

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
            {annotation.resolved && (
              <span className="inline-flex items-center gap-1 mt-2 text-[10px] text-success">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 13l4 4L19 7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Resolu
              </span>
            )}
          </div>
        )}
      </div>
    ));
  };

  // Render single panel
  const renderPanel = (
    version: FileVersion | null,
    annotations: AnnotationWithReplies[],
    label: string,
    containerRef: React.RefObject<HTMLDivElement | null>,
    onScroll: (e: React.UIEvent<HTMLDivElement>) => void,
    imageLoaded: boolean,
    setImageLoaded: (loaded: boolean) => void,
    prefix: string
  ) => (
    <div className="flex-1 flex flex-col min-w-0">
      {/* Panel header */}
      <div className="px-4 py-2 bg-bg-elevated/50 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-orange">
            v{version?.version_number || "-"}
          </span>
          <span className="text-xs text-text-muted">{label}</span>
        </div>
        {annotations.length > 0 && showAnnotations && (
          <span className="text-xs bg-orange/20 text-orange px-2 py-0.5 rounded-full">
            {annotations.length} annotation{annotations.length > 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Panel content */}
      <div
        ref={containerRef}
        onScroll={onScroll}
        className="flex-1 overflow-auto bg-bg-elevated/30"
      >
        {version ? (
          <div
            className="relative min-h-full flex items-center justify-center p-4"
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: "center center",
            }}
          >
            <div className="relative">
              {/* Loading state */}
              {!imageLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-bg-elevated rounded-xl">
                  <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
                </div>
              )}

              {/* Image */}
              <img
                src={version.url}
                alt={`Version ${version.version_number}`}
                className={`max-w-full rounded-lg shadow-lg transition-opacity ${
                  imageLoaded ? "opacity-100" : "opacity-0"
                }`}
                onLoad={() => setImageLoaded(true)}
                draggable={false}
              />

              {/* Annotations */}
              {imageLoaded && renderAnnotations(annotations, prefix)}
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center text-text-muted">
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                className="mx-auto mb-3 opacity-50"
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
                <circle
                  cx="8.5"
                  cy="8.5"
                  r="1.5"
                  fill="currentColor"
                />
                <path
                  d="M21 15l-5-5L5 21"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="text-sm">Selectionnez une version</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-full flex gap-1 bg-bg-elevated/20 rounded-xl overflow-hidden border border-border">
      {/* Left Panel (Version A) */}
      {renderPanel(
        versionA,
        annotationsA,
        "Ancienne",
        containerARef,
        handleScrollA,
        imageLoadedA,
        setImageLoadedA,
        "a"
      )}

      {/* Divider */}
      <div className="w-px bg-border relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-bg-card border border-border flex items-center justify-center">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="text-text-muted">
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

      {/* Right Panel (Version B) */}
      {renderPanel(
        versionB,
        annotationsB,
        "Nouvelle",
        containerBRef,
        handleScrollB,
        imageLoadedB,
        setImageLoadedB,
        "b"
      )}
    </div>
  );
}
