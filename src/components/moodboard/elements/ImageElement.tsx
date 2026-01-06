"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { ElementComponentProps } from "@/types/moodboard";

// Loading spinner icon
const LoadingSpinner = () => (
  <svg className="animate-spin" width="24" height="24" viewBox="0 0 24 24" fill="none">
    <circle
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      className="opacity-25"
    />
    <path
      d="M12 2a10 10 0 0 1 10 10"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      className="opacity-75"
    />
  </svg>
);

// Error icon
const ErrorIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
    <line x1="4" y1="4" x2="20" y2="20" />
  </svg>
);

// Image icon for placeholder
const ImageIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

export default function ImageElement({
  element,
  isEditing,
  onStartEdit,
  onEndEdit,
  onContentChange,
  onStyleChange,
}: ElementComponentProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showFitOptions, setShowFitOptions] = useState(false);

  const { src, alt, fit = "contain" } = element.content;

  const handleImageLoad = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
  }, []);

  const handleImageError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  const handleFitChange = useCallback((newFit: "contain" | "cover" | "fill") => {
    onContentChange({ fit: newFit });
    setShowFitOptions(false);
  }, [onContentChange]);

  // No image URL
  if (!src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-bg-elevated rounded-lg border-2 border-dashed border-border">
        <ImageIcon />
        <p className="mt-2 text-sm text-text-muted">No image</p>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{ borderRadius: element.style.borderRadius || 0 }}
      onDoubleClick={onStartEdit}
    >
      {/* Loading state */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-bg-elevated z-10"
          >
            <div className="text-orange">
              <LoadingSpinner />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error state */}
      <AnimatePresence>
        {hasError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-bg-elevated text-text-muted z-10"
          >
            <ErrorIcon />
            <p className="mt-2 text-sm">Failed to load image</p>
            <button
              onClick={() => {
                setHasError(false);
                setIsLoading(true);
              }}
              className="mt-2 text-xs text-orange hover:underline"
            >
              Retry
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image */}
      <img
        src={src}
        alt={alt || ""}
        className="w-full h-full"
        style={{
          objectFit: fit,
          opacity: element.style.opacity ?? 1,
        }}
        onLoad={handleImageLoad}
        onError={handleImageError}
        draggable={false}
      />

      {/* Edit overlay - fit options */}
      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 flex items-center justify-center z-20"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                onEndEdit();
              }
            }}
          >
            <div className="bg-bg-card border border-border rounded-xl p-4 shadow-xl">
              <h3 className="text-sm font-medium text-text mb-3">Image Fit</h3>
              <div className="flex gap-2">
                {(["contain", "cover", "fill"] as const).map((fitOption) => (
                  <button
                    key={fitOption}
                    onClick={() => handleFitChange(fitOption)}
                    className={`
                      px-3 py-2 text-sm rounded-lg transition-colors capitalize
                      ${fit === fitOption
                        ? "bg-orange text-black font-medium"
                        : "bg-bg-elevated text-text-secondary hover:text-text"
                      }
                    `}
                  >
                    {fitOption}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Border if set */}
      {element.style.borderWidth && element.style.borderWidth > 0 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            border: `${element.style.borderWidth}px solid ${element.style.borderColor || "transparent"}`,
            borderRadius: element.style.borderRadius || 0,
          }}
        />
      )}
    </div>
  );
}
