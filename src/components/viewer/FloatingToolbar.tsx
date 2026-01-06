"use client";

import { useState } from "react";
import ZoomControls from "./ZoomControls";
import type { ZoomState, FileStatus } from "./types";

interface FloatingToolbarProps {
  // File info
  fileName: string;
  fileStatus: FileStatus;
  fileType: "image" | "video" | "pdf";

  // Zoom (for images and PDFs)
  zoom?: ZoomState;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onZoomSet?: (scale: number) => void;
  onZoomFit?: () => void;
  onZoomReset?: () => void;

  // Fullscreen
  isFullscreen: boolean;
  onToggleFullscreen: () => void;

  // Actions
  onDownload: () => void;
  onShare?: () => void;

  // Status actions (if owner)
  isOwner?: boolean;
  onApprove?: () => void;
  onReject?: () => void;
  onStatusChange?: (status: FileStatus) => void;

  // Visibility
  visible?: boolean;
  className?: string;
}

const STATUS_CONFIG = {
  draft: { label: "Brouillon", color: "bg-gray-500/20 text-gray-400", icon: "M" },
  review: { label: "En review", color: "bg-yellow-500/20 text-yellow-400", icon: "R" },
  approved: { label: "Valide", color: "bg-green-500/20 text-green-400", icon: "V" },
  rejected: { label: "Modifications", color: "bg-red-500/20 text-red-400", icon: "X" },
};

export default function FloatingToolbar({
  fileName,
  fileStatus,
  fileType,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomSet,
  onZoomFit,
  onZoomReset,
  isFullscreen,
  onToggleFullscreen,
  onDownload,
  onShare,
  isOwner = false,
  onApprove,
  onReject,
  onStatusChange,
  visible = true,
  className = "",
}: FloatingToolbarProps) {
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const statusConfig = STATUS_CONFIG[fileStatus];

  const showZoomControls = fileType !== "video" && zoom && onZoomIn && onZoomOut && onZoomSet && onZoomFit && onZoomReset;

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      } ${className}`}
    >
      <div className="flex items-center gap-3 bg-bg-card/95 backdrop-blur-xl border border-border rounded-2xl px-4 py-2.5 shadow-2xl">
        {/* File name & status */}
        <div className="flex items-center gap-2 pr-3 border-r border-border">
          {/* File type icon */}
          {fileType === "image" && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-orange">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          )}
          {fileType === "video" && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-orange">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="M10 9l5 3-5 3V9z" fill="currentColor" />
            </svg>
          )}
          {fileType === "pdf" && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-orange">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          )}

          <span className="text-sm font-medium text-text max-w-[150px] truncate">{fileName}</span>

          {/* Status badge */}
          <div className="relative">
            <button
              onClick={() => isOwner && setShowStatusMenu(!showStatusMenu)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig.color} ${
                isOwner ? "cursor-pointer hover:opacity-80" : ""
              }`}
            >
              {statusConfig.label}
            </button>

            {/* Status dropdown */}
            {showStatusMenu && isOwner && (
              <div className="absolute bottom-full left-0 mb-2 bg-bg-card border border-border rounded-xl shadow-xl py-1 min-w-[140px]">
                {(Object.keys(STATUS_CONFIG) as FileStatus[]).map((status) => (
                  <button
                    key={status}
                    onClick={() => {
                      onStatusChange?.(status);
                      setShowStatusMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-sm text-left hover:bg-bg-subtle transition-colors flex items-center gap-2 ${
                      fileStatus === status ? "text-orange" : "text-text"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${STATUS_CONFIG[status].color.split(" ")[0]}`} />
                    {STATUS_CONFIG[status].label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Zoom controls (for images and PDFs) */}
        {showZoomControls && (
          <div className="flex items-center gap-2 pr-3 border-r border-border">
            <ZoomControls
              scale={zoom.scale}
              minScale={zoom.minScale}
              maxScale={zoom.maxScale}
              onZoomIn={onZoomIn}
              onZoomOut={onZoomOut}
              onZoomSet={onZoomSet}
              onZoomFit={onZoomFit}
              onZoomReset={onZoomReset}
            />
          </div>
        )}

        {/* Fullscreen toggle */}
        <button
          onClick={onToggleFullscreen}
          className="p-2 rounded-lg hover:bg-bg-subtle transition-colors text-text-muted hover:text-text"
          title={isFullscreen ? "Quitter le plein ecran (Echap)" : "Plein ecran (F)"}
        >
          {isFullscreen ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            </svg>
          )}
        </button>

        {/* Download button */}
        <button
          onClick={onDownload}
          className="p-2 rounded-lg hover:bg-bg-subtle transition-colors text-text-muted hover:text-text"
          title="Telecharger (D)"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        </button>

        {/* Share button */}
        {onShare && (
          <button
            onClick={onShare}
            className="p-2 rounded-lg hover:bg-bg-subtle transition-colors text-text-muted hover:text-text"
            title="Partager"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
          </button>
        )}

        {/* Approve/Reject buttons (for owner) */}
        {isOwner && (onApprove || onReject) && (
          <div className="flex items-center gap-1 pl-3 border-l border-border">
            {onReject && fileStatus !== "rejected" && (
              <button
                onClick={onReject}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors text-sm font-medium"
                title="Demander des modifications"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
                Rejeter
              </button>
            )}
            {onApprove && fileStatus !== "approved" && (
              <button
                onClick={onApprove}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors text-sm font-medium"
                title="Approuver"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Approuver
              </button>
            )}
          </div>
        )}
      </div>

      {/* Keyboard shortcuts hint */}
      <div className="text-center mt-2">
        <span className="text-xs text-text-muted bg-bg-card/80 backdrop-blur-sm px-2 py-1 rounded-lg">
          Double-clic pour zoom 100%/Adapter
        </span>
      </div>
    </div>
  );
}
