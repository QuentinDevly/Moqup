"use client";

import { useState, useRef, useEffect } from "react";
import type { FileVersion } from "@/types/database";

// =============================================================================
// TYPES
// =============================================================================

interface VersionSelectorProps {
  versions: FileVersion[];
  selectedVersion: FileVersion | null;
  otherSelectedVersion: FileVersion | null;
  label: string;
  position: "left" | "right";
  onChange: (version: FileVersion) => void;
  onSwap?: () => void;
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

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
  if (!bytes) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function VersionSelector({
  versions,
  selectedVersion,
  otherSelectedVersion,
  label,
  position,
  onChange,
  onSwap,
}: VersionSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredVersion, setHoveredVersion] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sort versions by version number (newest first)
  const sortedVersions = [...versions].sort(
    (a, b) => b.version_number - a.version_number
  );

  // Get current version (highest version number)
  const currentVersion = sortedVersions[0];

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const handleSelect = (version: FileVersion) => {
    onChange(version);
    setIsOpen(false);
  };

  const isDisabled = (version: FileVersion): boolean => {
    return version.id === otherSelectedVersion?.id;
  };

  const isCurrent = (version: FileVersion): boolean => {
    return version.id === currentVersion?.id;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Label */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-text-muted uppercase tracking-wider">
          {label}
        </span>
        {position === "left" && onSwap && (
          <button
            onClick={onSwap}
            className="p-1.5 rounded-lg hover:bg-bg-subtle transition-colors group"
            title="Echanger les versions (X)"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              className="text-text-muted group-hover:text-orange transition-colors"
            >
              <path
                d="M7 16l-4-4m0 0l4-4m-4 4h18M17 8l4 4m0 0l-4 4m4-4H3"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Selected Version Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full p-3 rounded-xl border-2 transition-all text-left ${
          isOpen
            ? "border-orange bg-orange/10"
            : "border-border hover:border-text-muted bg-bg-subtle"
        }`}
      >
        {selectedVersion ? (
          <div className="flex items-center gap-3">
            {/* Thumbnail */}
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-bg-elevated flex-shrink-0">
              <img
                src={selectedVersion.url}
                alt={`Version ${selectedVersion.version_number}`}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Version info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-orange">
                  v{selectedVersion.version_number}
                </span>
                {isCurrent(selectedVersion) && (
                  <span className="text-[10px] bg-orange/20 text-orange px-1.5 py-0.5 rounded-full font-medium">
                    Actuelle
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5">
                <span>{formatDate(selectedVersion.created_at)}</span>
                <span className="text-border">|</span>
                <span>{formatFileSize(selectedVersion.size)}</span>
              </div>
              {selectedVersion.changelog && (
                <p className="text-xs text-text-secondary mt-1 truncate">
                  {selectedVersion.changelog}
                </p>
              )}
            </div>

            {/* Chevron */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              className={`text-text-muted transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            >
              <path
                d="M6 9l6 6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 py-2 text-text-muted">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="text-sm">Selectionner une version</span>
          </div>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          className={`absolute z-50 mt-2 w-full bg-bg-card border border-border rounded-xl shadow-xl overflow-hidden ${
            position === "right" ? "right-0" : "left-0"
          }`}
        >
          {/* Quick Actions */}
          {currentVersion && selectedVersion?.id !== currentVersion.id && (
            <button
              onClick={() => handleSelect(currentVersion)}
              disabled={isDisabled(currentVersion)}
              className="w-full px-4 py-3 text-left bg-orange/10 hover:bg-orange/20 transition-colors border-b border-border disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-2">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="text-orange"
                >
                  <path
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="text-sm font-medium text-orange">
                  Comparer avec la version actuelle
                </span>
              </div>
            </button>
          )}

          {/* Version List */}
          <div className="max-h-80 overflow-y-auto">
            {sortedVersions.map((version) => {
              const disabled = isDisabled(version);
              const selected = selectedVersion?.id === version.id;
              const hovered = hoveredVersion === version.id;

              return (
                <button
                  key={version.id}
                  onClick={() => !disabled && handleSelect(version)}
                  onMouseEnter={() => setHoveredVersion(version.id)}
                  onMouseLeave={() => setHoveredVersion(null)}
                  disabled={disabled}
                  className={`w-full px-4 py-3 text-left transition-all ${
                    selected
                      ? "bg-orange/10"
                      : hovered && !disabled
                        ? "bg-bg-subtle"
                        : ""
                  } ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <div className="flex items-center gap-3">
                    {/* Thumbnail */}
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-bg-elevated flex-shrink-0 border border-border">
                      <img
                        src={version.url}
                        alt={`Version ${version.version_number}`}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Version info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-semibold ${selected ? "text-orange" : "text-text"}`}
                        >
                          Version {version.version_number}
                        </span>
                        {isCurrent(version) && (
                          <span className="text-[10px] bg-orange/20 text-orange px-1.5 py-0.5 rounded-full font-medium">
                            Actuelle
                          </span>
                        )}
                        {selected && (
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            className="text-orange ml-auto"
                          >
                            <path
                              d="M5 13l4 4L19 7"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5">
                        <span>{formatDate(version.created_at)}</span>
                        {version.uploaded_by && (
                          <>
                            <span className="text-border">|</span>
                            <span>{version.uploaded_by}</span>
                          </>
                        )}
                      </div>
                      {version.changelog && (
                        <p className="text-xs text-text-secondary mt-1 truncate">
                          {version.changelog}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Empty State */}
          {sortedVersions.length === 0 && (
            <div className="px-4 py-8 text-center text-text-muted">
              <p className="text-sm">Aucune version disponible</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
