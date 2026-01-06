"use client";

import { useState } from "react";

interface FigmaImportInfo {
  figma_file_key: string;
  figma_file_name: string;
  figma_node_id: string;
  figma_node_name: string;
  figma_url: string;
  import_scale: number;
  import_format: string;
  last_synced_at: string;
}

interface FigmaBadgeProps {
  importInfo: FigmaImportInfo;
  onSync?: () => void;
  syncing?: boolean;
  compact?: boolean;
}

// Figma Logo SVG
function FigmaLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 38 57" className={className}>
      <path fill="#1abcfe" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z"/>
      <path fill="#0acf83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z"/>
      <path fill="#ff7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z"/>
      <path fill="#f24e1e" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z"/>
      <path fill="#a259ff" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z"/>
    </svg>
  );
}

export default function FigmaBadge({
  importInfo,
  onSync,
  syncing = false,
  compact = false,
}: FigmaBadgeProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (compact) {
    return (
      <a
        href={importInfo.figma_url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-gradient-to-r from-[#f24e1e]/10 to-[#a259ff]/10 hover:from-[#f24e1e]/20 hover:to-[#a259ff]/20 transition-colors"
        title="Ouvrir dans Figma"
      >
        <FigmaLogo className="w-3 h-3" />
        <span className="text-xs font-medium text-text-muted">Figma</span>
      </a>
    );
  }

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      {/* Badge */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#f24e1e]/10 to-[#a259ff]/10 border border-[#a259ff]/20">
        <FigmaLogo className="w-4 h-4" />
        <span className="text-sm font-medium">Importe de Figma</span>
      </div>

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute top-full left-0 mt-2 z-50 w-64 p-4 rounded-xl bg-bg-card border border-border shadow-lg">
          {/* Arrow */}
          <div className="absolute -top-2 left-4 w-4 h-4 bg-bg-card border-l border-t border-border rotate-45" />

          <div className="relative">
            {/* File info */}
            <div className="mb-3">
              <p className="text-xs text-text-muted mb-1">Fichier Figma</p>
              <p className="font-medium text-sm truncate">
                {importInfo.figma_file_name}
              </p>
            </div>

            {/* Frame info */}
            <div className="mb-3">
              <p className="text-xs text-text-muted mb-1">Frame</p>
              <p className="font-medium text-sm truncate">
                {importInfo.figma_node_name}
              </p>
            </div>

            {/* Import settings */}
            <div className="flex gap-4 mb-3 text-xs text-text-muted">
              <span>
                Resolution: <span className="text-text">{importInfo.import_scale}x</span>
              </span>
              <span>
                Format: <span className="text-text uppercase">{importInfo.import_format}</span>
              </span>
            </div>

            {/* Last sync */}
            <p className="text-xs text-text-muted mb-4">
              Synchro: {formatDate(importInfo.last_synced_at)}
            </p>

            {/* Actions */}
            <div className="flex gap-2">
              <a
                href={importInfo.figma_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-bg-subtle hover:bg-bg-elevated transition-colors text-sm"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="text-text-muted"
                >
                  <path
                    d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Ouvrir
              </a>

              {onSync && (
                <button
                  onClick={onSync}
                  disabled={syncing}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-orange/10 hover:bg-orange/20 text-orange transition-colors text-sm"
                >
                  {syncing ? (
                    <div className="w-4 h-4 border-2 border-orange/30 border-t-orange rounded-full animate-spin" />
                  ) : (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <path
                        d="M4 4v5h5M20 20v-5h-5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M20.49 9A9 9 0 005.64 5.64L4 7m16 10l-1.64 1.36A9 9 0 013.51 15"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  Sync
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * A simpler inline badge for file cards
 */
export function FigmaBadgeInline({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-gradient-to-r from-[#f24e1e]/10 to-[#a259ff]/10 hover:from-[#f24e1e]/20 hover:to-[#a259ff]/20 transition-colors text-xs"
      title="Ouvrir dans Figma"
      onClick={(e) => e.stopPropagation()}
    >
      <FigmaLogo className="w-3 h-3" />
      <span className="font-medium">Figma</span>
      <svg
        width="10"
        height="10"
        viewBox="0 0 24 24"
        fill="none"
        className="text-text-muted"
      >
        <path
          d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </a>
  );
}
