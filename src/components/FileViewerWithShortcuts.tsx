"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useViewerShortcuts, useAnnotationShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useKeyboard } from "@/contexts/KeyboardContext";
import { ViewerShortcutsBar } from "./ShortcutsFooter";
import ImageViewer from "./ImageViewer";
import VideoViewer from "./VideoViewer";
import AnnotationsSidebar from "./AnnotationsSidebar";
import type { AnnotationWithReplies } from "@/types/database";

// =============================================================================
// TYPES
// =============================================================================

interface FileViewerWithShortcutsProps {
  file: {
    id: string;
    url: string;
    title: string;
    type: string;
    duration?: number | null;
  };
  annotations: AnnotationWithReplies[];
  isOwner: boolean;
  projectId: string;
  workspaceId: string;
  // For file navigation
  prevFileId?: string | null;
  nextFileId?: string | null;
  onToggleResolved?: (annotation: AnnotationWithReplies) => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function FileViewerWithShortcuts({
  file,
  annotations,
  isOwner,
  projectId,
  workspaceId,
  prevFileId,
  nextFileId,
  onToggleResolved,
}: FileViewerWithShortcutsProps) {
  const router = useRouter();
  const { setCurrentScope } = useKeyboard();
  const containerRef = useRef<HTMLDivElement>(null);

  // Viewer state
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedAnnotationIndex, setSelectedAnnotationIndex] = useState<number>(-1);
  const [highlightedAnnotationId, setHighlightedAnnotationId] = useState<string | null>(null);
  const [isAnnotating, setIsAnnotating] = useState(false);

  const isVideo = file.type === "video";

  // Set scope on mount
  useEffect(() => {
    setCurrentScope("viewer");
    return () => setCurrentScope("global");
  }, [setCurrentScope]);

  // File navigation handlers
  const handlePrevFile = useCallback(() => {
    if (prevFileId) {
      router.push(`/projects/${projectId}/files/${prevFileId}`);
    }
  }, [prevFileId, projectId, router]);

  const handleNextFile = useCallback(() => {
    if (nextFileId) {
      router.push(`/projects/${projectId}/files/${nextFileId}`);
    }
  }, [nextFileId, projectId, router]);

