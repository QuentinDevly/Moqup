"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import type { AnnotationWithReplies, FileVersion } from "@/types/database";
import type { ViewerFile, FileStatus, ZoomState, PanState } from "./types";
import { useViewerState } from "./useViewerState";
import FloatingToolbar from "./FloatingToolbar";
import FileNavigation from "./FileNavigation";

// Lazy load viewers for performance
const AdvancedImageViewer = dynamic(() => import("./AdvancedImageViewer"), {
  ssr: false,
  loading: () => <ViewerLoading />,
});

const AdvancedPDFViewer = dynamic(() => import("./AdvancedPDFViewer"), {
  ssr: false,
  loading: () => <ViewerLoading />,
});

const AdvancedVideoViewer = dynamic(() => import("./AdvancedVideoViewer"), {
  ssr: false,
  loading: () => <ViewerLoading />,
});

function ViewerLoading() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-bg-elevated">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-orange/30 border-t-orange rounded-full animate-spin" />
        <p className="text-text-muted">Chargement...</p>
      </div>
    </div>
  );
}

interface FileViewerProps {
  // Files to display
  files: ViewerFile[];
  initialFileIndex?: number;

  // Annotation handlers
  onAnnotationClick?: (annotation: AnnotationWithReplies) => void;
  highlightedAnnotationId?: string | null;

  // User context
  isOwner?: boolean;
  authorName?: string;

  // Status change handlers (for owner)
  onStatusChange?: (fileId: string, status: FileStatus) => void;
  onApprove?: (fileId: string) => void;
  onReject?: (fileId: string) => void;

  // Download/Share handlers
  onDownload?: (file: ViewerFile) => void;
  onShare?: (file: ViewerFile) => void;

  // Version handlers
  onVersionSelect?: (fileId: string, version: FileVersion) => void;
  previewingVersion?: FileVersion | null;

  // Styling
  className?: string;
  brandColor?: string;
}

