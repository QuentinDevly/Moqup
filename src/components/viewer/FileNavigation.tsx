"use client";

import { useRef, useEffect, useState } from "react";
import type { ViewerFile } from "./types";

interface FileNavigationProps {
  files: ViewerFile[];
  currentIndex: number;
  onNavigate: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  showThumbnails: boolean;
  onToggleThumbnails: () => void;
  position?: "bottom" | "top";
  className?: string;
}

const STATUS_COLORS = {
  draft: "bg-gray-500",
  review: "bg-yellow-500",
  approved: "bg-green-500",
  rejected: "bg-red-500",
};

export default function FileNavigation({
  files,
  currentIndex,
  onNavigate,
  onPrev,
  onNext,
  showThumbnails,
  onToggleThumbnails,
  position = "bottom",
  className = "",
}: FileNavigationProps) {
  const thumbnailsRef = useRef<HTMLDivElement>(null);
  const [thumbnailErrors, setThumbnailErrors] = useState<Record<number, boolean>>({});

  // Scroll to current thumbnail
  useEffect(() => {
    if (showThumbnails && thumbnailsRef.current) {
      const thumbnail = thumbnailsRef.current.children[currentIndex] as HTMLElement;
      if (thumbnail) {
        thumbnail.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "center",
        });
      }
    }
  }, [currentIndex, showThumbnails]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key) {
        case "ArrowLeft":
        case "k":
          e.preventDefault();
          onPrev();
          break;
        case "ArrowRight":
        case "j":
          e.preventDefault();
          onNext();
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onPrev, onNext]);

  const handleThumbnailError = (index: number) => {
    setThumbnailErrors((prev) => ({ ...prev, [index]: true }));
  };

  const getFileIcon = (type: ViewerFile["type"]) => {
    switch (type) {
      case "image":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
        );
      case "video":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="M10 9l5 3-5 3V9z" fill="currentColor" />
          </svg>
        );
      case "pdf":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        );
    }
  };

  if (files.length <= 1) {
    return null;
  }

  return (
    <div
      className={`${
        position === "bottom" ? "fixed bottom-20 left-1/2 -translate-x-1/2" : ""
      } z-40 ${className}`}
    >
      {/* Navigation controls */}
      <div className="flex items-center justify-center gap-2 mb-2">
        {/* Previous button */}
        <button
          onClick={onPrev}
          disabled={currentIndex === 0}
          className="p-2 rounded-full bg-bg-card/90 backdrop-blur-sm border border-border hover:bg-bg-elevated disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-lg"
          title="Fichier precedent (K ou fleche gauche)"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        {/* File counter */}
        <div className="bg-bg-card/90 backdrop-blur-sm border border-border rounded-full px-4 py-2 shadow-lg">
          <span className="text-sm font-medium text-text">
            {currentIndex + 1} / {files.length}
          </span>
        </div>

        {/* Next button */}
        <button
          onClick={onNext}
          disabled={currentIndex === files.length - 1}
          className="p-2 rounded-full bg-bg-card/90 backdrop-blur-sm border border-border hover:bg-bg-elevated disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-lg"
          title="Fichier suivant (J ou fleche droite)"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>

        {/* Toggle thumbnails */}
        <button
          onClick={onToggleThumbnails}
          className={`p-2 rounded-full border border-border transition-all shadow-lg ${
            showThumbnails
              ? "bg-orange text-black"
              : "bg-bg-card/90 backdrop-blur-sm hover:bg-bg-elevated text-text-muted hover:text-text"
          }`}
          title={showThumbnails ? "Masquer les miniatures" : "Afficher les miniatures"}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
        </button>
      </div>

      {/* Thumbnails strip */}
      {showThumbnails && (
        <div className="bg-bg-card/90 backdrop-blur-xl border border-border rounded-2xl p-3 shadow-2xl max-w-4xl mx-auto">
          <div
            ref={thumbnailsRef}
            className="flex gap-2 overflow-x-auto scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent pb-1"
          >
            {files.map((file, index) => {
              const isActive = index === currentIndex;
              const hasError = thumbnailErrors[index];
              const annotationCount = file.annotations.filter((a) => !a.resolved).length;

              return (
                <button
                  key={file.id}
                  onClick={() => onNavigate(index)}
                  className={`relative shrink-0 rounded-xl overflow-hidden transition-all ${
                    isActive
                      ? "ring-2 ring-orange shadow-[0_4px_15px_rgba(255,102,0,0.3)] scale-105"
                      : "hover:ring-2 hover:ring-border opacity-70 hover:opacity-100"
                  }`}
                >
                  {/* Thumbnail image */}
                  <div className="w-20 h-14 bg-bg-subtle flex items-center justify-center">
                    {file.thumbnailUrl && !hasError ? (
                      <img
                        src={file.thumbnailUrl}
                        alt={file.title}
                        className="w-full h-full object-cover"
                        onError={() => handleThumbnailError(index)}
                      />
                    ) : file.type === "image" && !hasError ? (
                      <img
                        src={file.url}
                        alt={file.title}
                        className="w-full h-full object-cover"
                        onError={() => handleThumbnailError(index)}
                      />
                    ) : (
                      <div className="text-text-muted">
                        {getFileIcon(file.type)}
                      </div>
                    )}
                  </div>

                  {/* Status indicator */}
                  <div
                    className={`absolute top-1 left-1 w-2 h-2 rounded-full ${
                      STATUS_COLORS[file.status]
                    }`}
                  />

                  {/* Annotation count badge */}
                  {annotationCount > 0 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-orange text-black text-[10px] font-bold flex items-center justify-center shadow-md">
                      {annotationCount}
                    </div>
                  )}

                  {/* File index */}
                  <div
                    className={`absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      isActive ? "bg-orange text-black" : "bg-black/50 text-white"
                    }`}
                  >
                    {index + 1}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Keyboard hint */}
          <div className="flex items-center justify-center gap-4 mt-2 text-xs text-text-muted">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-text-secondary">K</kbd>
              ou
              <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-text-secondary">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </kbd>
              Precedent
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-text-secondary">J</kbd>
              ou
              <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-text-secondary">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </kbd>
              Suivant
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
