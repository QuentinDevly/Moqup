// Types for the advanced file viewer

import type { AnnotationWithReplies, FileVersion } from "@/types/database";

// File types supported by the viewer
export type FileType = "image" | "video" | "pdf";

// File status
export type FileStatus = "draft" | "review" | "approved" | "rejected";

// Viewer file interface
export interface ViewerFile {
  id: string;
  title: string;
  type: FileType;
  url: string;
  thumbnailUrl?: string | null;
  version: number;
  currentVersionId: string | null;
  status: FileStatus;
  duration?: number | null; // For videos
  pageCount?: number | null; // For PDFs
  annotations: AnnotationWithReplies[];
  versions?: FileVersion[];
}

// Zoom state
export interface ZoomState {
  scale: number;
  minScale: number;
  maxScale: number;
  mode: "fit" | "fill" | "custom";
}

// Pan state
export interface PanState {
  x: number;
  y: number;
  isDragging: boolean;
}

// Viewer state
export interface ViewerState {
  zoom: ZoomState;
  pan: PanState;
  isFullscreen: boolean;
  currentFileIndex: number;
  showThumbnails: boolean;
  showToolbar: boolean;
}

// Toolbar actions
export interface ToolbarActions {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onZoomFit: () => void;
  onZoomSet: (scale: number) => void;
  onToggleFullscreen: () => void;
  onDownload: () => void;
  onShare: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onStatusChange?: (status: FileStatus) => void;
}

// Navigation props
export interface NavigationProps {
  files: ViewerFile[];
  currentIndex: number;
  onNavigate: (index: number) => void;
  showThumbnails: boolean;
  onToggleThumbnails: () => void;
}

// Image viewer specific props
export interface ImageViewerAdvancedProps {
  file: ViewerFile;
  annotations: AnnotationWithReplies[];
  zoom: ZoomState;
  pan: PanState;
  onZoomChange: (zoom: ZoomState) => void;
  onPanChange: (pan: PanState) => void;
  onAnnotationClick?: (annotation: AnnotationWithReplies) => void;
  onAddAnnotation?: (x: number, y: number) => void;
  highlightedAnnotationId?: string | null;
  isOwner: boolean;
  authorName?: string;
}

// PDF viewer specific props
export interface PDFViewerAdvancedProps {
  file: ViewerFile;
  annotations: AnnotationWithReplies[];
  zoom: ZoomState;
  currentPage: number;
  onPageChange: (page: number) => void;
  onZoomChange: (zoom: ZoomState) => void;
  onAnnotationClick?: (annotation: AnnotationWithReplies) => void;
  onAddAnnotation?: (x: number, y: number, page: number) => void;
  highlightedAnnotationId?: string | null;
  isOwner: boolean;
  authorName?: string;
}

// Video viewer specific props
export interface VideoViewerAdvancedProps {
  file: ViewerFile;
  annotations: AnnotationWithReplies[];
  onAnnotationClick?: (annotation: AnnotationWithReplies) => void;
  onAddAnnotation?: (x: number, y: number, timestamp: number) => void;
  isOwner: boolean;
  authorName?: string;
}

// Video player extended controls
export interface VideoControls {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackSpeed: number;
  isFullscreen: boolean;
}

// Video marker for annotations on timeline
export interface VideoMarker {
  id: string;
  timestamp: number;
  color: string;
  label?: string;
}

// Keyboard shortcuts
export interface KeyboardShortcuts {
  zoomIn: string[];
  zoomOut: string[];
  zoomReset: string[];
  zoomFit: string[];
  fullscreen: string[];
  nextFile: string[];
  prevFile: string[];
  download: string[];
  close: string[];
}

// Default keyboard shortcuts
export const DEFAULT_SHORTCUTS: KeyboardShortcuts = {
  zoomIn: ["+", "="],
  zoomOut: ["-"],
  zoomReset: ["0"],
  zoomFit: ["f"],
  fullscreen: ["F11", "Enter"],
  nextFile: ["ArrowRight", "j"],
  prevFile: ["ArrowLeft", "k"],
  download: ["d"],
  close: ["Escape"],
};

// Zoom presets
export const ZOOM_PRESETS = [25, 50, 75, 100, 125, 150, 200, 300, 400] as const;

// Playback speed presets
export const PLAYBACK_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

// Frame step (in seconds) for frame-by-frame navigation
export const FRAME_STEP = 1 / 30; // Assuming 30fps

// Utility function to clamp zoom
export function clampZoom(scale: number, min: number, max: number): number {
  return Math.min(Math.max(scale, min), max);
}

// Utility to format zoom percentage
export function formatZoomPercent(scale: number): string {
  return `${Math.round(scale * 100)}%`;
}

// Utility to format time
export function formatTime(seconds: number): string {
  if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}
