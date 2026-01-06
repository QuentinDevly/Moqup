"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";

// File categories with labels
const FILE_CATEGORIES = {
  quote: { label: "Devis", color: "#3B82F6" },
  invoice: { label: "Factures", color: "#10B981" },
  contract: { label: "Contrats", color: "#8B5CF6" },
  legal: { label: "Documents legaux", color: "#F59E0B" },
  onboarding: { label: "Onboarding", color: "#EC4899" },
  other: { label: "Autres", color: "#6B7280" },
} as const;

type AdminFileCategory = keyof typeof FILE_CATEGORIES;

interface AdminFile {
  id: string;
  project_id: string;
  workspace_default_file_id: string | null;
  name: string;
  description: string | null;
  file_url: string;
  file_type: string;
  category: AdminFileCategory;
  client_visible: boolean;
  signed_at: string | null;
  signed_by: string | null;
  created_at?: string;
}

interface WorkspaceDefaultFile {
  id: string;
  name: string;
  category: string;
}

interface ProjectAdminFilesProps {
  projectId: string;
  workspaceId: string;
  isOwner: boolean;
}

export default function ProjectAdminFiles({
  projectId,
  workspaceId,
  isOwner,
}: ProjectAdminFilesProps) {
  const [files, setFiles] = useState<AdminFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<AdminFileCategory>("other");
  const [newFileName, setNewFileName] = useState("");
  const [newFileDescription, setNewFileDescription] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [signedByName, setSignedByName] = useState("");
  const [expandedCategory, setExpandedCategory] = useState<AdminFileCategory | null>(null);

  const supabase = createClient();

  // Fetch files
  const fetchFiles = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("project_admin_files")
        .select("*")
        .eq("project_id", projectId)
        .order("category")
        .order("created_at", { ascending: false });

      // If not owner, only show client-visible files
      if (!isOwner) {
        query = query.eq("client_visible", true);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching admin files:", error);
        return;
      }

      setFiles(data || []);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  }, [projectId, isOwner, supabase]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // Group files by category
  const filesByCategory = files.reduce((acc, file) => {
    const category = file.category as AdminFileCategory;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(file);
    return acc;
  }, {} as Record<AdminFileCategory, AdminFile[]>);

  // Handle file drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (!isOwner) return;

    const file = e.dataTransfer.files[0];
    if (file) {
      setPendingFile(file);
      setNewFileName(file.name.replace(/\.[^/.]+$/, "")); // Remove extension
      setShowUploadModal(true);
    }
  };

  // Handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingFile(file);
      setNewFileName(file.name.replace(/\.[^/.]+$/, ""));
      setShowUploadModal(true);
    }
  };

  // Upload file
  const handleUpload = async () => {
    if (!pendingFile || !newFileName.trim()) return;

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const fileExt = pendingFile.name.split(".").pop();
      const timestamp = Date.now();
      const storagePath = `admin-files/${workspaceId}/${projectId}/${timestamp}.${fileExt}`;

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
      const { error: dbError } = await supabase.from("project_admin_files").insert({
        project_id: projectId,
        name: newFileName.trim(),
        description: newFileDescription.trim() || null,
        file_url: publicUrl,
        file_type: fileType,
        category: selectedCategory,
        client_visible: false,
      });

      if (dbError) {
        console.error("DB error:", dbError);
        alert("Erreur lors de l'enregistrement");
        return;
      }

      // Reset and refresh
      setPendingFile(null);
      setNewFileName("");
      setNewFileDescription("");
      setSelectedCategory("other");
      setShowUploadModal(false);
      fetchFiles();
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setUploading(false);
    }
  };

  // Toggle client visibility
  const toggleVisibility = async (fileId: string, currentVisible: boolean) => {
    try {
      const { error } = await supabase
        .from("project_admin_files")
        .update({ client_visible: !currentVisible })
        .eq("id", fileId);

      if (error) {
        console.error("Error updating visibility:", error);
        return;
      }

      setFiles((prev) =>
        prev.map((f) =>
          f.id === fileId ? { ...f, client_visible: !currentVisible } : f
        )
      );
    } catch (err) {
      console.error("Error:", err);
    }
  };

  // Delete file
  const deleteFile = async (fileId: string) => {
    if (!confirm("Supprimer ce fichier ?")) return;

    setDeletingId(fileId);
    try {
      const { error } = await supabase
        .from("project_admin_files")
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

  // Mark as signed
  const markAsSigned = async (fileId: string) => {
    if (!signedByName.trim()) {
      alert("Veuillez entrer le nom du signataire");
      return;
    }

    try {
      const { error } = await supabase
        .from("project_admin_files")
        .update({
          signed_at: new Date().toISOString(),
          signed_by: signedByName.trim(),
        })
        .eq("id", fileId);

      if (error) {
        console.error("Error signing file:", error);
        return;
      }

      setFiles((prev) =>
        prev.map((f) =>
          f.id === fileId
            ? { ...f, signed_at: new Date().toISOString(), signed_by: signedByName.trim() }
            : f
        )
      );
      setSigningId(null);
      setSignedByName("");
    } catch (err) {
      console.error("Error:", err);
    }
  };

  // Download file
  const downloadFile = (file: AdminFile) => {
    const link = document.createElement("a");
    link.href = file.file_url;
    link.download = file.name;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Get file type icon
  const getFileTypeIcon = (fileType: string) => {
    switch (fileType) {
      case "pdf":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-error">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 2v6h6M9 15h.01M15 15h.01M9 11h.01M15 11h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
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
      case "spreadsheet":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-success">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 2v6h6M8 13h8M8 17h8M8 9h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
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
          <h2 className="text-subtitle">Documents administratifs</h2>
          <p className="text-sm text-text-muted mt-1">
            {isOwner
              ? "Gerez vos devis, factures et documents legaux"
              : "Documents partages par votre prestataire"}
          </p>
        </div>
        {isOwner && (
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
        )}
      </div>

      {/* Upload drop zone (owner only) */}
      {isOwner && (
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
      )}

      {/* Files grouped by category */}
      {Object.entries(FILE_CATEGORIES).map(([category, config]) => {
        const categoryFiles = filesByCategory[category as AdminFileCategory] || [];
        if (categoryFiles.length === 0 && !isOwner) return null;

        const isExpanded = expandedCategory === category || categoryFiles.length > 0;

        return (
          <div key={category} className="card p-0 overflow-hidden">
            {/* Category header */}
            <button
              onClick={() => setExpandedCategory(expandedCategory === category ? null : category as AdminFileCategory)}
              className="w-full px-5 py-4 flex items-center justify-between hover:bg-bg-subtle transition-colors"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: config.color }}
                />
                <span className="font-medium">{config.label}</span>
                <span className="text-sm text-text-muted">
                  ({categoryFiles.length})
                </span>
              </div>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                className={`text-text-muted transition-transform ${isExpanded ? "rotate-180" : ""}`}
              >
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>

            {/* Category files */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="border-t border-border">
                    {categoryFiles.length === 0 ? (
                      <div className="px-5 py-6 text-center text-text-muted">
                        <p className="text-sm">Aucun fichier dans cette categorie</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-border">
                        {categoryFiles.map((file) => (
                          <div
                            key={file.id}
                            className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-bg-subtle/50 transition-colors"
                          >
                            {/* File info */}
                            <div className="flex items-center gap-4 min-w-0 flex-1">
                              <div className="w-10 h-10 rounded-xl bg-bg-subtle flex items-center justify-center shrink-0">
                                {getFileTypeIcon(file.file_type)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium truncate">{file.name}</p>
                                  {file.workspace_default_file_id && (
                                    <span className="px-2 py-0.5 text-xs rounded-full bg-purple-500/20 text-purple-400">
                                      Defaut
                                    </span>
                                  )}
                                  {file.signed_at && (
                                    <span className="px-2 py-0.5 text-xs rounded-full bg-success/20 text-success flex items-center gap-1">
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                                        <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                      </svg>
                                      Signe
                                    </span>
                                  )}
                                </div>
                                {file.description && (
                                  <p className="text-sm text-text-muted truncate">{file.description}</p>
                                )}
                                {file.signed_at && file.signed_by && (
                                  <p className="text-xs text-text-muted mt-1">
                                    Signe par {file.signed_by} le{" "}
                                    {new Date(file.signed_at).toLocaleDateString("fr-FR")}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 shrink-0">
                              {/* Client visibility toggle (owner only) */}
                              {isOwner && (
                                <button
                                  onClick={() => toggleVisibility(file.id, file.client_visible)}
                                  className={`p-2 rounded-lg transition-colors ${
                                    file.client_visible
                                      ? "bg-success/20 text-success"
                                      : "bg-bg-subtle text-text-muted hover:text-text"
                                  }`}
                                  title={file.client_visible ? "Visible par le client" : "Masque au client"}
                                >
                                  {file.client_visible ? (
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2"/>
                                      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
                                    </svg>
                                  ) : (
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                                      <path d="M1 1l22 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                                    </svg>
                                  )}
                                </button>
                              )}

                              {/* Sign button (owner only, for contracts) */}
                              {isOwner && file.category === "contract" && !file.signed_at && (
                                <>
                                  {signingId === file.id ? (
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="text"
                                        value={signedByName}
                                        onChange={(e) => setSignedByName(e.target.value)}
                                        placeholder="Nom du signataire"
                                        className="input py-1 px-2 text-sm w-32"
                                        autoFocus
                                      />
                                      <button
                                        onClick={() => markAsSigned(file.id)}
                                        className="p-2 rounded-lg bg-success/20 text-success hover:bg-success/30 transition-colors"
                                      >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                          <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                                        </svg>
                                      </button>
                                      <button
                                        onClick={() => { setSigningId(null); setSignedByName(""); }}
                                        className="p-2 rounded-lg bg-bg-subtle text-text-muted hover:text-text transition-colors"
                                      >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                          <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                                        </svg>
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => setSigningId(file.id)}
                                      className="p-2 rounded-lg bg-bg-subtle text-text-muted hover:text-orange transition-colors"
                                      title="Marquer comme signe"
                                    >
                                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                      </svg>
                                    </button>
                                  )}
                                </>
                              )}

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

                              {/* Delete button (owner only) */}
                              {isOwner && (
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
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}

      {/* Empty state */}
      {files.length === 0 && !isOwner && (
        <div className="card p-8 text-center">
          <div className="w-16 h-16 bg-bg-subtle rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className="text-text-muted">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M14 2v6h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <p className="text-text-muted">Aucun document partage pour le moment</p>
        </div>
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && pendingFile && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="card p-6 max-w-md w-full relative overflow-hidden"
            >
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange/10 rounded-full blur-[50px] pointer-events-none" />

              <h3 className="text-subtitle mb-4">Ajouter un document</h3>

              {/* File preview */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-bg-subtle mb-5">
                {getFileTypeIcon(pendingFile.type.includes("pdf") ? "pdf" : "document")}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{pendingFile.name}</p>
                  <p className="text-xs text-text-muted">
                    {(pendingFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>

              {/* Name input */}
              <div className="mb-4">
                <label className="label">Nom du fichier</label>
                <input
                  type="text"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="input"
                  placeholder="Ex: Devis initial"
                />
              </div>

              {/* Description input */}
              <div className="mb-4">
                <label className="label">Description (optionnel)</label>
                <textarea
                  value={newFileDescription}
                  onChange={(e) => setNewFileDescription(e.target.value)}
                  className="input min-h-[80px] resize-none"
                  placeholder="Ex: Devis pour la refonte du site web"
                />
              </div>

              {/* Category selection */}
              <div className="mb-6">
                <label className="label mb-3">Categorie</label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(FILE_CATEGORIES).map(([key, config]) => (
                    <button
                      key={key}
                      onClick={() => setSelectedCategory(key as AdminFileCategory)}
                      className={`
                        p-3 rounded-xl border-2 text-left transition-all
                        ${selectedCategory === key
                          ? "border-orange bg-orange/10"
                          : "border-border hover:border-orange/50"
                        }
                      `}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: config.color }}
                        />
                        <span className="text-sm font-medium">{config.label}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setPendingFile(null);
                    setNewFileName("");
                    setNewFileDescription("");
                  }}
                  className="flex-1 py-3 px-4 rounded-xl border border-border text-text-secondary hover:bg-bg-subtle transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={handleUpload}
                  disabled={uploading || !newFileName.trim()}
                  className="flex-1 py-3 px-4 rounded-xl bg-orange text-black font-medium hover:bg-orange-hover transition-colors shadow-[0_4px_20px_rgba(255,102,0,0.3)] disabled:opacity-50"
                >
                  {uploading ? "Upload..." : "Ajouter"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
