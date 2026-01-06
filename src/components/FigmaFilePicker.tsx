"use client";

import { useState, useEffect, useCallback } from "react";

interface FigmaFile {
  key: string;
  name: string;
  thumbnailUrl: string;
  lastModified: string;
}

interface FigmaPage {
  id: string;
  name: string;
  frames: FigmaFrame[];
}

interface FigmaFrame {
  id: string;
  name: string;
  type: string;
  width?: number;
  height?: number;
}

interface FigmaFilePickerProps {
  onSelect: (selection: {
    fileKey: string;
    fileName: string;
    nodeIds: string[];
    nodeNames: Record<string, string>;
  }) => void;
  onCancel: () => void;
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

export default function FigmaFilePicker({ onSelect, onCancel }: FigmaFilePickerProps) {
  const [step, setStep] = useState<"files" | "frames">("files");
  const [files, setFiles] = useState<FigmaFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<FigmaFile | null>(null);
  const [pages, setPages] = useState<FigmaPage[]>([]);
  const [selectedFrames, setSelectedFrames] = useState<Map<string, string>>(new Map());
  const [searchQuery, setSearchQuery] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingFile, setLoadingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load recent files
  const loadFiles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : "";
      const response = await fetch(`/api/integrations/figma/files${params}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du chargement");
      }

      setFiles(data.files || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  // Load file details
  const loadFileDetails = async (fileKey: string) => {
    try {
      setLoadingFile(true);
      setError(null);

      const response = await fetch(`/api/integrations/figma/files?file_key=${fileKey}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du chargement");
      }

      setSelectedFile({
        key: data.file.key,
        name: data.file.name,
        thumbnailUrl: data.file.thumbnailUrl,
        lastModified: data.file.lastModified,
      });
      setPages(data.pages || []);
      setStep("frames");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoadingFile(false);
    }
  };

  // Load from URL
  const loadFromUrl = async () => {
    if (!urlInput.trim()) return;

    try {
      setLoadingFile(true);
      setError(null);

      const response = await fetch(
        `/api/integrations/figma/files?url=${encodeURIComponent(urlInput)}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "URL invalide");
      }

      setSelectedFile({
        key: data.file.key,
        name: data.file.name,
        thumbnailUrl: data.file.thumbnailUrl,
        lastModified: data.file.lastModified,
      });
      setPages(data.pages || []);

      // If a node was specified in the URL, pre-select it
      if (data.selectedNodeId) {
        const nodeId = data.selectedNodeId;
        for (const page of data.pages) {
          const frame = page.frames.find((f: FigmaFrame) => f.id === nodeId);
          if (frame) {
            setSelectedFrames(new Map([[nodeId, frame.name]]));
            break;
          }
        }
      }

      setStep("frames");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoadingFile(false);
    }
  };

  // Toggle frame selection
  const toggleFrame = (frame: FigmaFrame) => {
    setSelectedFrames((prev) => {
      const next = new Map(prev);
      if (next.has(frame.id)) {
        next.delete(frame.id);
      } else {
        next.set(frame.id, frame.name);
      }
      return next;
    });
  };

  // Select all frames in a page
  const selectAllInPage = (page: FigmaPage) => {
    setSelectedFrames((prev) => {
      const next = new Map(prev);
      const allSelected = page.frames.every((f) => next.has(f.id));

      if (allSelected) {
        page.frames.forEach((f) => next.delete(f.id));
      } else {
        page.frames.forEach((f) => next.set(f.id, f.name));
      }

      return next;
    });
  };

  // Handle selection confirmation
  const handleConfirm = () => {
    if (!selectedFile || selectedFrames.size === 0) return;

    const nodeNames: Record<string, string> = {};
    selectedFrames.forEach((name, id) => {
      nodeNames[id] = name;
    });

    onSelect({
      fileKey: selectedFile.key,
      fileName: selectedFile.name,
      nodeIds: Array.from(selectedFrames.keys()),
      nodeNames,
    });
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#f24e1e]/10 to-[#a259ff]/10 flex items-center justify-center">
            <FigmaLogo className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold">
              {step === "files" ? "Selectionnez un fichier" : selectedFile?.name}
            </h3>
            <p className="text-sm text-text-muted">
              {step === "files"
                ? "Choisissez un fichier Figma a importer"
                : `${selectedFrames.size} frame(s) selectionnee(s)`}
            </p>
          </div>
        </div>

        {step === "frames" && (
          <button
            onClick={() => {
              setStep("files");
              setSelectedFile(null);
              setPages([]);
              setSelectedFrames(new Map());
            }}
            className="text-sm text-text-muted hover:text-text transition-colors"
          >
            Changer de fichier
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {error && (
          <div className="mb-4 p-4 rounded-xl bg-error/10 border border-error/20">
            <p className="text-error text-sm">{error}</p>
          </div>
        )}

        {step === "files" && (
          <>
            {/* URL Input */}
            <div className="mb-6">
              <label className="label">Coller une URL Figma</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://www.figma.com/file/..."
                  className="input flex-1"
                  onKeyDown={(e) => e.key === "Enter" && loadFromUrl()}
                />
                <button
                  onClick={loadFromUrl}
                  disabled={!urlInput.trim() || loadingFile}
                  className="btn btn-primary px-6"
                >
                  {loadingFile ? "..." : "Ouvrir"}
                </button>
              </div>
            </div>

            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-3 bg-bg-card text-sm text-text-muted">ou</span>
              </div>
            </div>

            {/* Search */}
            <div className="mb-4">
              <div className="relative">
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher dans vos fichiers..."
                  className="input pl-10"
                />
              </div>
            </div>

            {/* File list */}
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
              </div>
            ) : files.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-text-muted">Aucun fichier trouve</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {files.map((file) => (
                  <button
                    key={file.key}
                    onClick={() => loadFileDetails(file.key)}
                    disabled={loadingFile}
                    className="group relative rounded-xl border border-border hover:border-orange/50 overflow-hidden transition-all text-left"
                  >
                    {/* Thumbnail */}
                    <div className="aspect-video bg-bg-subtle relative">
                      {file.thumbnailUrl ? (
                        <img
                          src={file.thumbnailUrl}
                          alt={file.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FigmaLogo className="w-8 h-8 opacity-30" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>

                    {/* Info */}
                    <div className="p-3">
                      <p className="font-medium text-sm truncate">{file.name}</p>
                      <p className="text-xs text-text-muted">
                        {formatDate(file.lastModified)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {step === "frames" && (
          <>
            {loadingFile ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="space-y-6">
                {pages.map((page) => (
                  <div key={page.id}>
                    {/* Page header */}
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium flex items-center gap-2">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          className="text-text-muted"
                        >
                          <rect
                            x="3"
                            y="3"
                            width="18"
                            height="18"
                            rx="2"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                        </svg>
                        {page.name}
                      </h4>
                      <button
                        onClick={() => selectAllInPage(page)}
                        className="text-xs text-orange hover:underline"
                      >
                        {page.frames.every((f) => selectedFrames.has(f.id))
                          ? "Tout deselectioner"
                          : "Tout selectionner"}
                      </button>
                    </div>

                    {/* Frames grid */}
                    {page.frames.length === 0 ? (
                      <p className="text-sm text-text-muted py-4">
                        Aucune frame dans cette page
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {page.frames.map((frame) => (
                          <button
                            key={frame.id}
                            onClick={() => toggleFrame(frame)}
                            className={`
                              relative p-3 rounded-xl border-2 transition-all text-left
                              ${
                                selectedFrames.has(frame.id)
                                  ? "border-orange bg-orange/5"
                                  : "border-border hover:border-orange/30"
                              }
                            `}
                          >
                            {/* Checkbox */}
                            <div
                              className={`
                                absolute top-2 right-2 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all
                                ${
                                  selectedFrames.has(frame.id)
                                    ? "border-orange bg-orange"
                                    : "border-border"
                                }
                              `}
                            >
                              {selectedFrames.has(frame.id) && (
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                >
                                  <path
                                    d="M5 12l5 5L20 7"
                                    stroke="black"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              )}
                            </div>

                            {/* Frame icon */}
                            <div className="w-10 h-10 rounded-lg bg-bg-subtle flex items-center justify-center mb-2">
                              <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                className="text-text-muted"
                              >
                                <rect
                                  x="3"
                                  y="3"
                                  width="18"
                                  height="18"
                                  rx="2"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                />
                                <path
                                  d="M3 9h18M9 21V9"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                />
                              </svg>
                            </div>

                            {/* Frame info */}
                            <p className="font-medium text-sm truncate pr-6">
                              {frame.name}
                            </p>
                            {frame.width && frame.height && (
                              <p className="text-xs text-text-muted">
                                {Math.round(frame.width)} x {Math.round(frame.height)}
                              </p>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between p-4 border-t border-border">
        <button
          onClick={onCancel}
          className="btn text-text-muted hover:text-text"
        >
          Annuler
        </button>

        {step === "frames" && (
          <button
            onClick={handleConfirm}
            disabled={selectedFrames.size === 0}
            className="btn btn-primary"
          >
            Importer {selectedFrames.size > 0 && `(${selectedFrames.size})`}
          </button>
        )}
      </div>
    </div>
  );
}