  // Zoom handlers
  const handleZoomIn = useCallback(() => {
    setZoom((prev) => Math.min(prev + 0.25, 3));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => Math.max(prev - 0.25, 0.25));
  }, []);

  const handleFitToScreen = useCallback(() => {
    setZoom(1);
  }, []);

  // Fullscreen handler
  const handleFullscreen = useCallback(() => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(console.error);
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch(console.error);
    }
  }, []);

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Annotation handlers
  const handleAddAnnotation = useCallback(() => {
    setIsAnnotating(true);
    // The actual click handler is in ImageViewer/VideoViewer
  }, []);

  const handleCancelAnnotation = useCallback(() => {
    setIsAnnotating(false);
    setHighlightedAnnotationId(null);
  }, []);

  // Annotation navigation
  const handleNextAnnotation = useCallback(() => {
    if (annotations.length === 0) return;
    const nextIndex = selectedAnnotationIndex < annotations.length - 1
      ? selectedAnnotationIndex + 1
      : 0;
    setSelectedAnnotationIndex(nextIndex);
    setHighlightedAnnotationId(annotations[nextIndex]?.id || null);
  }, [annotations, selectedAnnotationIndex]);

  const handlePrevAnnotation = useCallback(() => {
    if (annotations.length === 0) return;
    const prevIndex = selectedAnnotationIndex > 0
      ? selectedAnnotationIndex - 1
      : annotations.length - 1;
    setSelectedAnnotationIndex(prevIndex);
    setHighlightedAnnotationId(annotations[prevIndex]?.id || null);
  }, [annotations, selectedAnnotationIndex]);

  // Toggle resolved for selected annotation
  const handleToggleResolved = useCallback(() => {
    if (selectedAnnotationIndex < 0 || !annotations[selectedAnnotationIndex]) return;
    if (onToggleResolved) {
      onToggleResolved(annotations[selectedAnnotationIndex]);
    }
  }, [annotations, selectedAnnotationIndex, onToggleResolved]);

  // Annotation click handler from viewer
  const handleAnnotationClick = useCallback((annotation: AnnotationWithReplies) => {
    const index = annotations.findIndex((a) => a.id === annotation.id);
    setSelectedAnnotationIndex(index);
    setHighlightedAnnotationId(annotation.id);
  }, [annotations]);

  // Register viewer shortcuts
  useViewerShortcuts({
    onAddAnnotation: handleAddAnnotation,
    onCancelAnnotation: handleCancelAnnotation,
    onPrevFile: prevFileId ? handlePrevFile : undefined,
    onNextFile: nextFileId ? handleNextFile : undefined,
    onZoomIn: !isVideo ? handleZoomIn : undefined,
    onZoomOut: !isVideo ? handleZoomOut : undefined,
    onFitToScreen: !isVideo ? handleFitToScreen : undefined,
    onFullscreen: handleFullscreen,
    enabled: true,
  });

  // Register annotation shortcuts
  useAnnotationShortcuts({
    onNextAnnotation: handleNextAnnotation,
    onPrevAnnotation: handlePrevAnnotation,
    onToggleResolved: isOwner ? handleToggleResolved : undefined,
    enabled: true,
  });

  return (
    <div ref={containerRef} className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 flex overflow-hidden">
        {/* Main Viewer */}
        <div
          className="flex-1 relative overflow-hidden"
          style={{
            transform: !isVideo ? `scale(${zoom})` : undefined,
            transformOrigin: "center center",
            transition: "transform 0.2s ease-out",
          }}
        >
          {file.type === "image" ? (
            <ImageViewer
              file={file}
              annotations={annotations}
              isOwner={isOwner}
              onAnnotationClick={handleAnnotationClick}
              highlightedAnnotationId={highlightedAnnotationId}
            />
          ) : (
            <VideoViewer
              file={file}
              annotations={annotations}
              isOwner={isOwner}
              onAnnotationClick={handleAnnotationClick}
            />
          )}

          {/* File navigation indicators */}
          {prevFileId && (
            <button
              onClick={handlePrevFile}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-bg-card/80 backdrop-blur-sm border border-border flex items-center justify-center text-text-muted hover:text-orange hover:border-orange/30 transition-all z-10"
              title="Fichier precedent (fleche gauche)"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5l-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          {nextFileId && (
            <button
              onClick={handleNextFile}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-bg-card/80 backdrop-blur-sm border border-border flex items-center justify-center text-text-muted hover:text-orange hover:border-orange/30 transition-all z-10"
              title="Fichier suivant (fleche droite)"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          {/* Zoom controls for images */}
          {!isVideo && (
            <div className="absolute bottom-4 left-4 flex items-center gap-2 z-10">
              <button
                onClick={handleZoomOut}
                className="w-8 h-8 rounded-lg bg-bg-card/80 backdrop-blur-sm border border-border flex items-center justify-center text-text-muted hover:text-text transition-colors"
                title="Zoom arriere (-)"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 8h8" strokeLinecap="round" />
                </svg>
              </button>
              <span className="text-xs text-text-muted bg-bg-card/80 backdrop-blur-sm border border-border rounded-lg px-2 py-1">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="w-8 h-8 rounded-lg bg-bg-card/80 backdrop-blur-sm border border-border flex items-center justify-center text-text-muted hover:text-text transition-colors"
                title="Zoom avant (+)"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 4v8M4 8h8" strokeLinecap="round" />
                </svg>
              </button>
              <button
                onClick={handleFitToScreen}
                className="w-8 h-8 rounded-lg bg-bg-card/80 backdrop-blur-sm border border-border flex items-center justify-center text-text-muted hover:text-text transition-colors"
                title="Ajuster a l'ecran (0)"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="2" y="2" width="12" height="12" rx="2" />
                  <path d="M5 8h6M8 5v6" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          )}

          {/* Fullscreen button */}
          <button
            onClick={handleFullscreen}
            className="absolute bottom-4 right-4 w-8 h-8 rounded-lg bg-bg-card/80 backdrop-blur-sm border border-border flex items-center justify-center text-text-muted hover:text-text transition-colors z-10"
            title="Plein ecran (F)"
          >
            {isFullscreen ? (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 12V9M4 12H7M4 12L7 9M12 4V7M12 4H9M12 4L9 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2 5V3a1 1 0 011-1h2M11 2h2a1 1 0 011 1v2M14 11v2a1 1 0 01-1 1h-2M5 14H3a1 1 0 01-1-1v-2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
        </div>

        {/* Annotations Sidebar */}
        <AnnotationsSidebar
          annotations={annotations}
          fileId={file.id}
          projectId={projectId}
          workspaceId={workspaceId}
          isOwner={isOwner}
        />
      </div>

      {/* Shortcuts bar at bottom */}
      <ViewerShortcutsBar isVideo={isVideo} />
    </div>
  );
}
