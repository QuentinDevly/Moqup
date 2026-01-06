"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface FileData {
  id: string;
  title: string;
  type: "image" | "video" | "pdf";
  url: string;
  status: string;
}

interface MobileSwipeViewProps {
  files: FileData[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onFileSelect: (file: FileData) => void;
  brandColor?: string;
}

export default function MobileSwipeView({
  files,
  currentIndex,
  onIndexChange,
  onFileSelect,
  brandColor = "#ff6600",
}: MobileSwipeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);

  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
    setIsDragging(true);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!touchStart) return;
    const currentTouch = e.targetTouches[0].clientX;
    setTouchEnd(currentTouch);
    setDragOffset(currentTouch - touchStart);
  };

  const onTouchEnd = () => {
    setIsDragging(false);
    setDragOffset(0);

    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe && currentIndex < files.length - 1) {
      onIndexChange(currentIndex + 1);
    } else if (isRightSwipe && currentIndex > 0) {
      onIndexChange(currentIndex - 1);
    }
  };

  const statusConfig = {
    draft: { label: "Brouillon", bg: "rgba(102, 102, 102, 0.8)", text: "#fff" },
    review: { label: "A reviewer", bg: "rgba(255, 204, 0, 0.9)", text: "#000" },
    approved: { label: "Approuve", bg: "rgba(0, 210, 106, 0.9)", text: "#000" },
    rejected: { label: "Modifications", bg: "rgba(255, 59, 48, 0.9)", text: "#fff" },
  };

  return (
    <div className="relative h-full">
      {/* Swipe container */}
      <div
        ref={containerRef}
        className="h-full overflow-hidden touch-pan-y"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{
            transform: `translateX(calc(-${currentIndex * 100}% + ${isDragging ? dragOffset : 0}px))`,
            transitionDuration: isDragging ? "0ms" : "300ms",
          }}
        >
          {files.map((file, index) => {
            const status = statusConfig[file.status as keyof typeof statusConfig] || statusConfig.review;

            return (
              <div
                key={file.id}
                className="w-full h-full flex-shrink-0 flex items-center justify-center p-4"
                onClick={() => onFileSelect(file)}
              >
                <div className="relative w-full h-full max-w-md">
                  {/* Preview */}
                  <div className="w-full h-full rounded-3xl overflow-hidden bg-bg-elevated shadow-2xl">
                    {file.type === "image" && (
                      <img
                        src={file.url}
                        alt={file.title}
                        className="w-full h-full object-contain"
                      />
                    )}
                    {file.type === "video" && (
                      <video
                        src={file.url}
                        className="w-full h-full object-contain"
                        playsInline
                        muted
                      />
                    )}
                    {file.type === "pdf" && (
                      <div className="w-full h-full flex items-center justify-center">
                        <div
                          className="w-24 h-24 rounded-3xl flex items-center justify-center"
                          style={{ backgroundColor: `${brandColor}20` }}
                        >
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                            <path
                              d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"
                              stroke={brandColor}
                              strokeWidth="2"
                            />
                            <polyline
                              points="14 2 14 8 20 8"
                              stroke={brandColor}
                              strokeWidth="2"
                            />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Status badge */}
                  <div
                    className="absolute top-4 left-4 px-4 py-2 rounded-full text-sm font-semibold"
                    style={{ backgroundColor: status.bg, color: status.text }}
                  >
                    {status.label}
                  </div>

                  {/* File info */}
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent rounded-b-3xl">
                    <h3 className="font-semibold text-white text-lg truncate">
                      {file.title}
                    </h3>
                    <p className="text-white/70 text-sm">
                      Appuyez pour voir les details
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation dots */}
      <div className="absolute bottom-20 left-0 right-0 flex justify-center gap-2">
        {files.map((_, index) => (
          <button
            key={index}
            onClick={() => onIndexChange(index)}
            className={`w-2 h-2 rounded-full transition-all ${
              index === currentIndex
                ? "w-6"
                : "opacity-50"
            }`}
            style={{
              backgroundColor: index === currentIndex ? brandColor : "#fff",
            }}
          />
        ))}
      </div>

      {/* Swipe hint */}
      {files.length > 1 && (
        <div className="absolute top-4 left-0 right-0 flex justify-center">
          <div className="px-4 py-2 bg-black/50 backdrop-blur-sm rounded-full text-white text-sm flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12h14M5 12l4-4M5 12l4 4M19 12l-4-4M19 12l-4 4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Swipez pour naviguer
          </div>
        </div>
      )}

      {/* Navigation arrows (for non-touch) */}
      {currentIndex > 0 && (
        <button
          onClick={() => onIndexChange(currentIndex - 1)}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-colors hidden md:flex"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M15 18l-6-6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
      {currentIndex < files.length - 1 && (
        <button
          onClick={() => onIndexChange(currentIndex + 1)}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-colors hidden md:flex"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M9 18l6-6-6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
