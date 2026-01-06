"use client";

import { useState, useEffect } from "react";
import type { FileVersion } from "@/types/database";

// =============================================================================
// TYPES
// =============================================================================

interface DiffViewProps {
  versionA: FileVersion | null;
  versionB: FileVersion | null;
  diffImageUrl: string | null;
  diffPercentage: number | null;
  isCalculating: boolean;
  onCalculateDiff: () => void;
  zoom?: number;
}

type DiffViewMode = "diff" | "before" | "after" | "split";

// =============================================================================
// COMPONENT
// =============================================================================

export default function DiffView({
  versionA,
  versionB,
  diffImageUrl,
  diffPercentage,
  isCalculating,
  onCalculateDiff,
  zoom = 100,
}: DiffViewProps) {
  const [viewMode, setViewMode] = useState<DiffViewMode>("diff");
  const [imageLoadedA, setImageLoadedA] = useState(false);
  const [imageLoadedB, setImageLoadedB] = useState(false);
  const [diffImageLoaded, setDiffImageLoaded] = useState(false);

  // Reset image load states when versions change
  useEffect(() => {
    setImageLoadedA(false);
    setImageLoadedB(false);
    setDiffImageLoaded(false);
  }, [versionA?.id, versionB?.id]);

  // Get diff severity color
  const getDiffSeverityColor = (percentage: number): string => {
    if (percentage < 5) return "text-success";
    if (percentage < 20) return "text-warning";
    return "text-error";
  };

  const getDiffSeverityLabel = (percentage: number): string => {
    if (percentage < 5) return "Tres similaire";
    if (percentage < 20) return "Differences moderees";
    if (percentage < 50) return "Differences significatives";
    return "Tres different";
  };

  const renderContent = () => {
    if (!versionA || !versionB) {
      return (
        <div className="h-full flex items-center justify-center">
          <div className="text-center text-text-muted">
            <svg
              width="64"
              height="64"
              viewBox="0 0 24 24"
              fill="none"
              className="mx-auto mb-4 opacity-50"
            >
              <path
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <rect
                x="9"
                y="3"
                width="6"
                height="4"
                rx="1"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M9 12h6M12 9v6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <p className="text-lg font-medium mb-1">Mode Differences</p>
            <p className="text-sm">
              Selectionnez deux versions pour analyser les differences
            </p>
          </div>
        </div>
      );
    }

    if (isCalculating) {
      return (
        <div className="h-full flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-3 border-orange border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-lg font-medium text-text mb-1">Analyse en cours...</p>
            <p className="text-sm text-text-muted">
              Comparaison pixel par pixel des deux versions
            </p>
          </div>
        </div>
      );
    }

    if (!diffImageUrl && diffPercentage === null) {
      return (
        <div className="h-full flex items-center justify-center">
          <div className="text-center">
            <div className="w-20 h-20 rounded-2xl bg-orange/20 flex items-center justify-center mx-auto mb-4">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" className="text-orange">
                <path
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <rect
                  x="9"
                  y="3"
                  width="6"
                  height="4"
                  rx="1"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <p className="text-lg font-medium text-text mb-2">
              Pret a analyser les differences
            </p>
            <p className="text-sm text-text-muted mb-4">
              Compare v{versionA.version_number} avec v{versionB.version_number}
            </p>
            <button
              onClick={onCalculateDiff}
              className="px-6 py-3 bg-orange text-black font-medium rounded-xl hover:bg-orange-hover transition-colors shadow-[0_4px_20px_rgba(255,102,0,0.3)]"
            >
              Lancer l&apos;analyse
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="h-full flex flex-col">
        {/* View mode toggle */}
        <div className="px-4 py-2 bg-bg-elevated/50 border-b border-border">
          <div className="flex items-center justify-center gap-2">
            {(["diff", "before", "after", "split"] as DiffViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  viewMode === mode
                    ? "bg-orange text-black"
                    : "text-text-muted hover:text-text hover:bg-bg-subtle"
                }`}
              >
                {mode === "diff" && "Differences"}
                {mode === "before" && `Avant (v${versionA.version_number})`}
                {mode === "after" && `Apres (v${versionB.version_number})`}
                {mode === "split" && "Cote a cote"}
              </button>
            ))}
          </div>
        </div>

        {/* Image display */}
        <div className="flex-1 overflow-auto flex items-center justify-center p-4">
          <div
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: "center center",
            }}
          >
            {viewMode === "diff" && (
              <div className="relative">
                <img
                  src={diffImageUrl!}
                  alt="Differences"
                  className={`max-w-full max-h-[calc(100vh-400px)] object-contain rounded-lg shadow-lg transition-opacity ${
                    diffImageLoaded ? "opacity-100" : "opacity-0"
                  }`}
                  onLoad={() => setDiffImageLoaded(true)}
                  draggable={false}
                />
                {!diffImageLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center bg-bg-elevated rounded-xl">
                    <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
            )}

            {viewMode === "before" && (
              <div className="relative">
                <img
                  src={versionA.url}
                  alt={`Version ${versionA.version_number}`}
                  className={`max-w-full max-h-[calc(100vh-400px)] object-contain rounded-lg shadow-lg transition-opacity ${
                    imageLoadedA ? "opacity-100" : "opacity-0"
                  }`}
                  onLoad={() => setImageLoadedA(true)}
                  draggable={false}
                />
              </div>
            )}

            {viewMode === "after" && (
              <div className="relative">
                <img
                  src={versionB.url}
                  alt={`Version ${versionB.version_number}`}
                  className={`max-w-full max-h-[calc(100vh-400px)] object-contain rounded-lg shadow-lg transition-opacity ${
                    imageLoadedB ? "opacity-100" : "opacity-0"
                  }`}
                  onLoad={() => setImageLoadedB(true)}
                  draggable={false}
                />
              </div>
            )}

            {viewMode === "split" && (
              <div className="flex gap-4">
                <div className="relative">
                  <div className="absolute top-2 left-2 px-2 py-1 bg-black/70 backdrop-blur-sm rounded text-xs font-medium text-orange z-10">
                    v{versionA.version_number}
                  </div>
                  <img
                    src={versionA.url}
                    alt={`Version ${versionA.version_number}`}
                    className="max-w-[45vw] max-h-[calc(100vh-400px)] object-contain rounded-lg shadow-lg"
                    draggable={false}
                  />
                </div>
                <div className="relative">
                  <div className="absolute top-2 left-2 px-2 py-1 bg-black/70 backdrop-blur-sm rounded text-xs font-medium text-orange z-10">
                    v{versionB.version_number}
                  </div>
                  <img
                    src={versionB.url}
                    alt={`Version ${versionB.version_number}`}
                    className="max-w-[45vw] max-h-[calc(100vh-400px)] object-contain rounded-lg shadow-lg"
                    draggable={false}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-bg-elevated/20 rounded-xl overflow-hidden border border-border">
      {/* Main content */}
      <div className="flex-1 relative">
        {renderContent()}
      </div>

      {/* Diff stats footer */}
      {diffPercentage !== null && (
        <div className="px-6 py-4 bg-bg-card/50 border-t border-border">
          <div className="flex items-center justify-between">
            {/* Diff percentage display */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  className={getDiffSeverityColor(diffPercentage)}
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="M12 6v6l4 2"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className={`text-2xl font-bold ${getDiffSeverityColor(diffPercentage)}`}>
                  {diffPercentage.toFixed(2)}%
                </span>
              </div>
              <div className="text-sm">
                <p className={`font-medium ${getDiffSeverityColor(diffPercentage)}`}>
                  {getDiffSeverityLabel(diffPercentage)}
                </p>
                <p className="text-text-muted text-xs">
                  Pourcentage de pixels differents
                </p>
              </div>
            </div>

            {/* Visual indicator */}
            <div className="flex-1 max-w-md mx-8">
              <div className="h-3 bg-bg-subtle rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    diffPercentage < 5
                      ? "bg-success"
                      : diffPercentage < 20
                        ? "bg-warning"
                        : "bg-error"
                  }`}
                  style={{ width: `${Math.min(100, diffPercentage)}%` }}
                />
              </div>
              <div className="flex justify-between mt-1 text-[10px] text-text-muted">
                <span>Identique</span>
                <span>Different</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={onCalculateDiff}
                className="px-4 py-2 text-sm font-medium text-text-muted hover:text-text bg-bg-subtle hover:bg-bg-elevated rounded-lg transition-colors"
              >
                Recalculer
              </button>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-center gap-6 text-xs text-text-muted">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-[rgb(255,0,128)]" />
              <span>Zones modifiees</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-[rgba(128,128,128,0.4)]" />
              <span>Zones identiques</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
