"use client";

import { useState, useRef, useEffect } from "react";

interface VideoAnnotationProps {
  timestamp: number;
  position: { x: number; y: number };
  onSubmit: (comment: string) => void;
  onCancel: () => void;
  videoRef?: HTMLVideoElement | null;
}

export default function VideoAnnotation({
  timestamp,
  position,
  onSubmit,
  onCancel,
  videoRef,
}: VideoAnnotationProps) {
  const [comment, setComment] = useState("");
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Format time as M:SS
  const formatTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Capture screenshot of current frame
  useEffect(() => {
    if (videoRef) {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = videoRef.videoWidth;
        canvas.height = videoRef.videoHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(videoRef, 0, 0, canvas.width, canvas.height);
          setScreenshot(canvas.toDataURL("image/jpeg", 0.5));
        }
      } catch (err) {
        // CORS or other error - screenshot not available
        console.warn("Could not capture screenshot:", err);
      }
    }
  }, [videoRef]);

  // Focus textarea on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    onSubmit(comment.trim());
  };

  // Handle escape key to cancel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancel();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="absolute z-30"
      style={{
        left: `${position.x}%`,
        top: `${position.y}%`,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Annotation marker */}
      <div className="absolute w-8 h-8 -ml-4 -mt-4 rounded-full bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.6)] flex items-center justify-center animate-pulse">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="black">
          <path d="M12 5v14M5 12h14" strokeWidth="2" />
        </svg>
      </div>

      {/* Form popup */}
      <div className="absolute left-6 top-0 bg-bg-card border border-border rounded-2xl p-5 w-80 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl">
        {/* Header with timestamp */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-orange font-semibold text-sm px-3 py-1.5 bg-orange-muted rounded-full flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
              @ {formatTime(timestamp)}
            </span>
          </div>
          <button
            onClick={onCancel}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-bg-elevated transition-colors text-text-muted hover:text-text"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Screenshot preview (optional) */}
        {screenshot && (
          <div className="mb-4 rounded-xl overflow-hidden border border-border">
            <img
              src={screenshot}
              alt="Frame capture"
              className="w-full h-auto object-cover max-h-32"
            />
            <div className="bg-bg-elevated px-3 py-2 text-xs text-text-muted flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              Capture du frame
            </div>
          </div>
        )}

        {/* Comment form */}
        <form onSubmit={handleSubmit}>
          <textarea
            ref={textareaRef}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Ton commentaire sur ce moment..."
            className="input text-sm resize-none"
            rows={3}
          />

          <div className="flex gap-3 mt-4">
            <button
              type="button"
              onClick={onCancel}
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
          Appuie sur <kbd className="px-1.5 py-0.5 bg-bg-elevated rounded text-text-secondary">Echap</kbd> pour annuler
        </p>
      </div>
    </div>
  );
}
