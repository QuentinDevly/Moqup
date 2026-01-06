"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";

// Default file categories
const DEFAULT_FILE_CATEGORIES = {
  contract: { label: "Contrat", description: "Conditions generales de vente, contrats types" },
  brief: { label: "Brief", description: "Template de brief projet" },
  guideline: { label: "Guidelines", description: "Charte graphique, guide de style" },
  legal: { label: "Legal", description: "Mentions legales, RGPD" },
  reference: { label: "References", description: "Portfolio, cas clients" },
  other: { label: "Autre", description: "Documents divers" },
} as const;

type DefaultFileCategory = keyof typeof DEFAULT_FILE_CATEGORIES;

interface WorkspaceDefaultFile {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  file_url: string;
  file_type: string;
  category: DefaultFileCategory;
  auto_include: boolean;
  created_at: string;
  updated_at: string;
}

interface WorkspaceDefaultFilesProps {
  workspaceId: string;
}

export default function WorkspaceDefaultFiles({ workspaceId }: WorkspaceDefaultFilesProps) {
  const [files, setFiles] = useState<WorkspaceDefaultFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editingFile, setEditingFile] = useState<WorkspaceDefaultFile | null>(null);

  // Form state
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [fileDescription, setFileDescription] = useState("");
  const [fileCategory, setFileCategory] = useState<DefaultFileCategory>("contract");
  const [autoInclude, setAutoInclude] = useState(true);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const supabase = createClient();

  // Fetch default files
  const fetchFiles = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("workspace_default_files")
        .select("*")
        .eq("workspace_id", workspaceId)
        .order("category")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching default files:", error);
        return;
      }

      setFiles(data || []);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  }, [workspaceId, supabase]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // Group files by category
  const filesByCategory = files.reduce((acc, file) => {
    const category = file.category as DefaultFileCategory;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(file);
    return acc;
  }, {} as Record<DefaultFileCategory, WorkspaceDefaultFile[]>);

  // Handle file drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      setPendingFile(file);
      setFileName(file.name.replace(/\.[^/.]+$/, ""));
      setShowUploadModal(true);
    }
  };

  // Handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingFile(file);
      setFileName(file.name.replace(/\.[^/.]+$/, ""));
      setShowUploadModal(true);
    }
  };

  // Reset form
  const resetForm = () => {
    setPendingFile(null);
    setFileName("");
    setFileDescription("");
    setFileCategory("contract");
    setAutoInclude(true);
    setEditingFile(null);
    setShowUploadModal(false);
  };

  // Upload file
  const handleUpload = async () => {
    if (!pendingFile || !fileName.trim()) return;

    setUploading(true);
    try {
      const fileExt = pendingFile.name.split(".").pop();
      const timestamp = Date.now();
      const storagePath = `default-files/${workspaceId}/${timestamp}.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from("files")
        .upload(storagePath, pendingFile);

      if (uploadError) {
        console.error("Upload error:", uploadError);
        alert("Erreur lors de l'upload");
        return;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("files")
        .getPublicUrl(storagePath);

      // Determine file type
      const mimeType = pendingFile.type;
      let fileType = "other";
      if (mimeType.startsWith("image/")) fileType = "image";
      else if (mimeType === "application/pdf") fileType = "pdf";
      else if (mimeType.includes("document") || mimeType.includes("word")) fileType = "document";
      else if (mimeType.includes("sheet") || mimeType.includes("excel")) fileType = "spreadsheet";

      // Insert record
      const { error: dbError } = await supabase.from("workspace_default_files").insert({
        workspace_id: workspaceId,
        name: fileName.trim(),
        description: fileDescription.trim() || null,
        file_url: publicUrl,
        file_type: fileType,
        category: fileCategory,
        auto_include: autoInclude,
      });

      if (dbError) {
        console.error("DB error:", dbError);
        alert("Erreur lors de l'enregistrement");
        return;
      }

      resetForm();
      fetchFiles();
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setUploading(false);
    }
  };

  // Update file
  const handleUpdate = async () => {
    if (!editingFile) return;

    setUploading(true);
    try {
      const updateData: Partial<WorkspaceDefaultFile> = {
        name: fileName.trim(),
        description: fileDescription.trim() || null,
        category: fileCategory,
        auto_include: autoInclude,
      };

      // If new file is pending, upload it
      if (pendingFile) {
        const fileExt = pendingFile.name.split(".").pop();
        const timestamp = Date.now();
        const storagePath = `default-files/${workspaceId}/${timestamp}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("files")
          .upload(storagePath, pendingFile);

        if (uploadError) {
          console.error("Upload error:", uploadError);
          alert("Erreur lors de l'upload");
          return;
        }

        const { data: { publicUrl } } = supabase.storage
          .from("files")
          .getPublicUrl(storagePath);

        const mimeType = pendingFile.type;
        let fileType = "other";
        if (mimeType.startsWith("image/")) fileType = "image";
        else if (mimeType === "application/pdf") fileType = "pdf";
        else if (mimeType.includes("document") || mimeType.includes("word")) fileType = "document";
        else if (mimeType.includes("sheet") || mimeType.includes("excel")) fileType = "spreadsheet";

        updateData.file_url = publicUrl;
        updateData.file_type = fileType;
      }

      const { error: dbError } = await supabase
        .from("workspace_default_files")
        .update(updateData)
        .eq("id", editingFile.id);

      if (dbError) {
        console.error("DB error:", dbError);
        alert("Erreur lors de la mise a jour");
        return;
      }

      resetForm();
      fetchFiles();
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setUploading(false);
    }
  };

  // Toggle auto-include
  const toggleAutoInclude = async (fileId: string, currentValue: boolean) => {
    try {
      const { error } = await supabase
        .from("workspace_default_files")
        .update({ auto_include: !currentValue })
        .eq("id", fileId);

      if (error) {
        console.error("Error updating auto_include:", error);
        return;
      }

      setFiles((prev) =>
        prev.map((f) =>
          f.id === fileId ? { ...f, auto_include: !currentValue } : f
        )
      );
    } catch (err) {
      console.error("Error:", err);
    }
  };

  // Delete file
  const deleteFile = async (fileId: string) => {
    if (!confirm("Supprimer ce fichier par defaut ?")) return;

    setDeletingId(fileId);
    try {
      const { error } = await supabase
        .from("workspace_default_files")
        .delete()
        .eq("id", fileId);

      if (error) {
        console.error("Error deleting file:", error);
        return;
      }

      setFiles((prev) => prev.filter((f) => f.id !== fileId));
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setDeletingId(null);
    }
  };

  // Download file
  const downloadFile = (file: WorkspaceDefaultFile) => {
    const link = document.createElement("a");
    link.href = file.file_url;
    link.download = file.name;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Edit file
  const startEditing = (file: WorkspaceDefaultFile) => {
    setEditingFile(file);
    setFileName(file.name);
    setFileDescription(file.description || "");
    setFileCategory(file.category);
    setAutoInclude(file.auto_include);
    setPendingFile(null);
    setShowUploadModal(true);
  };

  // Get file type icon
  const getFileTypeIcon = (fileType: string) => {
    switch (fileType) {
      case "pdf":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-error">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 2v6h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        );
      case "image":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-success">
            <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
            <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/>
            <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        );
      case "document":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-blue-500">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        );
      default:
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-text-muted">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 2v6h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        );
    }
  };

  if (loading) {
    return (
      <div className="card p-6">
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-subtitle">Fichiers par defaut</h2>
          <p className="text-sm text-text-muted mt-1">
            Configurez les documents automatiquement ajoutes a chaque nouveau projet
          </p>
        </div>
        <label className="btn btn-primary cursor-pointer">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="mr-2">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          Ajouter un fichier
          <input
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </div>

      {/* Info banner */}
      <div className="card p-4 bg-orange/5 border-orange/20">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange/20 flex items-center justify-center shrink-0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-orange">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <path d="M12 16v-4M12 8h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <p className="font-medium text-sm">Comment ca marche ?</p>
            <p className="text-sm text-text-muted mt-1">
              Les fichiers marques comme "auto-inclus" seront automatiquement ajoutes
              aux documents administratifs de chaque nouveau projet. Ideal pour vos CGV,
              documents d'onboarding ou templates de contrat.
            </p>
          </div>
        </div>
      </div>

      {/* Upload drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        className={`
          card border-2 border-dashed rounded-2xl p-8 text-center transition-all
          ${dragOver ? "border-orange bg-orange/5" : "border-border hover:border-orange/50"}
        `}
      >
        <div className="w-12 h-12 bg-orange-muted rounded-xl flex items-center justify-center mx-auto mb-4">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12 5v14M5 12l7-7 7 7" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <p className="font-medium mb-1">Glisse tes fichiers ici</p>
        <p className="text-sm text-text-muted">PDF, Word, Excel, Images</p>
      </div>

      {/* Files list */}
      {files.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="w-16 h-16 bg-bg-subtle rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className="text-text-muted">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M14 2v6h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <p className="font-medium mb-1">Aucun fichier par defaut</p>
          <p className="text-sm text-text-muted">
            Ajoutez vos CGV, contrats types ou documents d'onboarding
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(DEFAULT_FILE_CATEGORIES).map(([category, config]) => {
            const categoryFiles = filesByCategory[category as DefaultFileCategory] || [];
            if (categoryFiles.length === 0) return null;

            return (
              <div key={category} className="card p-0 overflow-hidden">
                {/* Category header */}
                <div className="px-5 py-3 bg-bg-subtle/50 border-b border-border">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-sm">{config.label}</h3>
                      <p className="text-xs text-text-muted">{config.description}</p>
                    </div>
                    <span className="text-xs text-text-muted bg-bg-subtle px-2 py-1 rounded-full">
                      {categoryFiles.length} fichier{categoryFiles.length > 1 ? "s" : ""}
                    </span>
                  </div>
                </div>

                {/* Files */}
                <div className="divide-y divide-border">
                  {categoryFiles.map((file) => (
                    <div
                      key={file.id}
                      className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-bg-subtle/30 transition-colors"
                    >
                      {/* File info */}
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-bg-subtle flex items-center justify-center shrink-0">
                          {getFileTypeIcon(file.file_type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium truncate">{file.name}</p>
                            {file.auto_include && (
                              <span className="px-2 py-0.5 text-xs rounded-full bg-success/20 text-success">
                                Auto-inclus
                              </span>
                            )}
                          </div>
                          {file.description && (
                            <p className="text-sm text-text-muted truncate">{file.description}</p>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        {/* Auto-include toggle */}
                        <button
                          onClick={() => toggleAutoInclude(file.id, file.auto_include)}
                          className={`
                            relative w-11 h-6 rounded-full transition-colors
                            ${file.auto_include ? "bg-success" : "bg-border"}
                          `}
                          title={file.auto_include ? "Desactiver l'auto-inclusion" : "Activer l'auto-inclusion"}
                        >
                          <span
                            className={`
                              absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform
                              ${file.auto_include ? "left-6" : "left-1"}
                            `}
                          />
                        </button>

                        {/* Edit button */}
                        <button
                          onClick={() => startEditing(file)}
                          className="p-2 rounded-lg bg-bg-subtle text-text-muted hover:text-orange transition-colors"
                          title="Modifier"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>

                        {/* Download button */}
                        <button
                          onClick={() => downloadFile(file)}
                          className="p-2 rounded-lg bg-bg-subtle text-text-muted hover:text-orange transition-colors"
                          title="Telecharger"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>

                        {/* Delete button */}
                        <button
                          onClick={() => deleteFile(file.id)}
                          disabled={deletingId === file.id}
                          className="p-2 rounded-lg bg-bg-subtle text-text-muted hover:text-error hover:bg-error/10 transition-colors disabled:opacity-50"
                          title="Supprimer"
                        >
                          {deletingId === file.id ? (
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload/Edit Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="card p-6 max-w-lg w-full relative overflow-hidden"
            >
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange/10 rounded-full blur-[50px] pointer-events-none" />

              <h3 className="text-subtitle mb-4">
                {editingFile ? "Modifier le fichier" : "Ajouter un fichier par defaut"}
              </h3>

              {/* File preview or replace */}
              {editingFile && !pendingFile ? (
                <div className="flex items-center justify-between p-3 rounded-xl bg-bg-subtle mb-5">
                  <div className="flex items-center gap-3">
                    {getFileTypeIcon(editingFile.file_type)}
                    <div>
                      <p className="text-sm font-medium">Fichier actuel</p>
                      <p className="text-xs text-text-muted">{editingFile.name}</p>
                    </div>
                  </div>
                  <label className="text-sm text-orange cursor-pointer hover:underline">
                    Remplacer
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </label>
                </div>
              ) : pendingFile ? (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-bg-subtle mb-5">
                  {getFileTypeIcon(pendingFile.type.includes("pdf") ? "pdf" : "document")}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{pendingFile.name}</p>
                    <p className="text-xs text-text-muted">
                      {(pendingFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  {editingFile && (
                    <button
                      onClick={() => setPendingFile(null)}
                      className="text-sm text-text-muted hover:text-text"
                    >
                      Annuler
                    </button>
                  )}
                </div>
              ) : null}

              {/* Name input */}
              <div className="mb-4">
                <label className="label">Nom du fichier</label>
                <input
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="input"
                  placeholder="Ex: Conditions Generales de Vente"
                />
              </div>

              {/* Description input */}
              <div className="mb-4">
                <label className="label">Description (optionnel)</label>
                <textarea
                  value={fileDescription}
                  onChange={(e) => setFileDescription(e.target.value)}
                  className="input min-h-[80px] resize-none"
                  placeholder="Ex: CGV standard pour tous les projets"
                />
              </div>

              {/* Category selection */}
              <div className="mb-4">
                <label className="label mb-3">Categorie</label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(DEFAULT_FILE_CATEGORIES).map(([key, config]) => (
                    <button
                      key={key}
                      onClick={() => setFileCategory(key as DefaultFileCategory)}
                      className={`
                        p-3 rounded-xl border-2 text-left transition-all
                        ${fileCategory === key
                          ? "border-orange bg-orange/10"
                          : "border-border hover:border-orange/50"
                        }
                      `}
                    >
                      <span className="text-sm font-medium">{config.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Auto-include toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-bg-subtle mb-6">
                <div>
                  <p className="font-medium text-sm">Inclure automatiquement</p>
                  <p className="text-xs text-text-muted">
                    Ajouter ce fichier a tous les nouveaux projets
                  </p>
                </div>
                <button
                  onClick={() => setAutoInclude(!autoInclude)}
                  className={`
                    relative w-12 h-7 rounded-full transition-colors
                    ${autoInclude ? "bg-orange" : "bg-border"}
                  `}
                >
                  <span
                    className={`
                      absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform
                      ${autoInclude ? "left-6" : "left-1"}
                    `}
                  />
                </button>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={resetForm}
                  className="flex-1 py-3 px-4 rounded-xl border border-border text-text-secondary hover:bg-bg-subtle transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={editingFile ? handleUpdate : handleUpload}
                  disabled={uploading || !fileName.trim() || (!editingFile && !pendingFile)}
                  className="flex-1 py-3 px-4 rounded-xl bg-orange text-black font-medium hover:bg-orange-hover transition-colors shadow-[0_4px_20px_rgba(255,102,0,0.3)] disabled:opacity-50"
                >
                  {uploading ? "Enregistrement..." : editingFile ? "Mettre a jour" : "Ajouter"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
