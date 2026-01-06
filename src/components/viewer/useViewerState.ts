"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import type { ZoomState, PanState, ViewerFile } from "./types";
import { clampZoom, ZOOM_PRESETS } from "./types";

interface UseViewerStateOptions {
  initialZoom?: number;
  minZoom?: number;
  maxZoom?: number;
  onFullscreenChange?: (isFullscreen: boolean) => void;
}

interface ViewerStateReturn {
  // Zoom
  zoom: ZoomState;
  setZoom: (scale: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomReset: () => void;
  zoomFit: () => void;
  zoomToPercent: (percent: number) => void;

  // Pan
  pan: PanState;
  setPan: (pan: Partial<PanState>) => void;
  resetPan: () => void;
  startDrag: (e: React.MouseEvent | React.TouchEvent) => void;
  onDrag: (e: React.MouseEvent | React.TouchEvent) => void;
  endDrag: () => void;

  // Fullscreen
  isFullscreen: boolean;
  toggleFullscreen: () => void;
  fullscreenRef: React.RefObject<HTMLDivElement | null>;

  // Navigation
  currentFileIndex: number;
  setCurrentFileIndex: (index: number) => void;
  goToNext: (files: ViewerFile[]) => void;
  goToPrev: (files: ViewerFile[]) => void;

  // UI
  showThumbnails: boolean;
  toggleThumbnails: () => void;
  showToolbar: boolean;
  setShowToolbar: (show: boolean) => void;

  // Wheel handler
  handleWheel: (e: React.WheelEvent) => void;
  handleDoubleClick: () => void;
}

export function useViewerState(options: UseViewerStateOptions = {}): ViewerStateReturn {
  const {
    initialZoom = 1,
    minZoom = 0.25,
    maxZoom = 4,
    onFullscreenChange,
  } = options;

  // Zoom state
  const [zoom, setZoomState] = useState<ZoomState>({
    scale: initialZoom,
    minScale: minZoom,
    maxScale: maxZoom,
    mode: "fit",
  });

  // Pan state
  const [pan, setPanState] = useState<PanState>({
    x: 0,
    y: 0,
    isDragging: false,
  });

  // Drag start position
  const dragStart = useRef({ x: 0, y: 0 });
  const panStart = useRef({ x: 0, y: 0 });

  // Fullscreen
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fullscreenRef = useRef<HTMLDivElement>(null);

  // Navigation
  const [currentFileIndex, setCurrentFileIndex] = useState(0);

  // UI
  const [showThumbnails, setShowThumbnails] = useState(true);
  const [showToolbar, setShowToolbar] = useState(true);

  // Is fit mode (100% or fit-to-screen)
  const [isFitMode, setIsFitMode] = useState(true);

  // Zoom functions
  const setZoom = useCallback((scale: number) => {
    setZoomState((prev) => ({
      ...prev,
      scale: clampZoom(scale, prev.minScale, prev.maxScale),
      mode: "custom",
    }));
    setIsFitMode(false);
  }, []);

  const zoomIn = useCallback(() => {
    setZoomState((prev) => {
      const currentIndex = ZOOM_PRESETS.findIndex((p) => p >= prev.scale * 100);
      const nextIndex = Math.min(currentIndex + 1, ZOOM_PRESETS.length - 1);
      const newScale = ZOOM_PRESETS[nextIndex === -1 ? ZOOM_PRESETS.length - 1 : nextIndex] / 100;
      return {
        ...prev,
        scale: clampZoom(newScale, prev.minScale, prev.maxScale),
        mode: "custom",
      };
    });
    setIsFitMode(false);
  }, []);

  const zoomOut = useCallback(() => {
    setZoomState((prev) => {
      const currentIndex = ZOOM_PRESETS.findIndex((p) => p >= prev.scale * 100);
      const prevIndex = Math.max((currentIndex === -1 ? ZOOM_PRESETS.length : currentIndex) - 1, 0);
      const newScale = ZOOM_PRESETS[prevIndex] / 100;
      return {
        ...prev,
        scale: clampZoom(newScale, prev.minScale, prev.maxScale),
        mode: "custom",
      };
    });
    setIsFitMode(false);
  }, []);

  const zoomReset = useCallback(() => {
    setZoomState((prev) => ({
      ...prev,
      scale: 1,
      mode: "custom",
    }));
    setPanState({ x: 0, y: 0, isDragging: false });
    setIsFitMode(true);
  }, []);

  const zoomFit = useCallback(() => {
    setZoomState((prev) => ({
      ...prev,
      scale: 1,
      mode: "fit",
    }));
    setPanState({ x: 0, y: 0, isDragging: false });
    setIsFitMode(true);
  }, []);

  const zoomToPercent = useCallback((percent: number) => {
    setZoomState((prev) => ({
      ...prev,
      scale: clampZoom(percent / 100, prev.minScale, prev.maxScale),
      mode: "custom",
    }));
    setIsFitMode(percent === 100);
  }, []);

  // Pan functions
  const setPan = useCallback((newPan: Partial<PanState>) => {
    setPanState((prev) => ({ ...prev, ...newPan }));
  }, []);

  const resetPan = useCallback(() => {
    setPanState({ x: 0, y: 0, isDragging: false });
  }, []);

  const startDrag = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (zoom.scale <= 1) return; // Only allow drag when zoomed in

    e.preventDefault();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    dragStart.current = { x: clientX, y: clientY };
    panStart.current = { x: pan.x, y: pan.y };
    setPanState((prev) => ({ ...prev, isDragging: true }));
  }, [zoom.scale, pan.x, pan.y]);

  const onDrag = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!pan.isDragging) return;

    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    const dx = clientX - dragStart.current.x;
    const dy = clientY - dragStart.current.y;

    setPanState((prev) => ({
      ...prev,
      x: panStart.current.x + dx,
      y: panStart.current.y + dy,
    }));
  }, [pan.isDragging]);

  const endDrag = useCallback(() => {
    setPanState((prev) => ({ ...prev, isDragging: false }));
  }, []);

  // Fullscreen
  const toggleFullscreen = useCallback(async () => {
    if (!fullscreenRef.current) return;

    try {
      if (!document.fullscreenElement) {
        await fullscreenRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen error:", err);
    }
  }, []);

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      const newIsFullscreen = !!document.fullscreenElement;
      setIsFullscreen(newIsFullscreen);
      onFullscreenChange?.(newIsFullscreen);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [onFullscreenChange]);

  // Navigation
  const goToNext = useCallback((files: ViewerFile[]) => {
    setCurrentFileIndex((prev) => (prev + 1) % files.length);
  }, []);

  const goToPrev = useCallback((files: ViewerFile[]) => {
    setCurrentFileIndex((prev) => (prev - 1 + files.length) % files.length);
  }, []);

  // UI toggles
  const toggleThumbnails = useCallback(() => {
    setShowThumbnails((prev) => !prev);
  }, []);

  // Wheel handler for zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setZoomState((prev) => ({
        ...prev,
        scale: clampZoom(prev.scale + delta, prev.minScale, prev.maxScale),
        mode: "custom",
      }));
      setIsFitMode(false);
    }
  }, []);

  // Double click handler
  const handleDoubleClick = useCallback(() => {
    if (isFitMode) {
      // Zoom to 100%
      setZoomState((prev) => ({
        ...prev,
        scale: 1,
        mode: "custom",
      }));
      setIsFitMode(false);
    } else {
      // Fit to screen
      zoomFit();
    }
  }, [isFitMode, zoomFit]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip if typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key) {
        case "+":
        case "=":
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            zoomIn();
          }
          break;
        case "-":
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            zoomOut();
          }
          break;
        case "0":
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            zoomReset();
          }
          break;
        case "Escape":
          if (isFullscreen) {
            document.exitFullscreen();
          }
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [zoomIn, zoomOut, zoomReset, isFullscreen]);

  return {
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
    startDrag,
    onDrag,
    endDrag,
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
  };
}
