"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { FileVersion } from "@/types/database";
import { ComparisonModal } from "./comparison";

interface VersionHistoryProps {
  fileId: string;
  versions: FileVersion[];
  currentVersionId: string | null;
  onVersionSelect?: (version: FileVersion) => void;
  onClose?: () => void;
  isOwner?: boolean;
  compact?: boolean;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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

export default function VersionHistory({
  fileId,
  versions,
  currentVersionId,
  onVersionSelect,
  onClose,
  isOwner = false,
  compact = false,
}: VersionHistoryProps) {
  const [restoring, setRestoring] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState<FileVersion | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  // Trier les versions par numero decroissant (plus recente en premier)
  const sortedVersions = [...versions].sort(
    (a, b) => b.version_number - a.version_number
  );

  const handleRestore = async (version: FileVersion) => {
    if (!isOwner) return;

    const confirmed = confirm(
      `Restaurer la version ${version.version_number} ? Cette action creera une nouvelle version avec le contenu de la v${version.version_number}.`
    );
    if (!confirmed) return;

    setRestoring(version.id);

    try {
      // Creer une nouvelle version basee sur l'ancienne
      const { error } = await supabase.from("file_versions").insert({
        file_id: fileId,
        url: version.url,
        size: version.size,
        uploaded_by: version.uploaded_by,
        changelog: `Restauration de la version ${version.version_number}`,
      });

      if (error) throw error;

      router.refresh();
      onClose?.();
    } catch (error) {
      console.error("Restore error:", error);
      alert("Erreur lors de la restauration");
    } finally {
      setRestoring(null);
    }
  };

  const handleView = (version: FileVersion) => {
    if (onVersionSelect) {
      onVersionSelect(version);
    } else {
      setPreviewVersion(version);
    }
  };

  // Mode compact (pour sidebar ou dropdown)
  if (compact) {
    return (
      <div className="space-y-2">
        {sortedVersions.map((version) => {
          const isCurrent = version.id === currentVersionId;
          return (
            <button
              key={version.id}
              onClick={() => handleView(version)}
              className={`w-full text-left p-3 rounded-xl transition-all ${
                isCurrent
                  ? "bg-orange/10 border border-orange/30"
                  : "hover:bg-bg-subtle border border-transparent"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      isCurrent ? "text-orange" : "text-text"
                    }`}
                  >
                    v{version.version_number}
                  </span>
                  {isCurrent && (
                    <span className="text-[10px] bg-orange/20 text-orange px-1.5 py-0.5 rounded-full font-medium">
                      Actuelle
                    </span>
                  )}
                </div>
                <span className="text-xs text-text-muted">
                  {formatDate(version.created_at)}
                </span>
              </div>
              {version.changelog && (
                <p className="text-xs text-text-muted mt-1 line-clamp-1">
                  {version.changelog}
                </p>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <>
      <div className="bg-bg-card border border-border rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-text flex items-center gap-2">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                className="text-orange"
              >
                <path
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Historique des versions
            </h3>
            <p className="text-sm text-text-muted mt-0.5">
              {versions.length} version{versions.length > 1 ? "s" : ""}
            </p>
            {versions.length >= 2 && (
              <button
                onClick={() => setShowCompare(true)}
                className="mt-2 text-xs text-orange hover:underline flex items-center gap-1"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                  <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <rect x="9" y="3" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Comparer les versions
              </button>
            )}
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-bg-subtle flex items-center justify-center transition-colors"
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
          )}
        </div>

        {/* Version List */}
        <div className="divide-y divide-border max-h-[400px] overflow-y-auto">
          {sortedVersions.map((version, index) => {
            const isCurrent = version.id === currentVersionId;
            const isRestoring = restoring === version.id;

            return (
              <div
                key={version.id}
                className={`p-5 transition-colors ${
                  isCurrent ? "bg-orange/5" : "hover:bg-bg-subtle"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Version badge */}
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      isCurrent
                        ? "bg-orange/20 text-orange"
                        : "bg-bg-subtle text-text-secondary"
                    }`}
                  >
                    <span className="font-bold">v{version.version_number}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-text">
                        Version {version.version_number}
                      </span>
                      {isCurrent && (
                        <span className="text-xs bg-orange text-black px-2 py-0.5 rounded-full font-medium">
                          Actuelle
                        </span>
                      )}
                    </div>

                    {version.changelog && (
                      <p className="text-sm text-text-secondary mb-2">
                        {version.changelog}
                      </p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-text-muted">
                      <span className="flex items-center gap-1">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <path
                            d="M12 8v4l3 3"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                        </svg>
                        {formatDate(version.created_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <path
                            d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7c-2 0-3 1-3 3z"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                        </svg>
                        {formatFileSize(version.size)}
                      </span>
                      {version.uploaded_by && (
                        <span className="flex items-center gap-1">
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <circle
                              cx="12"
                              cy="7"
                              r="4"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <path
                              d="M5 21v-2a7 7 0 0114 0v2"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                          </svg>
                          {version.uploaded_by}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleView(version)}
                      className="px-3 py-1.5 text-sm font-medium rounded-lg border border-border hover:border-orange hover:text-orange transition-colors"
                    >
                      Voir
                    </button>
                    {isOwner && !isCurrent && (
                      <button
                        onClick={() => handleRestore(version)}
                        disabled={isRestoring}
                        className="px-3 py-1.5 text-sm font-medium rounded-lg bg-bg-subtle hover:bg-orange/10 hover:text-orange transition-colors disabled:opacity-50"
                      >
                        {isRestoring ? "..." : "Restaurer"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {versions.length === 0 && (
          <div className="p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-bg-subtle flex items-center justify-center mx-auto mb-4">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <p className="text-text-secondary font-medium">
              Aucun historique de version
            </p>
            <p className="text-sm text-text-muted mt-1">
              Les versions seront enregistrees lors des mises a jour
            </p>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewVersion && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="relative max-w-4xl w-full max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="bg-bg-card border border-border rounded-t-2xl p-4 flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-text">
                  Version {previewVersion.version_number}
                </h4>
                <p className="text-sm text-text-muted">
                  {formatDate(previewVersion.created_at)}
                  {previewVersion.changelog && ` - ${previewVersion.changelog}`}
                </p>
              </div>
              <button
                onClick={() => setPreviewVersion(null)}
                className="w-10 h-10 rounded-xl hover:bg-bg-subtle flex items-center justify-center transition-colors"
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
            </div>

            {/* Image/Video Preview */}
            <div className="bg-bg-elevated border-x border-b border-border rounded-b-2xl flex-1 overflow-hidden flex items-center justify-center">
              {previewVersion.url.match(/\.(mp4|webm|mov)$/i) ? (
                <video
                  src={previewVersion.url}
                  controls
                  className="max-w-full max-h-[70vh] object-contain"
                />
              ) : (
                <img
                  src={previewVersion.url}
                  alt={`Version ${previewVersion.version_number}`}
                  className="max-w-full max-h-[70vh] object-contain"
                />
              )}
            </div>

            {/* Footer actions */}
            {isOwner && previewVersion.id !== currentVersionId && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
                <button
                  onClick={() => {
                    handleRestore(previewVersion);
                    setPreviewVersion(null);
                  }}
                  disabled={restoring === previewVersion.id}
                  className="px-6 py-3 bg-orange text-black font-medium rounded-xl hover:bg-orange-hover transition-colors shadow-[0_4px_20px_rgba(255,102,0,0.4)]"
                >
                  Restaurer cette version
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Version Compare Modal */}
      {showCompare && (
        <ComparisonModal
          isOpen={showCompare}
          versions={versions}
          onClose={() => setShowCompare(false)}
        />
      )}
    </>
  );
}