export default function FileViewer({
  files,
  initialFileIndex = 0,
  onAnnotationClick,
  highlightedAnnotationId,
  isOwner = false,
  authorName = "Client",
  onStatusChange,
  onApprove,
  onReject,
  onDownload,
  onShare,
  onVersionSelect,
  previewingVersion,
  className = "",
  brandColor = "#ff6600",
}: FileViewerProps) {
  // Viewer state management
  const {
    zoom,
    setZoom,
    zoomIn,
    zoomOut,
    zoomReset,
    zoomFit,
    zoomToPercent,
    pan,
    setPan,
    resetPan,
    isFullscreen,
    toggleFullscreen,
    fullscreenRef,
    currentFileIndex,
    setCurrentFileIndex,
    goToNext,
    goToPrev,
    showThumbnails,
    toggleThumbnails,
    showToolbar,
    setShowToolbar,
    handleWheel,
    handleDoubleClick,
  } = useViewerState({
    onFullscreenChange: (fs) => {
      // Handle fullscreen change if needed
    },
  });

  // Initialize with provided index
  useEffect(() => {
    if (initialFileIndex >= 0 && initialFileIndex < files.length) {
      setCurrentFileIndex(initialFileIndex);
    }
  }, [initialFileIndex, files.length, setCurrentFileIndex]);

  // Current file
  const currentFile = files[currentFileIndex] || null;
  const displayUrl = previewingVersion?.url || currentFile?.url;

  // Auto-hide toolbar timer
  const hideToolbarTimer = useRef<NodeJS.Timeout | null>(null);

  // Reset hide timer on mouse movement
  const handleMouseMove = useCallback(() => {
    setShowToolbar(true);
    if (hideToolbarTimer.current) {
      clearTimeout(hideToolbarTimer.current);
    }
    hideToolbarTimer.current = setTimeout(() => {
      if (!isFullscreen) return; // Only auto-hide in fullscreen
      setShowToolbar(false);
    }, 3000);
  }, [isFullscreen, setShowToolbar]);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (hideToolbarTimer.current) {
        clearTimeout(hideToolbarTimer.current);
      }
    };
  }, []);

  // Download handler
  const handleDownload = useCallback(() => {
    if (!currentFile) return;

    if (onDownload) {
      onDownload(currentFile);
    } else {
      // Default download behavior
      const link = document.createElement("a");
      link.href = displayUrl || currentFile.url;
      link.download = currentFile.title;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }, [currentFile, displayUrl, onDownload]);

  // Share handler
  const handleShare = useCallback(() => {
    if (!currentFile || !onShare) return;
    onShare(currentFile);
  }, [currentFile, onShare]);

  // Status handlers
  const handleStatusChange = useCallback(
    (status: FileStatus) => {
      if (!currentFile || !onStatusChange) return;
      onStatusChange(currentFile.id, status);
    },
    [currentFile, onStatusChange]
  );

  const handleApprove = useCallback(() => {
    if (!currentFile || !onApprove) return;
    onApprove(currentFile.id);
  }, [currentFile, onApprove]);

  const handleReject = useCallback(() => {
    if (!currentFile || !onReject) return;
    onReject(currentFile.id);
  }, [currentFile, onReject]);

  // Zoom change handler
  const handleZoomChange = useCallback(
    (newZoom: Partial<ZoomState>) => {
      if (newZoom.scale !== undefined) {
        setZoom(newZoom.scale);
      }
    },
    [setZoom]
  );

  // Pan change handler
  const handlePanChange = useCallback(
    (newPan: Partial<PanState>) => {
      setPan(newPan);
    },
    [setPan]
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      // Global shortcuts
      switch (e.key) {
        case "d":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            handleDownload();
          }
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleDownload]);

  if (!currentFile) {
    return (
      <div className={`w-full h-full flex items-center justify-center bg-bg-elevated ${className}`}>
        <div className="text-center">
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="mx-auto mb-4 text-text-muted"
          >
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          <p className="text-text-muted">Aucun fichier a afficher</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={fullscreenRef}
      className={`relative w-full h-full bg-bg-elevated overflow-hidden ${className}`}
      onMouseMove={handleMouseMove}
      style={
        {
          "--brand-color": brandColor,
        } as React.CSSProperties
      }
    >
      {/* Version preview banner */}
      {previewingVersion && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-bg-card border border-border rounded-xl px-4 py-2 flex items-center gap-3 shadow-lg">
          <span className="text-sm">
            Apercu de la{" "}
            <span className="font-semibold text-orange">
              version {previewingVersion.version_number}
            </span>
          </span>
          <button
            onClick={() => onVersionSelect?.(currentFile.id, previewingVersion)}
            className="text-xs px-3 py-1 bg-orange text-black rounded-lg font-medium hover:bg-orange-hover transition-colors"
          >
            Revenir a l'actuelle
          </button>
        </div>
      )}

      {/* Main viewer */}
      <div className="w-full h-full">
        {currentFile.type === "image" && (
          <AdvancedImageViewer
            file={{
              id: currentFile.id,
              url: displayUrl || currentFile.url,
              title: currentFile.title,
            }}
            annotations={previewingVersion ? [] : currentFile.annotations}
            isOwner={isOwner}
            authorName={authorName}
            onAnnotationClick={onAnnotationClick}
            highlightedAnnotationId={highlightedAnnotationId}
            zoom={zoom}
            pan={pan}
            onZoomChange={handleZoomChange}
            onPanChange={handlePanChange}
            onDoubleClick={handleDoubleClick}
          />
        )}

        {currentFile.type === "pdf" && (
          <AdvancedPDFViewer
            file={{
              id: currentFile.id,
              url: displayUrl || currentFile.url,
              title: currentFile.title,
              pageCount: currentFile.pageCount,
            }}
            annotations={previewingVersion ? [] : currentFile.annotations}
            isOwner={isOwner}
            authorName={authorName}
            onAnnotationClick={onAnnotationClick}
            highlightedAnnotationId={highlightedAnnotationId}
            zoom={zoom}
            onZoomChange={handleZoomChange}
            isFullscreen={isFullscreen}
          />
        )}

        {currentFile.type === "video" && (
          <AdvancedVideoViewer
            file={{
              id: currentFile.id,
              url: displayUrl || currentFile.url,
              title: currentFile.title,
              duration: currentFile.duration,
            }}
            annotations={previewingVersion ? [] : currentFile.annotations}
            isOwner={isOwner}
            authorName={authorName}
            onAnnotationClick={onAnnotationClick}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
          />
        )}
      </div>

      {/* Floating Toolbar (for image and PDF) */}
      {currentFile.type !== "video" && (
        <FloatingToolbar
          fileName={currentFile.title}
          fileStatus={currentFile.status}
          fileType={currentFile.type}
          zoom={zoom}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onZoomSet={zoomToPercent}
          onZoomFit={zoomFit}
          onZoomReset={zoomReset}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onDownload={handleDownload}
          onShare={onShare ? handleShare : undefined}
          isOwner={isOwner}
          onApprove={onApprove ? handleApprove : undefined}
          onReject={onReject ? handleReject : undefined}
          onStatusChange={onStatusChange ? handleStatusChange : undefined}
          visible={showToolbar}
        />
      )}

      {/* File Navigation (if multiple files) */}
      {files.length > 1 && (
        <FileNavigation
          files={files}
          currentIndex={currentFileIndex}
          onNavigate={setCurrentFileIndex}
          onPrev={() => goToPrev(files)}
          onNext={() => goToNext(files)}
          showThumbnails={showThumbnails}
          onToggleThumbnails={toggleThumbnails}
        />
      )}

      {/* Fullscreen exit hint */}
      {isFullscreen && (
        <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-sm rounded-lg px-3 py-1.5 text-white text-xs z-50">
          Appuie sur{" "}
          <kbd className="px-1.5 py-0.5 bg-white/20 rounded mx-1">Echap</kbd>{" "}
          pour quitter le plein ecran
        </div>
      )}
    </div>
  );
}
