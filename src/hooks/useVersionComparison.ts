"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { FileVersion } from "@/types/database";

// =============================================================================
// TYPES
// =============================================================================

export type ComparisonMode = "side-by-side" | "slider" | "onion-skin" | "diff";

export interface ComparisonState {
  // Versions
  versionA: FileVersion | null;
  versionB: FileVersion | null;

  // Mode
  mode: ComparisonMode;

  // Slider mode
  sliderPosition: number;

  // Onion skin mode
  opacity: number;
  activeLayer: "A" | "B";

  // Diff mode
  diffPercentage: number | null;
  isCalculatingDiff: boolean;
  diffImageUrl: string | null;

  // Synchronized controls
  zoom: number;
  panX: number;
  panY: number;
  syncScroll: boolean;
  syncZoom: boolean;

  // UI state
  showAnnotations: boolean;
  isFullscreen: boolean;
}

export interface ComparisonActions {
  // Version selection
  setVersionA: (version: FileVersion | null) => void;
  setVersionB: (version: FileVersion | null) => void;
  swapVersions: () => void;

  // Mode switching
  setMode: (mode: ComparisonMode) => void;

  // Slider controls
  setSliderPosition: (position: number) => void;

  // Onion skin controls
  setOpacity: (opacity: number) => void;
  setActiveLayer: (layer: "A" | "B") => void;
  toggleActiveLayer: () => void;

  // View controls
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  resetView: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  fitToScreen: () => void;

  // Sync toggles
  toggleSyncScroll: () => void;
  toggleSyncZoom: () => void;

  // Annotations
  toggleAnnotations: () => void;

  // Fullscreen
  toggleFullscreen: () => void;

  // Diff calculation
  calculateDiff: () => Promise<void>;

  // Export
  exportComparison: () => Promise<Blob | null>;
}

export interface UseVersionComparisonOptions {
  versions: FileVersion[];
  initialVersionAId?: string;
  initialVersionBId?: string;
  initialMode?: ComparisonMode;
}

export interface UseVersionComparisonReturn {
  state: ComparisonState;
  actions: ComparisonActions;
  availableVersions: FileVersion[];
  canCompare: boolean;
}

// =============================================================================
// HOOK
// =============================================================================

