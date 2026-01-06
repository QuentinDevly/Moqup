"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { AnnotationWithReplies } from "@/types/database";
import type { ZoomState, PanState } from "./types";
import { clampZoom } from "./types";

interface AdvancedImageViewerProps {
  file: {
    id: string;
    url: string;
    title: string;
  };
  annotations: AnnotationWithReplies[];
  isOwner: boolean;
  authorName?: string;
  onAnnotationClick?: (annotation: AnnotationWithReplies) => void;
  highlightedAnnotationId?: string | null;
  // Advanced props
  zoom: ZoomState;
  pan: PanState;
  onZoomChange: (zoom: Partial<ZoomState>) => void;
  onPanChange: (pan: Partial<PanState>) => void;
  onDoubleClick?: () => void;
}

export default function AdvancedImageViewer({
  file,
  annotations,
  isOwner,
  authorName = "Client",
  onAnnotationClick,
  highlightedAnnotationId,
  zoom,
  pan,
  onZoomChange,
  onPanChange,
  onDoubleClick,
}: AdvancedImageViewerProps) {
  const [showForm, setShowForm] = useState(false);
  const [clickPosition, setClickPosition] = useState({ x: 0, y: 0 });
  const [comment, setComment] = useState("");
  const [hoveredAnnotation, setHoveredAnnotation] = useState<string | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const panStartRef = useRef({ x: 0, y: 0 });

  const router = useRouter();
  const supabase = createClient();

  // Check if can pan (zoomed in)
  const canPan = zoom.scale > 1;

  // Handle image load
  const handleImageLoad = useCallback(() => {
    if (imageRef.current) {
      setImageDimensions({
        width: imageRef.current.naturalWidth,
        height: imageRef.current.naturalHeight,
      });
      setImageLoaded(true);
    }
  }, []);

  // Handle wheel zoom
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        const newScale = clampZoom(zoom.scale + delta, zoom.minScale, zoom.maxScale);

        // Zoom towards cursor position
        if (containerRef.current && imageContainerRef.current) {
          const rect = imageContainerRef.current.getBoundingClientRect();
          const cursorX = e.clientX - rect.left - rect.width / 2;
          const cursorY = e.clientY - rect.top - rect.height / 2;

          const scaleDiff = newScale - zoom.scale;
          const newPanX = pan.x - cursorX * scaleDiff;
          const newPanY = pan.y - cursorY * scaleDiff;

          onZoomChange({ scale: newScale, mode: "custom" });
          onPanChange({ x: newPanX, y: newPanY });
        } else {
          onZoomChange({ scale: newScale, mode: "custom" });
        }
      }
    },
    [zoom, pan, onZoomChange, onPanChange]
  );

  // Handle mouse down for drag
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!canPan || e.button !== 0) return;
      if ((e.target as HTMLElement).closest(".annotation-marker")) return;

      e.preventDefault();
      dragStartRef.current = { x: e.clientX, y: e.clientY };
      panStartRef.current = { x: pan.x, y: pan.y };
      onPanChange({ isDragging: true });
    },
    [canPan, pan.x, pan.y, onPanChange]
  );

  // Handle mouse move for drag
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!pan.isDragging) return;

      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;

      onPanChange({
        x: panStartRef.current.x + dx,
        y: panStartRef.current.y + dy,
      });
    },
    [pan.isDragging, onPanChange]
  );

  // Handle mouse up
  const handleMouseUp = useCallback(() => {
    if (pan.isDragging) {
      onPanChange({ isDragging: false });
    }
  }, [pan.isDragging, onPanChange]);

  // Handle image click for annotation
  const handleImageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      // Don't create annotation if dragging or clicking on annotation
      if (pan.isDragging) return;
      if ((e.target as HTMLElement).closest(".annotation-marker")) return;

      // Calculate position relative to the image
      if (!imageContainerRef.current) return;

      const rect = imageContainerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      // Clamp to valid range
      if (x < 0 || x > 100 || y < 0 || y > 100) return;

      setClickPosition({ x, y });
      setShowForm(true);
      setComment("");
    },
    [pan.isDragging]
  );

  // Handle double click
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest(".annotation-marker")) return;
      if ((e.target as HTMLElement).closest(".annotation-form")) return;
      onDoubleClick?.();
    },
    [onDoubleClick]
  );

  // Submit annotation
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const response = await fetch("/api/annotations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        file_id: file.id,
        author_name: user ? "Vous" : authorName,
        x_percent: clickPosition.x,
        y_percent: clickPosition.y,
        comment: comment.trim(),
      }),
    });

    if (response.ok) {
      setShowForm(false);
      setComment("");
      router.refresh();
    }
  };

  // Handle annotation click
  const handleAnnotationClick = useCallback(
    (e: React.MouseEvent, annotation: AnnotationWithReplies) => {
      e.stopPropagation();
      onAnnotationClick?.(annotation);
    },
    [onAnnotationClick]
  );

  // Get reply count
  const getReplyCount = (annotation: AnnotationWithReplies) => {
    return annotation.replies?.length || 0;
  };

  // Close form on escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showForm) {
        setShowForm(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showForm]);

  // Add global mouse up listener
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (pan.isDragging) {
        onPanChange({ isDragging: false });
      }
    };
    document.addEventListener("mouseup", handleGlobalMouseUp);
    return () => document.removeEventListener("mouseup", handleGlobalMouseUp);
  }, [pan.isDragging, onPanChange]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex items-center justify-center bg-bg-elevated/80 overflow-hidden"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onDoubleClick={handleDoubleClick}
    >
      <div
        ref={imageContainerRef}
        className={`relative transition-transform duration-100 ${
          canPan && !pan.isDragging ? "cursor-grab" : ""
        } ${pan.isDragging ? "cursor-grabbing" : ""} ${
          !canPan ? "cursor-crosshair" : ""
        }`}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom.scale})`,
          transformOrigin: "center center",
        }}
        onClick={handleImageClick}
      >
        {/* Loading state */}
        {!imageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-bg-card rounded-xl">
            <div className="w-12 h-12 border-4 border-orange/30 border-t-orange rounded-full animate-spin" />
          </div>
        )}

        {/* Image */}
        <img
          ref={imageRef}
          src={file.url}
          alt={file.title}
          className={`max-w-[calc(100vw-100px)] max-h-[calc(100vh-200px)] object-contain rounded-xl shadow-lg ${
            imageLoaded ? "opacity-100" : "opacity-0"
          }`}
          draggable={false}
          onLoad={handleImageLoad}
        />

        {/* Annotation Markers */}
        {imageLoaded &&
          annotations.map((annotation, index) => {
            const replyCount = getReplyCount(annotation);
            const hasReplies = replyCount > 0;
            const isHighlighted = highlightedAnnotationId === annotation.id;
            const isHovered = hoveredAnnotation === annotation.id;

            return (
              <div
                key={annotation.id}
                className={`annotation-marker absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full flex items-center justify-center text-xs font-bold cursor-pointer transition-all z-10
                  ${
                    isHovered
                      ? "scale-125 bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.5)]"
                      : hasReplies
                      ? "bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.5)] ring-2 ring-white/30"
                      : "bg-orange shadow-[0_4px_15px_rgba(255,102,0,0.4)]"
                  }
                  ${annotation.resolved ? "opacity-50" : ""}
                  ${isHighlighted ? "animate-pulseScale ring-4 ring-white/50" : ""}
                `}
                style={{
                  left: `${annotation.x_percent}%`,
                  top: `${annotation.y_percent}%`,
                }}
                onMouseEnter={() => setHoveredAnnotation(annotation.id)}
                onMouseLeave={() => setHoveredAnnotation(null)}
                onClick={(e) => handleAnnotationClick(e, annotation)}
              >
                <span className="text-black">{index + 1}</span>

                {/* Reply count badge */}
                {hasReplies && (
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-white text-orange flex items-center justify-center text-[10px] font-bold shadow-md">
                    {replyCount}
                  </div>
                )}

                {/* Tooltip */}
                {isHovered && (
                  <div
                    className="absolute left-10 top-0 bg-bg-card border border-border rounded-xl p-4 min-w-[220px] text-left z-20 shadow-xl"
                    style={{ transform: `scale(${1 / zoom.scale})`, transformOrigin: "left top" }}
                  >
                    <p className="text-sm font-semibold mb-1 text-orange">
                      {annotation.author_name}
                    </p>
                    <p className="text-sm text-text-secondary line-clamp-3">
                      {annotation.comment}
                    </p>
                    {hasReplies && (
                      <p className="text-xs text-text-muted mt-2 flex items-center gap-1">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path
                            d="M10.5 5.75a4.19 4.19 0 0 1-.45 1.9A4.25 4.25 0 0 1 6.25 10a4.19 4.19 0 0 1-1.9-.45L1.5 10.5l.95-2.85a4.19 4.19 0 0 1-.45-1.9 4.25 4.25 0 0 1 2.35-3.8A4.19 4.19 0 0 1 6.25 1.5h.25a4.24 4.24 0 0 1 4 4v.25z"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        {replyCount} reponse{replyCount > 1 ? "s" : ""} - Cliquer pour voir
                      </p>
                    )}
                    {!hasReplies && (
                      <p className="text-xs text-text-muted mt-2">Cliquer pour repondre</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

        {/* New Annotation Form */}
        {showForm && (
          <div
            className="annotation-form absolute z-30"
            style={{
              left: `${clickPosition.x}%`,
              top: `${clickPosition.y}%`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Marker */}
            <div className="absolute w-8 h-8 -ml-4 -mt-4 rounded-full bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.6)] flex items-center justify-center animate-pulse">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="black">
                <path d="M12 5v14M5 12h14" strokeWidth="2" />
              </svg>
            </div>

            {/* Form popup */}
            <div
              className="absolute left-6 top-0 bg-bg-card border border-border rounded-xl p-5 w-80 shadow-[0_8px_40px_rgba(0,0,0,0.5)]"
              style={{
                transform: `scale(${1 / zoom.scale})`,
                transformOrigin: "left top",
              }}
            >
              <form onSubmit={handleSubmit}>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Ton commentaire..."
                  className="input text-sm resize-none"
                  rows={3}
                  autoFocus
                />
                <div className="flex gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="btn btn-secondary flex-1 py-2.5 text-sm"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={!comment.trim()}
                    className="btn btn-primary flex-1 py-2.5 text-sm"
                  >
                    Envoyer
                  </button>
                </div>
              </form>

              {/* Help text */}
              <p className="text-xs text-text-muted mt-3 text-center">
                Appuie sur{" "}
                <kbd className="px-1.5 py-0.5 bg-bg-elevated rounded text-text-secondary">
                  Echap
                </kbd>{" "}
                pour annuler
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Zoom indicator (when zooming with wheel) */}
      {zoom.scale !== 1 && (
        <div className="absolute top-4 right-4 bg-bg-card/90 backdrop-blur-sm border border-border rounded-lg px-3 py-1.5 shadow-lg">
          <span className="text-sm font-medium text-text">
            {Math.round(zoom.scale * 100)}%
          </span>
        </div>
      )}

      {/* Pan hint when zoomed */}
      {canPan && !pan.isDragging && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-bg-card/90 backdrop-blur-sm border border-border rounded-lg px-3 py-1.5 shadow-lg">
          <span className="text-xs text-text-muted">
            Maintenez clic pour deplacer l'image
          </span>
        </div>
      )}
    </div>
  );
}
