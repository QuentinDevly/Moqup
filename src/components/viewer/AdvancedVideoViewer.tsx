"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import type { AnnotationWithReplies } from "@/types/database";
import type { AdvancedVideoPlayerHandle } from "./AdvancedVideoPlayer";
import { formatTime } from "./types";

// Lazy load components
const AdvancedVideoPlayer = dynamic(() => import("./AdvancedVideoPlayer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-64 bg-bg-card rounded-xl flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-orange/30 border-t-orange rounded-full animate-spin" />
    </div>
  ),
});

const AnnotationTimeline = dynamic(() => import("../AnnotationTimeline"), {
  ssr: false,
});

interface AdvancedVideoViewerProps {
  file: {
    id: string;
    url: string;
    title: string;
    duration?: number | null;
  };
  annotations: AnnotationWithReplies[];
  isOwner: boolean;
  authorName?: string;
  onAnnotationClick?: (annotation: AnnotationWithReplies) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export default function AdvancedVideoViewer({
  file,
  annotations,
  isOwner,
  authorName = "Client",
  onAnnotationClick,
  isFullscreen = false,
  onToggleFullscreen,
}: AdvancedVideoViewerProps) {
  const [showForm, setShowForm] = useState(false);
  const [clickPosition, setClickPosition] = useState({ x: 0, y: 0 });
  const [currentTime, setCurrentTime] = useState(0);
  const [annotationTimestamp, setAnnotationTimestamp] = useState(0);
  const [comment, setComment] = useState("");
  const [duration, setDuration] = useState(file.duration || 0);
  const [showTimeline, setShowTimeline] = useState(true);

  const videoPlayerRef = useRef<AdvancedVideoPlayerHandle>(null);
  const router = useRouter();
  const supabase = createClient();

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showForm) {
        setShowForm(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showForm]);

  const handleAddAnnotation = useCallback(
    (x: number, y: number, timestamp: number) => {
      setClickPosition({ x, y });
      setAnnotationTimestamp(timestamp);
      setShowForm(true);
      setComment("");
    },
    []
  );

  const handleTimeUpdate = useCallback(
    (time: number) => {
      setCurrentTime(time);
      if (!duration && videoPlayerRef.current) {
        const playerDuration = videoPlayerRef.current.getDuration();
        if (playerDuration > 0) {
          setDuration(playerDuration);
        }
      }
    },
    [duration]
  );

  const handleSeek = useCallback((timestamp: number) => {
    if (videoPlayerRef.current) {
      videoPlayerRef.current.seek(timestamp);
      videoPlayerRef.current.pause();
    }
  }, []);

  const handleAnnotationClickInternal = useCallback(
    (annotation: AnnotationWithReplies) => {
      onAnnotationClick?.(annotation);
      if (annotation.timestamp !== null) {
        handleSeek(annotation.timestamp);
      }
    },
    [onAnnotationClick, handleSeek]
  );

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
        timestamp: annotationTimestamp,
        comment: comment.trim(),
      }),
    });

    if (response.ok) {
      setShowForm(false);
      setComment("");
      router.refresh();
    }
  };

  // Count annotations by status
  const pendingCount = annotations.filter((a) => !a.resolved).length;
  const resolvedCount = annotations.filter((a) => a.resolved).length;

  return (
    <div className={`w-full h-full flex flex-col ${isFullscreen ? "bg-bg" : "bg-bg-elevated/80"}`}>
      {/* Main video area */}
      <div className="flex-1 flex items-center justify-center p-6 min-h-0">
        <div className="relative w-full max-w-5xl">
          <AdvancedVideoPlayer
            ref={videoPlayerRef}
            src={file.url}
            annotations={annotations}
            onTimeUpdate={handleTimeUpdate}
            onAddAnnotation={handleAddAnnotation}
            onSeek={handleSeek}
            onAnnotationClick={handleAnnotationClickInternal}
            duration={file.duration}
            className="w-full max-h-[calc(100vh-300px)] rounded-xl shadow-2xl"
            isFullscreen={isFullscreen}
            onToggleFullscreen={onToggleFullscreen}
          />

          {/* New Annotation Form */}
          {showForm && (
            <div
              className="absolute z-30 pointer-events-none"
              style={{
                left: `${clickPosition.x}%`,
                top: `${clickPosition.y}%`,
              }}
            >
              {/* Annotation marker */}
              <div className="absolute w-8 h-8 -ml-4 -mt-4 rounded-full bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.6)] flex items-center justify-center animate-pulse pointer-events-none">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="black">
                  <path d="M12 5v14M5 12h14" strokeWidth="2" />
                </svg>
              </div>

              {/* Form popup */}
              <div
                className="absolute left-6 top-0 bg-bg-card border border-border rounded-2xl p-5 w-80 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header with timestamp */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-orange font-semibold text-sm px-3 py-1.5 bg-orange-muted rounded-full flex items-center gap-1.5">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </svg>
                    @ {formatTime(annotationTimestamp)}
                  </span>
                  <button
                    onClick={() => setShowForm(false)}
                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-bg-elevated transition-colors text-text-muted hover:text-text"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <form onSubmit={handleSubmit}>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Ton commentaire sur ce moment..."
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
      </div>

      {/* Bottom bar with timeline toggle and info */}
      <div className="shrink-0 border-t border-border bg-bg-card/50 backdrop-blur-sm px-6 py-3">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div className="flex items-center gap-4">
            {/* Toggle timeline button */}
            <button
              onClick={() => setShowTimeline(!showTimeline)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                showTimeline
                  ? "bg-orange/20 text-orange"
                  : "bg-bg-elevated text-text-muted hover:text-text"
              }`}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
              <span className="text-sm font-medium">Timeline</span>
            </button>

            {/* Annotation stats */}
            <div className="flex items-center gap-3 text-sm text-text-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-orange" />
                {pendingCount} en attente
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-success" />
                {resolvedCount} resolus
              </span>
            </div>
          </div>

          {/* Current time display */}
          <div className="text-sm text-text-muted flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-orange animate-pulse shadow-[0_0_10px_rgba(255,102,0,0.8)]" />
            Clique sur la video pour annoter a{" "}
            <span className="text-orange font-medium">{formatTime(currentTime)}</span>
          </div>
        </div>
      </div>

      {/* Annotation Timeline (collapsible) */}
      {showTimeline && duration > 0 && (
        <div className="shrink-0 border-t border-border bg-bg-card px-6 py-4">
          <div className="max-w-5xl mx-auto">
            <AnnotationTimeline
              duration={duration}
              currentTime={currentTime}
              annotations={annotations}
              onSeek={handleSeek}
              onAnnotationClick={handleAnnotationClickInternal}
            />
          </div>
        </div>
      )}

      {/* Keyboard shortcuts legend */}
      <div className="shrink-0 border-t border-border bg-bg-card/30 px-6 py-2">
        <div className="max-w-5xl mx-auto flex items-center justify-center gap-6 text-xs text-text-muted">
          <span>
            <kbd className="px-1.5 py-0.5 bg-bg-elevated rounded mr-1">Espace</kbd> Play/Pause
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-bg-elevated rounded mr-1">,</kbd>
            <kbd className="px-1.5 py-0.5 bg-bg-elevated rounded mr-1">.</kbd> Image par image
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-bg-elevated rounded mr-1">&lt;</kbd>
            <kbd className="px-1.5 py-0.5 bg-bg-elevated rounded mr-1">&gt;</kbd> Vitesse
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-bg-elevated rounded mr-1">F</kbd> Plein ecran
          </span>
        </div>
      </div>
    </div>
  );
}