export function useVersionComparison({
  versions,
  initialVersionAId,
  initialVersionBId,
  initialMode = "slider",
}: UseVersionComparisonOptions): UseVersionComparisonReturn {
  // Sort versions by version number (newest first)
  const sortedVersions = [...versions].sort(
    (a, b) => b.version_number - a.version_number
  );

  // Initialize versions
  const getInitialVersionA = (): FileVersion | null => {
    if (initialVersionAId) {
      return versions.find((v) => v.id === initialVersionAId) || null;
    }
    // Default to second newest (or oldest if only 2)
    return sortedVersions.length > 1 ? sortedVersions[1] : null;
  };

  const getInitialVersionB = (): FileVersion | null => {
    if (initialVersionBId) {
      return versions.find((v) => v.id === initialVersionBId) || null;
    }
    // Default to newest
    return sortedVersions.length > 0 ? sortedVersions[0] : null;
  };

  // State
  const [versionA, setVersionA] = useState<FileVersion | null>(getInitialVersionA);
  const [versionB, setVersionB] = useState<FileVersion | null>(getInitialVersionB);
  const [mode, setMode] = useState<ComparisonMode>(initialMode);
  const [sliderPosition, setSliderPosition] = useState(50);
  const [opacity, setOpacity] = useState(50);
  const [activeLayer, setActiveLayer] = useState<"A" | "B">("B");
  const [diffPercentage, setDiffPercentage] = useState<number | null>(null);
  const [isCalculatingDiff, setIsCalculatingDiff] = useState(false);
  const [diffImageUrl, setDiffImageUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [syncScroll, setSyncScroll] = useState(true);
  const [syncZoom, setSyncZoom] = useState(true);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Refs for diff calculation
  const diffCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Calculate diff between two images
  const calculateDiff = useCallback(async () => {
    if (!versionA || !versionB) return;

    setIsCalculatingDiff(true);
    setDiffPercentage(null);
    setDiffImageUrl(null);

    try {
      // Load both images
      const [imgA, imgB] = await Promise.all([
        loadImage(versionA.url),
        loadImage(versionB.url),
      ]);

      // Create canvas for comparison
      const canvas = document.createElement("canvas");
      const width = Math.max(imgA.width, imgB.width);
      const height = Math.max(imgA.height, imgB.height);
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not get canvas context");

      // Draw image A
      ctx.drawImage(imgA, 0, 0);
      const dataA = ctx.getImageData(0, 0, width, height);

      // Clear and draw image B
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(imgB, 0, 0);
      const dataB = ctx.getImageData(0, 0, width, height);

      // Create diff image data
      const diffData = ctx.createImageData(width, height);
      let diffPixels = 0;
      const totalPixels = width * height;

      // Compare pixels
      for (let i = 0; i < dataA.data.length; i += 4) {
        const rA = dataA.data[i];
        const gA = dataA.data[i + 1];
        const bA = dataA.data[i + 2];
        const aA = dataA.data[i + 3];

        const rB = dataB.data[i];
        const gB = dataB.data[i + 1];
        const bB = dataB.data[i + 2];
        const aB = dataB.data[i + 3];

        // Calculate color difference
        const diff =
          Math.abs(rA - rB) +
          Math.abs(gA - gB) +
          Math.abs(bA - bB) +
          Math.abs(aA - aB);

        // Threshold for considering pixels different
        const threshold = 30;

        if (diff > threshold) {
          // Highlight differences in red/magenta
          diffData.data[i] = 255; // R
          diffData.data[i + 1] = 0; // G
          diffData.data[i + 2] = 128; // B
          diffData.data[i + 3] = 200; // A
          diffPixels++;
        } else {
          // Keep original but dimmed
          diffData.data[i] = Math.round((rA + rB) / 2);
          diffData.data[i + 1] = Math.round((gA + gB) / 2);
          diffData.data[i + 2] = Math.round((bA + bB) / 2);
          diffData.data[i + 3] = 100;
        }
      }

      // Put diff image on canvas
      ctx.putImageData(diffData, 0, 0);

      // Calculate percentage
      const percentage = (diffPixels / totalPixels) * 100;
      setDiffPercentage(Math.round(percentage * 100) / 100);

      // Convert to data URL
      const dataUrl = canvas.toDataURL("image/png");
      setDiffImageUrl(dataUrl);

      diffCanvasRef.current = canvas;
    } catch (error) {
      console.error("Error calculating diff:", error);
      setDiffPercentage(null);
    } finally {
      setIsCalculatingDiff(false);
    }
  }, [versionA, versionB]);

  // Auto-calculate diff when entering diff mode
  useEffect(() => {
    if (mode === "diff" && versionA && versionB && diffPercentage === null) {
      calculateDiff();
    }
  }, [mode, versionA, versionB, diffPercentage, calculateDiff]);

  // Reset diff when versions change
  useEffect(() => {
    setDiffPercentage(null);
    setDiffImageUrl(null);
  }, [versionA?.id, versionB?.id]);

  // Actions
  const swapVersions = useCallback(() => {
    setVersionA(versionB);
    setVersionB(versionA);
  }, [versionA, versionB]);

  const toggleActiveLayer = useCallback(() => {
    setActiveLayer((prev) => (prev === "A" ? "B" : "A"));
  }, []);

  const setPan = useCallback((x: number, y: number) => {
    setPanX(x);
    setPanY(y);
  }, []);

  const resetView = useCallback(() => {
    setZoom(100);
    setPanX(0);
    setPanY(0);
  }, []);

  const zoomIn = useCallback(() => {
    setZoom((prev) => Math.min(prev + 25, 400));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((prev) => Math.max(prev - 25, 25));
  }, []);

  const fitToScreen = useCallback(() => {
    setZoom(100);
    setPanX(0);
    setPanY(0);
  }, []);

  const toggleSyncScroll = useCallback(() => {
    setSyncScroll((prev) => !prev);
  }, []);

  const toggleSyncZoom = useCallback(() => {
    setSyncZoom((prev) => !prev);
  }, []);

  const toggleAnnotations = useCallback(() => {
    setShowAnnotations((prev) => !prev);
  }, []);

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
  }, []);

  // Export comparison as image
  const exportComparison = useCallback(async (): Promise<Blob | null> => {
    try {
      // Use html2canvas if available, or canvas API
      const container = document.getElementById("comparison-container");
      if (!container) return null;

      // Dynamic import html2canvas
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(container, {
        backgroundColor: "#000",
        scale: 2,
      });

      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          resolve(blob);
        }, "image/png");
      });
    } catch (error) {
      console.error("Error exporting comparison:", error);
      return null;
    }
  }, []);

  // Build state object
  const state: ComparisonState = {
    versionA,
    versionB,
    mode,
    sliderPosition,
    opacity,
    activeLayer,
    diffPercentage,
    isCalculatingDiff,
    diffImageUrl,
    zoom,
    panX,
    panY,
    syncScroll,
    syncZoom,
    showAnnotations,
    isFullscreen,
  };

  // Build actions object
  const actions: ComparisonActions = {
    setVersionA,
    setVersionB,
    swapVersions,
    setMode,
    setSliderPosition,
    setOpacity,
    setActiveLayer,
    toggleActiveLayer,
    setZoom,
    setPan,
    resetView,
    zoomIn,
    zoomOut,
    fitToScreen,
    toggleSyncScroll,
    toggleSyncZoom,
    toggleAnnotations,
    toggleFullscreen,
    calculateDiff,
    exportComparison,
  };

  return {
    state,
    actions,
    availableVersions: sortedVersions,
    canCompare: versions.length >= 2,
  };
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

