"use client";

import { useState, useEffect } from "react";
import FigmaFilePicker from "./FigmaFilePicker";

interface FigmaImportModalProps {
  projectId: string;
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

type Step = "connect" | "pick" | "options" | "importing" | "complete";

interface ImportOptions {
  scale: 1 | 2 | 3;
  format: "png" | "jpg";
}

interface ImportResult {
  success: boolean;
  imported: number;
  total: number;
  files: Array<{
    id: string;
    name: string;
    url: string;
  }>;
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

export default function FigmaImportModal({
  projectId,
  isOpen,
  onClose,
  onImportComplete,
}: FigmaImportModalProps) {
  const [step, setStep] = useState<Step>("connect");
  const [figmaConnected, setFigmaConnected] = useState(false);
  const [figmaUser, setFigmaUser] = useState<{
    email: string;
    handle: string;
    avatarUrl: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Selection from file picker
  const [selection, setSelection] = useState<{
    fileKey: string;
    fileName: string;
    nodeIds: string[];
    nodeNames: Record<string, string>;
  } | null>(null);

  // Import options
  const [options, setOptions] = useState<ImportOptions>({
    scale: 2,
    format: "png",
  });

  // Import progress
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  // Check Figma connection status
  useEffect(() => {
    async function checkConnection() {
      if (!isOpen) return;

      try {
        setLoading(true);
        const response = await fetch("/api/integrations/figma/files");
        const data = await response.json();

        if (response.ok) {
          setFigmaConnected(true);
          setStep("pick");
        } else if (data.code === "FIGMA_NOT_CONNECTED") {
          setFigmaConnected(false);
          setStep("connect");
        }
      } catch (err) {
        console.error("Error checking Figma connection:", err);
      } finally {
        setLoading(false);
      }
    }

    checkConnection();
  }, [isOpen]);

  // Handle OAuth connection
  const handleConnect = async () => {
    try {
      setConnecting(true);
      setError(null);

      const response = await fetch("/api/integrations/figma/auth");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur de connexion");
      }

      // Redirect to Figma OAuth
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
      setConnecting(false);
    }
  };

  // Handle file selection
  const handleSelect = (sel: typeof selection) => {
    setSelection(sel);
    setStep("options");
  };

  // Handle import
  const handleImport = async () => {
    if (!selection) return;

    try {
      setStep("importing");
      setImportProgress(0);
      setError(null);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setImportProgress((prev) => Math.min(prev + 10, 90));
      }, 500);

      const response = await fetch("/api/integrations/figma/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          file_key: selection.fileKey,
          file_name: selection.fileName,
          node_ids: selection.nodeIds,
          node_names: selection.nodeNames,
          scale: options.scale,
          format: options.format,
        }),
      });

      clearInterval(progressInterval);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de l'import");
      }

      setImportProgress(100);
      setImportResult(data);
      setStep("complete");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
      setStep("options");
    }
  };

  // Handle close
  const handleClose = () => {
    if (step === "complete") {
      onImportComplete();
    }
    onClose();
    // Reset state after animation
    setTimeout(() => {
      setStep("connect");
      setSelection(null);
      setImportProgress(0);
      setImportResult(null);
      setError(null);
    }, 300);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-2xl max-h-[85vh] flex flex-col relative overflow-hidden">
        {/* Decorative gradient */}
        <div className="absolute -top-20 -right-20 w-60 h-60 bg-gradient-to-br from-[#f24e1e]/10 via-[#a259ff]/10 to-[#0acf83]/10 rounded-full blur-[80px] pointer-events-none" />

        {/* Loading state */}
        {loading && (
          <div className="flex-1 flex items-center justify-center py-20">
            <div className="w-10 h-10 border-2 border-orange border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Connect step */}
        {!loading && step === "connect" && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#f24e1e]/10 to-[#a259ff]/10 flex items-center justify-center mb-6">
              <FigmaLogo className="w-10 h-10" />
            </div>

            <h2 className="text-title mb-2">Connecter Figma</h2>
            <p className="text-text-secondary mb-8 max-w-sm">
              Connecte ton compte Figma pour importer directement tes designs dans Moqup
            </p>

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-error/10 border border-error/20 w-full max-w-sm">
                <p className="text-error text-sm">{error}</p>
              </div>
            )}

            <button
              onClick={handleConnect}
              disabled={connecting}
              className="btn btn-primary flex items-center gap-2"
            >
              {connecting ? (
                <>
                  <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                  Connexion...
                </>
              ) : (
                <>
                  <FigmaLogo className="w-5 h-5" />
                  Connecter avec Figma
                </>
              )}
            </button>

            <button
              onClick={handleClose}
              className="mt-4 text-sm text-text-muted hover:text-text transition-colors"
            >
              Annuler
            </button>
          </div>
        )}

        {/* File picker step */}
        {!loading && step === "pick" && (
          <FigmaFilePicker onSelect={handleSelect} onCancel={handleClose} />
        )}

        {/* Options step */}
        {!loading && step === "options" && selection && (
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-6 border-b border-border">
              <h2 className="text-title mb-1">Options d'import</h2>
              <p className="text-text-secondary text-sm">
                {selection.nodeIds.length} frame(s) depuis {selection.fileName}
              </p>
            </div>

            {/* Content */}
            <div className="flex-1 p-6 space-y-6">
              {error && (
                <div className="p-4 rounded-xl bg-error/10 border border-error/20">
                  <p className="text-error text-sm">{error}</p>
                </div>
              )}

              {/* Scale selection */}
              <div>
                <label className="label mb-3">Resolution</label>
                <div className="flex gap-3">
                  {([1, 2, 3] as const).map((scale) => (
                    <button
                      key={scale}
                      onClick={() => setOptions((prev) => ({ ...prev, scale }))}
                      className={`
                        flex-1 p-4 rounded-xl border-2 transition-all text-center
                        ${
                          options.scale === scale
                            ? "border-orange bg-orange/5"
                            : "border-border hover:border-orange/30"
                        }
                      `}
                    >
                      <p className="font-bold text-lg">{scale}x</p>
                      <p className="text-xs text-text-muted">
                        {scale === 1 ? "Standard" : scale === 2 ? "Retina" : "Haute def"}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Format selection */}
              <div>
                <label className="label mb-3">Format</label>
                <div className="flex gap-3">
                  {(["png", "jpg"] as const).map((format) => (
                    <button
                      key={format}
                      onClick={() => setOptions((prev) => ({ ...prev, format }))}
                      className={`
                        flex-1 p-4 rounded-xl border-2 transition-all
                        ${
                          options.format === format
                            ? "border-orange bg-orange/5"
                            : "border-border hover:border-orange/30"
                        }
                      `}
                    >
                      <p className="font-bold uppercase">{format}</p>
                      <p className="text-xs text-text-muted">
                        {format === "png" ? "Transparence" : "Plus leger"}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected frames preview */}
              <div>
                <label className="label mb-3">
                  Frames selectionnees ({selection.nodeIds.length})
                </label>
                <div className="max-h-32 overflow-y-auto space-y-2 bg-bg-subtle rounded-xl p-3">
                  {selection.nodeIds.map((nodeId) => (
                    <div
                      key={nodeId}
                      className="flex items-center gap-2 text-sm"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="text-text-muted shrink-0"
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
                      <span className="truncate">{selection.nodeNames[nodeId]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-6 border-t border-border">
              <button
                onClick={() => setStep("pick")}
                className="btn text-text-muted hover:text-text"
              >
                Retour
              </button>
              <button onClick={handleImport} className="btn btn-primary">
                Importer les frames
              </button>
            </div>
          </div>
        )}

        {/* Importing step */}
        {!loading && step === "importing" && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-20 h-20 rounded-2xl bg-orange/10 flex items-center justify-center mb-6 relative">
              <FigmaLogo className="w-10 h-10" />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-bg-card rounded-full flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-orange border-t-transparent rounded-full animate-spin" />
              </div>
            </div>

            <h2 className="text-title mb-2">Import en cours...</h2>
            <p className="text-text-secondary mb-8">
              Telechargement des frames depuis Figma
            </p>

            {/* Progress bar */}
            <div className="w-full max-w-xs">
              <div className="h-2 bg-bg-subtle rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange transition-all duration-300"
                  style={{ width: `${importProgress}%` }}
                />
              </div>
              <p className="text-sm text-text-muted mt-2">{importProgress}%</p>
            </div>
          </div>
        )}

        {/* Complete step */}
        {!loading && step === "complete" && importResult && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-20 h-20 rounded-2xl bg-success/10 flex items-center justify-center mb-6">
              <svg
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                className="text-success"
              >
                <path
                  d="M5 12l5 5L20 7"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <h2 className="text-title mb-2">Import termine!</h2>
            <p className="text-text-secondary mb-6">
              {importResult.imported} sur {importResult.total} frame(s) importee(s)
            </p>

            {/* Imported files list */}
            {importResult.files.length > 0 && (
              <div className="w-full max-w-sm mb-8">
                <div className="max-h-40 overflow-y-auto space-y-2 bg-bg-subtle rounded-xl p-3">
                  {importResult.files.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center gap-3 p-2 rounded-lg bg-bg-card"
                    >
                      <div className="w-10 h-10 rounded-lg bg-bg-subtle overflow-hidden shrink-0">
                        <img
                          src={file.url}
                          alt={file.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0 text-left">
                        <p className="text-sm font-medium truncate">{file.name}</p>
                        <div className="flex items-center gap-1.5">
                          <FigmaLogo className="w-3 h-3" />
                          <span className="text-xs text-text-muted">Importe de Figma</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button onClick={handleClose} className="btn btn-primary">
              Fermer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
