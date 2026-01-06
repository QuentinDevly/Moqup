"use client";

import { useEffect, useCallback, useState, type JSX } from "react";
import type { FileVersion, AnnotationWithReplies } from "@/types/database";
import {
  useVersionComparison,
  useComparisonShortcuts,
  type ComparisonMode,
} from "@/hooks/useVersionComparison";
import VersionSelector from "./VersionSelector";
import SideBySideView from "./SideBySideView";
import SliderView from "./SliderView";
import OnionSkinView from "./OnionSkinView";
import DiffView from "./DiffView";

// =============================================================================
// TYPES
// =============================================================================

interface ComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  versions: FileVersion[];
  annotations?: Record<string, AnnotationWithReplies[]>;
  initialVersionAId?: string;
  initialVersionBId?: string;
  initialMode?: ComparisonMode;
  onExport?: (blob: Blob) => void;
}

// =============================================================================
// MODE INFO
// =============================================================================

const modeInfo: Record<ComparisonMode, { label: string; icon: JSX.Element; shortcut: string }> = {
  "side-by-side": {
    label: "Cote a cote",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="8" height="18" rx="1" stroke="currentColor" strokeWidth="2" />
        <rect x="13" y="3" width="8" height="18" rx="1" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
    shortcut: "1",
  },
  slider: {
    label: "Slider",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
        <line x1="12" y1="3" x2="12" y2="21" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </svg>
    ),
    shortcut: "2",
  },
  "onion-skin": {
    label: "Superposition",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="2" />
        <rect
          x="7"
          y="7"
          width="14"
          height="14"
          rx="2"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="2 2"
        />
      </svg>
    ),
    shortcut: "3",
  },
  diff: {
    label: "Differences",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
        <path d="M8 12h8M12 8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    shortcut: "4",
  },
};

// =============================================================================
// COMPONENT
// =============================================================================