// =============================================================================
// KEYBOARD SHORTCUTS HOOK FOR COMPARISON
// =============================================================================

export interface UseComparisonShortcutsOptions {
  onSwitchMode: (mode: ComparisonMode) => void;
  onSwapVersions: () => void;
  onToggleActiveLayer: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onClose: () => void;
  onExport?: () => void;
  enabled?: boolean;
}

export function useComparisonShortcuts({
  onSwitchMode,
  onSwapVersions,
  onToggleActiveLayer,
  onZoomIn,
  onZoomOut,
  onResetView,
  onClose,
  onExport,
  enabled = true,
}: UseComparisonShortcutsOptions) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case "1":
          e.preventDefault();
          onSwitchMode("side-by-side");
          break;
        case "2":
          e.preventDefault();
          onSwitchMode("slider");
          break;
        case "3":
          e.preventDefault();
          onSwitchMode("onion-skin");
          break;
        case "4":
          e.preventDefault();
          onSwitchMode("diff");
          break;
        case "s":
          e.preventDefault();
          onSwitchMode("slider");
          break;
        case "x":
          e.preventDefault();
          onSwapVersions();
          break;
        case "t":
          e.preventDefault();
          onToggleActiveLayer();
          break;
        case "+":
        case "=":
          e.preventDefault();
          onZoomIn();
          break;
        case "-":
          e.preventDefault();
          onZoomOut();
          break;
        case "0":
          e.preventDefault();
          onResetView();
          break;
        case "escape":
          e.preventDefault();
          onClose();
          break;
        case "e":
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            onExport?.();
          }
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    enabled,
    onSwitchMode,
    onSwapVersions,
    onToggleActiveLayer,
    onZoomIn,
    onZoomOut,
    onResetView,
    onClose,
    onExport,
  ]);
}

export default useVersionComparison;
