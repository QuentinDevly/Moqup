"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { pdf } from "@react-pdf/renderer";
import PDFReport from "./PDFReport";
import type { Project, Workspace, TeamMember } from "@/types/database";
import {
  downloadCSV,
  downloadFile,
  generateExportFilename,
  calculateExportStats,
  filterAnnotationsByPeriod,
  type ExportOptions,
  type FileWithAnnotations,
  type ExportData,
  type ExportPeriod,
} from "@/lib/export";

interface ExportOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  workspace: Workspace;
  files: FileWithAnnotations[];
  singleFileId?: string; // For individual file export
}

export default function ExportOptionsModal({
  isOpen,
  onClose,
  project,
  workspace,
  files,
  singleFileId,
}: ExportOptionsModalProps) {
  const [options, setOptions] = useState<ExportOptions>({
    includeResolved: true,
    includePending: true,
    includeThumbnails: true,
    includeReplies: true,
    selectedFileIds: singleFileId ? [singleFileId] : undefined,
    format: "pdf",
    period: "all",
    sendEmail: false,
    emailRecipients: [],
  });
  const [selectAllFiles, setSelectAllFiles] = useState(!singleFileId);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStep, setExportStep] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Email autocomplete state
  const [emailInput, setEmailInput] = useState("");
  const [emailSuggestions, setEmailSuggestions] = useState<string[]>([]);
  const [showEmailSuggestions, setShowEmailSuggestions] = useState(false);
  const [collaborators, setCollaborators] = useState<string[]>([]);
  const emailInputRef = useRef<HTMLInputElement>(null);

  // Fetch collaborators for email autocomplete
  useEffect(() => {
    if (isOpen) {
      fetch("/api/team")
        .then((res) => res.json())
        .then((data) => {
          if (data.members) {
            const emails = data.members
              .filter((m: TeamMember) => m.status === "active" && m.email)
              .map((m: TeamMember) => m.email);
            setCollaborators(emails);
          }
        })
        .catch(console.error);
    }
  }, [isOpen]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setIsExporting(false);
      setExportProgress(0);
      setExportStep("");
      if (singleFileId) {
        setOptions((prev) => ({
          ...prev,
          selectedFileIds: [singleFileId],
        }));
        setSelectAllFiles(false);
      }
    }
  }, [isOpen, singleFileId]);

  // Email input handling
  const handleEmailInputChange = (value: string) => {
    setEmailInput(value);
    if (value.length > 0) {
      const filtered = collaborators.filter(
        (email) =>
          email.toLowerCase().includes(value.toLowerCase()) &&
          !options.emailRecipients?.includes(email)
      );
      setEmailSuggestions(filtered);
      setShowEmailSuggestions(filtered.length > 0);
    } else {
      setShowEmailSuggestions(false);
    }
  };

  const addEmailRecipient = (email: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    if (
      trimmedEmail &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) &&
      !options.emailRecipients?.includes(trimmedEmail)
    ) {
      setOptions((prev) => ({
        ...prev,
        emailRecipients: [...(prev.emailRecipients || []), trimmedEmail],
      }));
      setEmailInput("");
      setShowEmailSuggestions(false);
    }
  };

  const removeEmailRecipient = (email: string) => {
    setOptions((prev) => ({
      ...prev,
      emailRecipients: prev.emailRecipients?.filter((e) => e !== email),
    }));
  };

  const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addEmailRecipient(emailInput);
    }
  };

  // Calculate stats based on current options
  const stats = calculateExportStats(files, options);

  const handleFileToggle = (fileId: string) => {
    if (selectAllFiles) {
      // Switch to individual selection, deselecting this file
      setSelectAllFiles(false);
      setOptions((prev) => ({
        ...prev,
        selectedFileIds: files.filter((f) => f.id !== fileId).map((f) => f.id),
      }));
    } else {
      setOptions((prev) => {
        const currentSelected = prev.selectedFileIds || [];
        const isSelected = currentSelected.includes(fileId);
        const newSelected = isSelected
          ? currentSelected.filter((id) => id !== fileId)
          : [...currentSelected, fileId];

        // If all files selected, switch back to selectAll mode
        if (newSelected.length === files.length) {
          setSelectAllFiles(true);
          return { ...prev, selectedFileIds: undefined };
        }

        return { ...prev, selectedFileIds: newSelected };
      });
    }
  };

  const handleSelectAllFiles = () => {
    setSelectAllFiles(true);
    setOptions((prev) => ({ ...prev, selectedFileIds: undefined }));
  };

  const isFileSelected = (fileId: string): boolean => {
    if (selectAllFiles) return true;
    return options.selectedFileIds?.includes(fileId) ?? false;
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportProgress(0);
    setError(null);

    try {
      // Step 1: Prepare data
      setExportStep("Preparation des donnees...");
      setExportProgress(10);

      // Filter annotations by period
      const filesWithFilteredAnnotations: FileWithAnnotations[] = files.map(
        (file) => ({
          ...file,
          annotations: filterAnnotationsByPeriod(
            file.annotations || [],
            options.period
          ),
        })
      );

      const exportData: ExportData = {
        project,
        workspace,
        files: filesWithFilteredAnnotations,
      };

      setExportProgress(20);

      if (options.format === "csv") {
        setExportStep("Generation du CSV...");
        setExportProgress(50);
        downloadCSV(exportData, options);
        setExportProgress(100);
      } else {
        // Step 2: Generate PDF
        setExportStep("Generation du PDF...");
        setExportProgress(30);

        const pdfDoc = (
          <PDFReport
            project={project}
            workspace={workspace}
            files={filesWithFilteredAnnotations}
            options={options}
            exportDate={new Date().toISOString()}
          />
        );

        setExportProgress(50);
        const blob = await pdf(pdfDoc).toBlob();
        setExportProgress(70);

        // Step 3: Send by email if requested
        if (options.sendEmail && options.emailRecipients && options.emailRecipients.length > 0) {
          setExportStep("Envoi par email...");
          setExportProgress(80);

          // Convert blob to base64 for sending
          const reader = new FileReader();
          const base64Promise = new Promise<string>((resolve, reject) => {
            reader.onload = () => {
              const base64 = (reader.result as string).split(",")[1];
              resolve(base64);
            };
            reader.onerror = reject;
          });
          reader.readAsDataURL(blob);
          const base64Data = await base64Promise;

          const response = await fetch("/api/export/pdf/email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              projectId: project.id,
              projectName: project.name,
              recipients: options.emailRecipients,
              pdfBase64: base64Data,
              filename: generateExportFilename(project.name, "pdf"),
            }),
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || "Erreur lors de l'envoi par email");
          }

          setExportProgress(100);
          setExportStep("Email envoye !");
        } else {
          // Download locally
          setExportStep("Telechargement...");
          const filename = generateExportFilename(project.name, "pdf");
          downloadFile(blob, filename, "application/pdf");
          setExportProgress(100);
        }
      }

      // Delay before closing to show completion
      setTimeout(() => {
        onClose();
      }, 500);
    } catch (err) {
      console.error("Export error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue lors de l'export"
      );
      setExportProgress(0);
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-muted rounded-xl flex items-center justify-center">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--orange)"
                strokeWidth="2"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <line x1="9" y1="15" x2="15" y2="15" />
              </svg>
            </div>
            <div>
              <h2 className="font-semibold text-lg">Exporter le rapport</h2>
              <p className="text-sm text-text-muted">{project.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-bg-subtle rounded-lg transition-colors"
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium mb-3">Format</label>
            <div className="flex gap-3">
              <button
                onClick={() =>
                  setOptions((prev) => ({ ...prev, format: "pdf" }))
                }
                className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                  options.format === "pdf"
                    ? "border-orange bg-orange-muted"
                    : "border-border hover:border-text-muted"
                }`}
              >
                <div className="flex items-center gap-3">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    className={
                      options.format === "pdf" ? "text-orange" : "text-text-muted"
                    }
                  >
                    <path
                      d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <polyline
                      points="14 2 14 8 20 8"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="text-left">
                    <p className="font-medium">PDF</p>
                    <p className="text-xs text-text-muted">
                      Rapport complet avec visuels
                    </p>
                  </div>
                </div>
              </button>
              <button
                onClick={() =>
                  setOptions((prev) => ({ ...prev, format: "csv" }))
                }
                className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                  options.format === "csv"
                    ? "border-orange bg-orange-muted"
                    : "border-border hover:border-text-muted"
                }`}
              >
                <div className="flex items-center gap-3">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    className={
                      options.format === "csv" ? "text-orange" : "text-text-muted"
                    }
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
                      d="M3 9h18M3 15h18M9 3v18M15 3v18"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="text-left">
                    <p className="font-medium">CSV</p>
                    <p className="text-xs text-text-muted">
                      Donnees pour Excel/Sheets
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Files Selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium">
                Fichiers a inclure
              </label>
              <button
                onClick={handleSelectAllFiles}
                className={`text-xs px-2 py-1 rounded transition-colors ${
                  selectAllFiles
                    ? "bg-orange text-black"
                    : "bg-bg-subtle text-text-muted hover:text-text"
                }`}
              >
                Tous ({files.length})
              </button>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {files.map((file) => (
                <label
                  key={file.id}
                  className="flex items-center gap-3 p-3 bg-bg-subtle rounded-lg cursor-pointer hover:bg-bg-elevated transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={isFileSelected(file.id)}
                    onChange={() => handleFileToggle(file.id)}
                    className="w-4 h-4 accent-orange rounded"
                  />
                  <span className="flex-1 text-sm truncate">{file.title}</span>
                  <span className="text-xs text-text-muted bg-bg-card px-2 py-1 rounded">
                    {file.annotations?.length || 0}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Annotation Filters */}
          <div>
            <label className="block text-sm font-medium mb-3">
              Annotations
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 bg-bg-subtle rounded-lg cursor-pointer hover:bg-bg-elevated transition-colors">
                <input
                  type="checkbox"
                  checked={options.includePending}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      includePending: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-orange rounded"
                />
                <span className="flex-1 text-sm">En attente</span>
                <span className="text-xs px-2 py-1 bg-warning/20 text-warning rounded">
                  {files.reduce(
                    (acc, f) =>
                      acc + (f.annotations?.filter((a) => !a.resolved).length || 0),
                    0
                  )}
                </span>
              </label>
              <label className="flex items-center gap-3 p-3 bg-bg-subtle rounded-lg cursor-pointer hover:bg-bg-elevated transition-colors">
                <input
                  type="checkbox"
                  checked={options.includeResolved}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      includeResolved: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-orange rounded"
                />
                <span className="flex-1 text-sm">Resolues</span>
                <span className="text-xs px-2 py-1 bg-success/20 text-success rounded">
                  {files.reduce(
                    (acc, f) =>
                      acc + (f.annotations?.filter((a) => a.resolved).length || 0),
                    0
                  )}
                </span>
              </label>
            </div>
          </div>

          {/* Period Filter */}
          <div>
            <label className="block text-sm font-medium mb-3">Periode</label>
            <div className="flex gap-2">
              {(["all", "7days", "30days"] as ExportPeriod[]).map((period) => (
                <button
                  key={period}
                  onClick={() => setOptions((prev) => ({ ...prev, period }))}
                  className={`flex-1 px-3 py-2 text-sm rounded-lg transition-all ${
                    options.period === period
                      ? "bg-orange text-black font-medium"
                      : "bg-bg-subtle text-text-muted hover:text-text hover:bg-bg-elevated"
                  }`}
                >
                  {period === "all" && "Tout"}
                  {period === "7days" && "7 jours"}
                  {period === "30days" && "30 jours"}
                </button>
              ))}
            </div>
          </div>

          {/* Additional Options */}
          <div>
            <label className="block text-sm font-medium mb-3">Options</label>
            <div className="space-y-2">
              {options.format === "pdf" && (
                <label className="flex items-center gap-3 p-3 bg-bg-subtle rounded-lg cursor-pointer hover:bg-bg-elevated transition-colors">
                  <input
                    type="checkbox"
                    checked={options.includeThumbnails}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        includeThumbnails: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-orange rounded"
                  />
                  <span className="flex-1 text-sm">Inclure les visuels</span>
                </label>
              )}
              <label className="flex items-center gap-3 p-3 bg-bg-subtle rounded-lg cursor-pointer hover:bg-bg-elevated transition-colors">
                <input
                  type="checkbox"
                  checked={options.includeReplies}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      includeReplies: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-orange rounded"
                />
                <span className="flex-1 text-sm">Inclure les reponses</span>
              </label>
            </div>
          </div>

          {/* Email Option (PDF only) */}
          {options.format === "pdf" && (
            <div>
              <label className="flex items-center gap-3 p-3 bg-bg-subtle rounded-lg cursor-pointer hover:bg-bg-elevated transition-colors mb-3">
                <input
                  type="checkbox"
                  checked={options.sendEmail}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      sendEmail: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-orange rounded"
                />
                <div className="flex-1">
                  <span className="text-sm">Envoyer par email</span>
                  <p className="text-xs text-text-muted">
                    Le PDF sera envoye aux destinataires
                  </p>
                </div>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  className={options.sendEmail ? "text-orange" : "text-text-muted"}
                >
                  <rect
                    x="2"
                    y="4"
                    width="20"
                    height="16"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="M22 7l-10 6L2 7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </label>

              {options.sendEmail && (
                <div className="space-y-3 pl-7">
                  {/* Email Recipients Input */}
                  <div className="relative">
                    <div className="flex flex-wrap gap-2 p-3 bg-bg-subtle rounded-lg border border-border focus-within:border-orange transition-colors">
                      {options.emailRecipients?.map((email) => (
                        <span
                          key={email}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-orange-muted text-orange text-xs rounded-full"
                        >
                          {email}
                          <button
                            type="button"
                            onClick={() => removeEmailRecipient(email)}
                            className="hover:text-error transition-colors"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                              <path
                                d="M18 6L6 18M6 6l12 12"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                              />
                            </svg>
                          </button>
                        </span>
                      ))}
                      <input
                        ref={emailInputRef}
                        type="email"
                        value={emailInput}
                        onChange={(e) => handleEmailInputChange(e.target.value)}
                        onKeyDown={handleEmailKeyDown}
                        onBlur={() => {
                          setTimeout(() => setShowEmailSuggestions(false), 200);
                        }}
                        placeholder={
                          options.emailRecipients?.length
                            ? "Ajouter..."
                            : "Entrez un email..."
                        }
                        className="flex-1 min-w-[150px] bg-transparent text-sm outline-none placeholder:text-text-muted"
                      />
                    </div>

                    {/* Email Suggestions Dropdown */}
                    {showEmailSuggestions && (
                      <div className="absolute z-10 w-full mt-1 bg-bg-card border border-border rounded-lg shadow-lg overflow-hidden">
                        {emailSuggestions.map((email) => (
                          <button
                            key={email}
                            type="button"
                            onClick={() => addEmailRecipient(email)}
                            className="w-full px-4 py-2 text-left text-sm hover:bg-bg-subtle transition-colors flex items-center gap-2"
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              className="text-text-muted"
                            >
                              <circle
                                cx="12"
                                cy="8"
                                r="4"
                                stroke="currentColor"
                                strokeWidth="2"
                              />
                              <path
                                d="M4 20c0-4 4-6 8-6s8 2 8 6"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                              />
                            </svg>
                            {email}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-text-muted">
                    Appuyez sur Entree ou virgule pour ajouter un email
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Preview Stats */}
          <div className="bg-orange-muted rounded-xl p-4">
            <p className="text-sm font-medium mb-2 text-orange">
              Apercu de l&apos;export
            </p>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-lg font-bold">{stats.totalFiles}</p>
                <p className="text-xs text-text-muted">Fichiers</p>
              </div>
              <div>
                <p className="text-lg font-bold">{stats.totalAnnotations}</p>
                <p className="text-xs text-text-muted">Annotations</p>
              </div>
              <div>
                <p className="text-lg font-bold">
                  {stats.totalAnnotations > 0
                    ? Math.round(
                        (stats.resolvedCount / stats.totalAnnotations) * 100
                      )
                    : 0}
                  %
                </p>
                <p className="text-xs text-text-muted">Resolues</p>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-error/10 border border-error/20 rounded-lg p-4">
              <p className="text-sm text-error">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-border">
          {/* Progress Bar */}
          {isExporting && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-text-muted">{exportStep}</span>
                <span className="text-sm font-medium text-orange">
                  {exportProgress}%
                </span>
              </div>
              <div className="h-2 bg-bg-subtle rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange transition-all duration-300 ease-out rounded-full"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <button
              onClick={onClose}
              disabled={isExporting}
              className="px-4 py-2 text-sm font-medium text-text-muted hover:text-text transition-colors disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              onClick={handleExport}
              disabled={
                isExporting ||
                (!options.includeResolved && !options.includePending) ||
                (options.sendEmail && (!options.emailRecipients || options.emailRecipients.length === 0))
              }
              className="btn-primary px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isExporting ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  {exportStep || "Generation..."}
                </>
              ) : options.sendEmail && options.emailRecipients && options.emailRecipients.length > 0 ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <rect
                      x="2"
                      y="4"
                      width="20"
                      height="16"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M22 7l-10 6L2 7"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  Envoyer le {options.format.toUpperCase()}
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Exporter en {options.format.toUpperCase()}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
