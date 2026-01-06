"use client";

import { useState, useMemo } from "react";
import type { Annotation, AnnotationWithReplies } from "@/types/database";

// Accept both Annotation and AnnotationWithReplies
type TimelineAnnotation = Annotation | AnnotationWithReplies;

interface AnnotationTimelineProps<T extends TimelineAnnotation = TimelineAnnotation> {
  duration: number;
  currentTime: number;
  annotations: T[];
  onSeek: (timestamp: number) => void;
  onAnnotationClick: (annotation: T) => void;
  className?: string;
}

export default function AnnotationTimeline<T extends TimelineAnnotation = TimelineAnnotation>({
  duration,
  currentTime,
  annotations,
  onSeek,
  onAnnotationClick,
  className = "",
}: AnnotationTimelineProps<T>) {
  const [hoveredAnnotation, setHoveredAnnotation] = useState<T | null>(null);

  // Format time as M:SS or H:MM:SS
  const formatTime = (seconds: number): string => {
    if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Sort annotations by timestamp
  const sortedAnnotations = useMemo(() => {
    return [...annotations]
      .filter((a) => a.timestamp !== null)
      .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  }, [annotations]);

  // Calculate progress
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Stats
  const resolvedCount = sortedAnnotations.filter((a) => a.resolved).length;
  const pendingCount = sortedAnnotations.length - resolvedCount;

  return (
    <div className={`bg-bg-card border border-border rounded-2xl p-5 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-text flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-orange">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
          Timeline
        </h3>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange" />
            <span className="text-text-muted">{pendingCount} en attente</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-success" />
            <span className="text-text-muted">{resolvedCount} resolus</span>
          </span>
        </div>
      </div>

      {/* Timeline bar */}
      <div className="relative h-12 bg-bg-elevated rounded-xl overflow-hidden">
        {/* Progress indicator */}
        <div
          className="absolute top-0 bottom-0 bg-orange/10 transition-all duration-100"
          style={{ width: `${progress}%` }}
        />

        {/* Current time indicator */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-orange z-20 transition-all duration-100"
          style={{ left: `${progress}%` }}
        >
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-orange text-black text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap">
            {formatTime(currentTime)}
          </div>
        </div>

        {/* Annotation markers */}
        {sortedAnnotations.map((annotation) => {
          const position = ((annotation.timestamp || 0) / duration) * 100;
          const isHovered = hoveredAnnotation?.id === annotation.id;
          const isCurrent = Math.abs((annotation.timestamp || 0) - currentTime) < 2;

          return (
            <div
              key={annotation.id}
              className="absolute top-1/2 -translate-y-1/2 cursor-pointer z-10"
              style={{ left: `${position}%` }}
              onMouseEnter={() => setHoveredAnnotation(annotation)}
              onMouseLeave={() => setHoveredAnnotation(null)}
              onClick={() => {
                onSeek(annotation.timestamp || 0);
                onAnnotationClick(annotation);
              }}
            >
              {/* Marker */}
              <div
                className={`
                  w-4 h-4 -ml-2 rounded-full transition-all flex items-center justify-center
                  ${annotation.resolved ? "bg-success" : "bg-orange"}
                  ${isHovered || isCurrent ? "scale-150 shadow-lg" : "scale-100"}
                `}
                style={{
                  boxShadow: isHovered || isCurrent
                    ? annotation.resolved
                      ? "0 4px 15px rgba(0, 210, 106, 0.5)"
                      : "0 4px 15px rgba(255, 102, 0, 0.5)"
                    : undefined,
                }}
              >
                {annotation.resolved && (
                  <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
                    <path d="M2 5l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>

              {/* Tooltip */}
              {isHovered && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-bg-card border border-border rounded-xl p-4 shadow-xl z-30">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs text-orange font-semibold px-2 py-0.5 bg-orange-muted rounded-full">
                      @ {formatTime(annotation.timestamp || 0)}
                    </span>
                    {annotation.resolved && (
                      <span className="text-xs text-success font-medium flex items-center gap-1">
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        Resolu
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-orange mb-1">
                    {annotation.author_name}
                  </p>
                  <p className="text-sm text-text-secondary line-clamp-3">
                    {annotation.comment}
                  </p>
                  <p className="text-xs text-text-muted mt-2">
                    Cliquer pour aller a ce moment
                  </p>
                </div>
              )}
            </div>
          );
        })}

        {/* Click to seek */}
        <div
          className="absolute inset-0 cursor-pointer"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const percent = (e.clientX - rect.left) / rect.width;
            onSeek(percent * duration);
          }}
        />

        {/* Time labels */}
        <div className="absolute bottom-1 left-2 text-[10px] text-text-muted">
          0:00
        </div>
        <div className="absolute bottom-1 right-2 text-[10px] text-text-muted">
          {formatTime(duration)}
        </div>
      </div>

      {/* Annotation list (compact) */}
      {sortedAnnotations.length > 0 && (
        <div className="mt-4 space-y-2 max-h-40 overflow-y-auto">
          {sortedAnnotations.map((annotation, index) => (
            <button
              key={annotation.id}
              onClick={() => {
                onSeek(annotation.timestamp || 0);
                onAnnotationClick(annotation);
              }}
              className={`
                w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all
                hover:bg-bg-elevated group
                ${Math.abs((annotation.timestamp || 0) - currentTime) < 2 ? "bg-orange/10 border border-orange/30" : ""}
              `}
            >
              {/* Number badge */}
              <div
                className={`
                  w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0
                  ${annotation.resolved ? "bg-success/20 text-success" : "bg-orange/20 text-orange"}
                `}
              >
                {index + 1}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-xs text-orange font-medium">
                    {formatTime(annotation.timestamp || 0)}
                  </span>
                  <span className="text-xs text-text-muted">
                    {annotation.author_name}
                  </span>
                </div>
                <p className="text-sm text-text-secondary truncate">
                  {annotation.comment}
                </p>
              </div>

              {/* Status icon */}
              {annotation.resolved ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-success shrink-0">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                  <path d="M8 12l2.5 2.5L16 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-text-muted group-hover:text-orange transition-colors shrink-0">
                  <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Empty state */}
      {sortedAnnotations.length === 0 && (
        <div className="mt-4 text-center py-6">
          <div className="w-12 h-12 bg-orange-muted rounded-2xl flex items-center justify-center mx-auto mb-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-orange">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z"/>
            </svg>
          </div>
          <p className="text-sm text-text-muted">
            Aucune annotation video
          </p>
          <p className="text-xs text-text-muted mt-1">
            Clique sur la video pour commenter un moment precis
          </p>
        </div>
      )}
    </div>
  );
}
