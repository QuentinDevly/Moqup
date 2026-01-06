"use client";

import { useState } from "react";
import type { FileVersion } from "@/types/database";

interface VersionTimelineProps {
  versions: FileVersion[];
  currentVersionId: string | null;
  onVersionSelect: (version: FileVersion) => void;
  onCompare?: (v1: FileVersion, v2: FileVersion) => void;
  brandColor?: string;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "A l'instant";
  if (diffMins < 60) return `Il y a ${diffMins} min`;
  if (diffHours < 24) return `Il y a ${diffHours}h`;
  if (diffDays < 7) return `Il y a ${diffDays}j`;

  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function VersionTimeline({
  versions,
  currentVersionId,
  onVersionSelect,
  onCompare,
  brandColor = "#ff6600",
}: VersionTimelineProps) {
  const [selectedForCompare, setSelectedForCompare] = useState<FileVersion | null>(null);

  const sortedVersions = [...versions].sort(
    (a, b) => b.version_number - a.version_number
  );

  const handleCompareClick = (version: FileVersion) => {
    if (!selectedForCompare) {
      setSelectedForCompare(version);
    } else if (selectedForCompare.id !== version.id && onCompare) {
      onCompare(selectedForCompare, version);
      setSelectedForCompare(null);
    } else {
      setSelectedForCompare(null);
    }
  };

  if (versions.length === 0) {
    return (
      <div className="text-center py-8">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
          style={{ backgroundColor: `${brandColor}15` }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              stroke={brandColor}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <p className="text-text-secondary font-medium">Version unique</p>
        <p className="text-sm text-text-muted mt-1">Aucun historique disponible</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {/* Compare mode hint */}
      {selectedForCompare && (
        <div
          className="mb-4 p-3 rounded-xl text-sm flex items-center justify-between"
          style={{ backgroundColor: `${brandColor}15` }}
        >
          <span className="text-text">
            Selectionnez une autre version pour comparer avec{" "}
            <span className="font-semibold" style={{ color: brandColor }}>
              v{selectedForCompare.version_number}
            </span>
          </span>
          <button
            onClick={() => setSelectedForCompare(null)}
            className="text-text-muted hover:text-text transition-colors"
          >
            Annuler
          </button>
        </div>
      )}

      {/* Timeline */}
      <div className="relative">
        {/* Timeline line */}
        <div
          className="absolute left-5 top-0 bottom-0 w-0.5"
          style={{ backgroundColor: `${brandColor}20` }}
        />

        {sortedVersions.map((version, index) => {
          const isCurrent = version.id === currentVersionId;
          const isSelected = selectedForCompare?.id === version.id;

          return (
            <div
              key={version.id}
              className={`relative pl-12 pb-6 ${index === sortedVersions.length - 1 ? "pb-0" : ""}`}
            >
              {/* Timeline dot */}
              <div
                className={`absolute left-3 top-1 w-4 h-4 rounded-full border-2 transition-all ${
                  isCurrent
                    ? "scale-125"
                    : isSelected
                    ? "scale-110"
                    : ""
                }`}
                style={{
                  backgroundColor: isCurrent ? brandColor : isSelected ? brandColor : "var(--bg-card)",
                  borderColor: brandColor,
                }}
              />

              {/* Version card */}
              <div
                className={`p-4 rounded-xl transition-all cursor-pointer ${
                  isCurrent
                    ? "border-2"
                    : isSelected
                    ? "border-2 border-dashed"
                    : "border border-border hover:border-opacity-50"
                }`}
                style={{
                  borderColor: isCurrent || isSelected ? brandColor : undefined,
                  backgroundColor: isCurrent ? `${brandColor}08` : undefined,
                }}
                onClick={() => onVersionSelect(version)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="font-semibold"
                        style={{ color: isCurrent ? brandColor : "var(--text)" }}
                      >
                        Version {version.version_number}
                      </span>
                      {isCurrent && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-medium text-black"
                          style={{ backgroundColor: brandColor }}
                        >
                          Actuelle
                        </span>
                      )}
                    </div>

                    {version.changelog && (
                      <p className="text-sm text-text-muted mb-2 line-clamp-2">
                        {version.changelog}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-xs text-text-muted">
                      <span className="flex items-center gap-1">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                          <path d="M12 8v4l3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        {formatDate(version.created_at)}
                      </span>
                      {version.size && (
                        <span className="flex items-center gap-1">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                            <path
                              d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7c-2 0-3 1-3 3z"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                          </svg>
                          {formatFileSize(version.size)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {onCompare && versions.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCompareClick(version);
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                          isSelected
                            ? "text-black"
                            : "border border-border hover:border-opacity-50 text-text-muted hover:text-text"
                        }`}
                        style={
                          isSelected
                            ? { backgroundColor: brandColor }
                            : undefined
                        }
                      >
                        {isSelected ? "Selectionnee" : "Comparer"}
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onVersionSelect(version);
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-border hover:text-white transition-colors"
                      style={{
                        borderColor: brandColor,
                        color: brandColor,
                      }}
                    >
                      Voir
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