export default function ComparisonModal({
  isOpen,
  onClose,
  versions,
  annotations = {},
  initialVersionAId,
  initialVersionBId,
  initialMode,
  onExport,
}: ComparisonModalProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const { state, actions, availableVersions, canCompare } = useVersionComparison({
    versions,
    initialVersionAId,
    initialVersionBId,
    initialMode,
  });

  // Get annotations for selected versions
  const annotationsA = state.versionA ? annotations[state.versionA.id] || [] : [];
  const annotationsB = state.versionB ? annotations[state.versionB.id] || [] : [];

  // Handle export
  const handleExport = useCallback(async () => {
    setIsExporting(true);
    try {
      const blob = await actions.exportComparison();
      if (blob && onExport) {
        onExport(blob);
      } else if (blob) {
        // Download directly
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `comparison-v${state.versionA?.version_number}-v${state.versionB?.version_number}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error("Export failed:", error);
    } finally {
      setIsExporting(false);
    }
  }, [actions, onExport, state.versionA, state.versionB]);

  // Keyboard shortcuts
  useComparisonShortcuts({
    onSwitchMode: actions.setMode,
    onSwapVersions: actions.swapVersions,
    onToggleActiveLayer: actions.toggleActiveLayer,
    onZoomIn: actions.zoomIn,
    onZoomOut: actions.zoomOut,
    onResetView: actions.resetView,
    onClose,
    onExport: handleExport,
    enabled: isOpen,
  });

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Not enough versions
  if (!canCompare) {
    return (
      <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="card p-8 max-w-md text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange/20 flex items-center justify-center mx-auto mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
                stroke="var(--orange)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <rect x="9" y="3" width="6" height="4" rx="1" stroke="var(--orange)" strokeWidth="2" />
            </svg>
          </div>
          <h3 className="text-subtitle mb-2">Comparaison impossible</h3>
          <p className="text-text-muted mb-6">
            Il faut au moins 2 versions pour comparer.
          </p>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-orange text-black font-medium rounded-lg hover:bg-orange-hover transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-sm flex flex-col z-50">
      {/* Header */}
      <header className="border-b border-border bg-bg-card/90 backdrop-blur-xl shrink-0">
        <div className="px-6 h-16 flex items-center justify-between">
          {/* Left section */}
          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-xl hover:bg-bg-subtle flex items-center justify-center transition-colors"
              title="Fermer (Echap)"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <div>
              <h1 className="font-semibold text-lg">Comparaison de versions</h1>
              <p className="text-xs text-text-muted">
                {state.versionA && state.versionB
                  ? `v${state.versionA.version_number} vs v${state.versionB.version_number}`
                  : "Selectionnez deux versions"}
              </p>
            </div>
          </div>

          {/* Mode toggle */}
          <div className="flex items-center gap-1 bg-bg-subtle rounded-xl p-1">
            {(Object.keys(modeInfo) as ComparisonMode[]).map((m) => (
              <button
                key={m}
                onClick={() => actions.setMode(m)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  state.mode === m
                    ? "bg-orange text-black"
                    : "text-text-muted hover:text-text"
                }`}
                title={`${modeInfo[m].label} (${modeInfo[m].shortcut})`}
              >
                {modeInfo[m].icon}
                <span className="hidden sm:inline">{modeInfo[m].label}</span>
              </button>
            ))}
          </div>

          {/* Right section - controls */}
          <div className="flex items-center gap-2">
            {/* Zoom controls */}
            <div className="flex items-center gap-1 bg-bg-subtle rounded-lg px-2 py-1">
              <button
                onClick={actions.zoomOut}
                className="p-1.5 rounded hover:bg-bg-elevated transition-colors"
                title="Zoom - (-)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                  <path d="M21 21l-4.35-4.35M8 11h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
              <span className="text-xs font-medium min-w-[3rem] text-center">
                {state.zoom}%
              </span>
              <button
                onClick={actions.zoomIn}
                className="p-1.5 rounded hover:bg-bg-elevated transition-colors"
                title="Zoom + (+)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                  <path d="M21 21l-4.35-4.35M8 11h6M11 8v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
              <button
                onClick={actions.resetView}
                className="p-1.5 rounded hover:bg-bg-elevated transition-colors ml-1"
                title="Reset (0)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M21 12a9 9 0 11-6.219-8.56"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M21 3v6h-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {/* Sync toggles */}
            {state.mode === "side-by-side" && (
              <div className="flex items-center gap-1 bg-bg-subtle rounded-lg px-2 py-1">
                <button
                  onClick={actions.toggleSyncScroll}
                  className={`p-1.5 rounded transition-colors ${
                    state.syncScroll ? "text-orange" : "text-text-muted hover:text-text"
                  }`}
                  title="Synchroniser le defilement"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M7 16l-4-4m0 0l4-4m-4 4h18M17 8l4 4m0 0l-4 4m4-4H3"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <button
                  onClick={actions.toggleSyncZoom}
                  className={`p-1.5 rounded transition-colors ${
                    state.syncZoom ? "text-orange" : "text-text-muted hover:text-text"
                  }`}
                  title="Synchroniser le zoom"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                    <path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            )}

            {/* Annotations toggle */}
            <button
              onClick={actions.toggleAnnotations}
              className={`p-2 rounded-lg transition-colors ${
                state.showAnnotations
                  ? "bg-orange/20 text-orange"
                  : "bg-bg-subtle text-text-muted hover:text-text"
              }`}
              title="Afficher/masquer les annotations"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* Export button */}
            <button
              onClick={handleExport}
              disabled={isExporting || !state.versionA || !state.versionB}
              className="p-2 rounded-lg bg-bg-subtle text-text-muted hover:text-text transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Exporter (Cmd+E)"
            >
              {isExporting ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>

            {/* Help button */}
            <button
              onClick={() => setShowHelp(!showHelp)}
              className={`p-2 rounded-lg transition-colors ${
                showHelp
                  ? "bg-orange/20 text-orange"
                  : "bg-bg-subtle text-text-muted hover:text-text"
              }`}
              title="Aide (raccourcis clavier)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <path
                  d="M9 9a3 3 0 115.12 2.12c-.58.58-1.12 1.12-1.12 2.38M12 17h.01"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Version selectors */}
      <div className="border-b border-border bg-bg-card/50 px-6 py-4 flex items-center gap-6 shrink-0">
        <div className="flex-1">
          <VersionSelector
            versions={availableVersions}
            selectedVersion={state.versionA}
            otherSelectedVersion={state.versionB}
            label="Version A (Ancienne)"
            position="left"
            onChange={actions.setVersionA}
            onSwap={actions.swapVersions}
          />
        </div>

        <div className="flex items-center justify-center text-text-muted">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 12h14M12 5l7 7-7 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="flex-1">
          <VersionSelector
            versions={availableVersions}
            selectedVersion={state.versionB}
            otherSelectedVersion={state.versionA}
            label="Version B (Nouvelle)"
            position="right"
            onChange={actions.setVersionB}
          />
        </div>
      </div>

      {/* Main comparison area */}
      <div id="comparison-container" className="flex-1 p-4 overflow-hidden">
        {state.mode === "side-by-side" && (
          <SideBySideView
            versionA={state.versionA}
            versionB={state.versionB}
            annotationsA={annotationsA}
            annotationsB={annotationsB}
            showAnnotations={state.showAnnotations}
            syncScroll={state.syncScroll}
            syncZoom={state.syncZoom}
            zoom={state.zoom}
            onZoomChange={actions.setZoom}
          />
        )}

        {state.mode === "slider" && (
          <SliderView
            versionA={state.versionA}
            versionB={state.versionB}
            annotationsA={annotationsA}
            annotationsB={annotationsB}
            showAnnotations={state.showAnnotations}
            sliderPosition={state.sliderPosition}
            onSliderChange={actions.setSliderPosition}
            zoom={state.zoom}
          />
        )}

        {state.mode === "onion-skin" && (
          <OnionSkinView
            versionA={state.versionA}
            versionB={state.versionB}
            annotationsA={annotationsA}
            annotationsB={annotationsB}
            showAnnotations={state.showAnnotations}
            opacity={state.opacity}
            onOpacityChange={actions.setOpacity}
            activeLayer={state.activeLayer}
            onActiveLayerChange={actions.setActiveLayer}
            zoom={state.zoom}
          />
        )}

        {state.mode === "diff" && (
          <DiffView
            versionA={state.versionA}
            versionB={state.versionB}
            diffImageUrl={state.diffImageUrl}
            diffPercentage={state.diffPercentage}
            isCalculating={state.isCalculatingDiff}
            onCalculateDiff={actions.calculateDiff}
            zoom={state.zoom}
          />
        )}
      </div>

      {/* Help overlay */}
      {showHelp && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-bg-card border border-border rounded-2xl p-6 max-w-lg w-full mx-4 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Raccourcis clavier</h2>
              <button
                onClick={() => setShowHelp(false)}
                className="p-2 rounded-lg hover:bg-bg-subtle transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M18 6L6 18M6 6l12 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="text-sm">
                  <p className="font-medium mb-2 text-orange">Modes</p>
                  <div className="space-y-1.5 text-text-muted">
                    <div className="flex items-center justify-between">
                      <span>Cote a cote</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">1</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Slider</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">2</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Superposition</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">3</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Differences</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">4</kbd>
                    </div>
                  </div>
                </div>

                <div className="text-sm">
                  <p className="font-medium mb-2 text-orange">Actions</p>
                  <div className="space-y-1.5 text-text-muted">
                    <div className="flex items-center justify-between">
                      <span>Echanger versions</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">X</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Echanger couches</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">T</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Zoom +</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">+</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Zoom -</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">-</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Reset vue</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">0</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Fermer</span>
                      <kbd className="px-2 py-0.5 bg-bg-subtle rounded text-xs">Echap</kbd>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
