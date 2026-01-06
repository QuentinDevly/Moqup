"use client";

import { useState } from "react";
import Link from "next/link";
import type { File, FileVersion } from "@/types/database";
import VersionHistory from "./VersionHistory";
import FileUploader from "./FileUploader";

interface FileWithAnnotations extends File {
  annotations: { count: number }[];
  versions?: FileVersion[];
}

export default function FileGrid({
  files,
  projectId,
}: {
  files: FileWithAnnotations[];
  projectId: string;
}) {
  const [showVersionHistory, setShowVersionHistory] = useState<string | null>(null);
  const [showVersionUpload, setShowVersionUpload] = useState<string | null>(null);

  const statusColors = {
    draft: "badge-muted",
    review: "badge-warning",
    approved: "badge-success",
    rejected: "badge-error",
  };

  const statusLabels = {
    draft: "Brouillon",
    review: "En review",
    approved: "Valide",
    rejected: "Refuse",
  };

  // Format duration as M:SS or H:MM:SS
  const formatDuration = (seconds: number | null): string => {
    if (!seconds || isNaN(seconds)) return "";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const selectedFile = showVersionHistory
    ? files.find((f) => f.id === showVersionHistory)
    : null;

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {files.map((file) => (
          <div key={file.id} className="group card card-interactive overflow-hidden relative">
            {/* Version upload dropdown */}
            {showVersionUpload === file.id && (
              <div className="absolute top-full left-0 right-0 z-20 mt-1 p-3 bg-bg-card border border-border rounded-xl shadow-xl">
                <FileUploader
                  projectId={projectId}
                  existingFiles={files}
                  targetFileId={file.id}
                  onVersionUploaded={() => setShowVersionUpload(null)}
                />
              </div>
            )}

            <Link href={`/projects/${projectId}/files/${file.id}`}>
              {/* Thumbnail */}
              <div className="aspect-video bg-bg-elevated relative overflow-hidden">
                {file.type === "image" ? (
                  <img
                    src={file.url}
                    alt={file.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : file.thumbnail_url ? (
                  <img
                    src={file.thumbnail_url}
                    alt={file.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-bg-card">
                    <div className="w-16 h-16 rounded-full bg-orange/20 flex items-center justify-center">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className="text-orange">
                        <path d="M8 5v14l11-7z" fill="currentColor"/>
                      </svg>
                    </div>
                  </div>
                )}

                {/* Video overlay */}
                {file.type === "video" && (
                  <>
                    {/* Play icon overlay */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                      <div className="w-14 h-14 rounded-full bg-orange/90 flex items-center justify-center shadow-lg">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="black">
                          <path d="M8 5v14l11-7z"/>
                        </svg>
                      </div>
                    </div>

                    {/* Video badge with duration */}
                    <div className="absolute bottom-3 right-3 px-3 py-1.5 bg-black/80 backdrop-blur-sm rounded-lg text-xs font-medium flex items-center gap-2">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="text-orange">
                        <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="2"/>
                        <path d="M10 9l5 3-5 3V9z" fill="currentColor"/>
                      </svg>
                      {file.duration ? (
                        <span>{formatDuration(file.duration)}</span>
                      ) : (
                        <span>Video</span>
                      )}
                    </div>

                    {/* Video type indicator */}
                    <div className="absolute top-3 left-3">
                      <div className="w-8 h-8 rounded-full bg-orange/90 flex items-center justify-center shadow-lg">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="black">
                          <path d="M8 5v14l11-7z"/>
                        </svg>
                      </div>
                    </div>
                  </>
                )}

                {/* Version badge - top right */}
                <div className="absolute top-3 right-3">
                  <span className="px-2 py-1 bg-black/70 backdrop-blur-sm rounded-lg text-xs font-medium text-orange">
                    v{file.version}
                  </span>
                </div>
              </div>

              {/* Info */}
              <div className="p-5">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {file.type === "video" && (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-orange shrink-0">
                        <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="2"/>
                        <path d="M10 9l5 3-5 3V9z" fill="currentColor"/>
                      </svg>
                    )}
                    <h3 className="font-semibold truncate group-hover:text-orange transition-colors">
                      {file.title}
                    </h3>
                  </div>
                  <span className={`badge text-[10px] shrink-0 ${statusColors[file.status as keyof typeof statusColors]}`}>
                    {statusLabels[file.status as keyof typeof statusLabels]}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm text-text-muted">
                  <span className="flex items-center gap-1">
                    <span className="text-orange">v</span>{file.version}
                  </span>
                  <span className="text-orange">-</span>
                  <span>{file.annotations?.[0]?.count || 0} annotations</span>
                  {file.type === "video" && file.duration && (
                    <>
                      <span className="text-orange">-</span>
                      <span className="flex items-center gap-1">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-orange">
                          <circle cx="12" cy="12" r="10"/>
                          <path d="M12 6v6l4 2"/>
                        </svg>
                        {formatDuration(file.duration)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </Link>

            {/* Action buttons - Version history and new version */}
            <div className="px-5 pb-4 pt-0 flex items-center gap-2 border-t border-border mt-0">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowVersionHistory(file.id);
                }}
                className="flex-1 py-2 px-3 text-xs font-medium text-text-muted hover:text-orange hover:bg-orange/5 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                title="Voir l'historique des versions"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Historique
                {file.versions && file.versions.length > 1 && (
                  <span className="text-[10px] bg-bg-subtle px-1.5 py-0.5 rounded-full">
                    {file.versions.length}
                  </span>
                )}
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowVersionUpload(showVersionUpload === file.id ? null : file.id);
                }}
                className="flex-1 py-2 px-3 text-xs font-medium text-text-muted hover:text-orange hover:bg-orange/5 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                title="Uploader une nouvelle version"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5v14M5 12l7-7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Nouvelle version
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Version History Modal */}
      {showVersionHistory && selectedFile && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="max-w-2xl w-full">
            <VersionHistory
              fileId={selectedFile.id}
              versions={selectedFile.versions || []}
              currentVersionId={selectedFile.current_version_id}
              onClose={() => setShowVersionHistory(null)}
              isOwner={true}
            />
          </div>
        </div>
      )}
    </>
  );
}
