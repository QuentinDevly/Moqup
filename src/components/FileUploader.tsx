"use client";

import { useState, useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { File as FileType } from "@/types/database";
import { logFileUpload } from "@/lib/activity";

interface ExistingFile {
  id: string;
  title: string;
  version: number;
}

interface VersionUploadModalProps {
  existingFile: ExistingFile;
  onNewVersion: (changelog: string) => void;
  onReplace: () => void;
  onCancel: () => void;
}

function VersionUploadModal({ existingFile, onNewVersion, onReplace, onCancel }: VersionUploadModalProps) {
  const [changelog, setChangelog] = useState("");
  const [mode, setMode] = useState<"choose" | "version">("choose");

  if (mode === "version") {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="card p-6 sm:p-8 max-w-md w-full relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange/10 rounded-full blur-[50px] pointer-events-none" />

          <h3 className="text-subtitle mb-2">Nouvelle version</h3>
          <p className="text-text-muted text-sm mb-5">
            Version {existingFile.version + 1} de <span className="text-orange">{existingFile.title}</span>
          </p>

          <div className="mb-5">
            <label className="label">Notes de version (optionnel)</label>
            <textarea
              value={changelog}
              onChange={(e) => setChangelog(e.target.value)}
              placeholder="Ex: Correction des couleurs, ajustement du layout..."
              className="input min-h-[100px] resize-none"
              autoFocus
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 py-3 px-4 rounded-xl border border-border text-text-secondary hover:bg-bg-subtle transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={() => onNewVersion(changelog)}
              className="flex-1 py-3 px-4 rounded-xl bg-orange text-black font-medium hover:bg-orange-hover transition-colors shadow-[0_4px_20px_rgba(255,102,0,0.3)]"
            >
              Uploader v{existingFile.version + 1}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card p-6 sm:p-8 max-w-md w-full relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange/10 rounded-full blur-[50px] pointer-events-none" />

        <h3 className="text-subtitle mb-2">Fichier existant detecte</h3>
        <p className="text-text-muted text-sm mb-5">
          Un fichier nomme <span className="text-orange font-medium">{existingFile.title}</span> existe deja (v{existingFile.version}).
        </p>

        <div className="space-y-3 mb-5">
          <button
            onClick={() => setMode("version")}
            className="w-full p-4 rounded-xl border-2 border-orange/30 bg-orange/5 hover:border-orange hover:bg-orange/10 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange/20 flex items-center justify-center shrink-0 group-hover:bg-orange/30 transition-colors">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5v14M5 12l7-7 7 7" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div>
                <p className="font-semibold text-text">Nouvelle version</p>
                <p className="text-sm text-text-muted">Creer la version {existingFile.version + 1} (garde l'historique)</p>
              </div>
            </div>
          </button>

          <button
            onClick={onReplace}
            className="w-full p-4 rounded-xl border border-border hover:border-border-hover hover:bg-bg-subtle transition-all text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-bg-subtle flex items-center justify-center shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M4 4v5h5M20 20v-5h-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M20.49 9A9 9 0 0 0 5.64 5.64L4 7m16 10l-1.64 1.36A9 9 0 0 1 3.51 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div>
                <p className="font-semibold text-text">Remplacer</p>
                <p className="text-sm text-text-muted">Ecrase le fichier existant</p>
              </div>
            </div>
          </button>
        </div>

        <button
          onClick={onCancel}
          className="w-full py-3 text-text-secondary hover:text-text transition-colors"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}

interface FileUploaderProps {
  projectId: string;
  workspaceId?: string;
  spaceId?: string;
  existingFiles?: FileType[];
  targetFileId?: string; // Pour uploader directement une nouvelle version d'un fichier specifique
  onVersionUploaded?: () => void;
}

export default function FileUploader({
  projectId,
  workspaceId,
  spaceId,
  existingFiles = [],
  targetFileId,
  onVersionUploaded
}: FileUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [matchingExistingFile, setMatchingExistingFile] = useState<ExistingFile | null>(null);
  const [changelogInput, setChangelogInput] = useState("");
  const [showVersionInput, setShowVersionInput] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  // Si targetFileId est fourni, afficher directement l'input pour nouvelle version
  const targetFile = targetFileId
    ? existingFiles.find(f => f.id === targetFileId)
    : null;

  const uploadFile = async (file: File, options?: {
    asNewVersion?: boolean;
    existingFileId?: string;
    changelog?: string;
    replaceExisting?: boolean;
  }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const fileExt = file.name.split(".").pop();
    const isVideo = file.type.startsWith("video/");
    const isPdf = file.type === "application/pdf";

    // Note: page_count extraction disabled - column not in database yet
    // Can be re-enabled once page_count column is added to files table

    // Nouveau chemin de stockage avec versioning
    const timestamp = Date.now();
    let storagePath: string;

    if (options?.asNewVersion && options.existingFileId) {
      // Format: {user_id}/{project_id}/{file_id}/v{timestamp}.{ext}
      storagePath = `${user.id}/${projectId}/${options.existingFileId}/v${timestamp}.${fileExt}`;
    } else {
      // Nouveau fichier: {user_id}/{project_id}/{timestamp}.{ext}
      storagePath = `${user.id}/${projectId}/${timestamp}.${fileExt}`;
    }

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from("files")
      .upload(storagePath, file);

    if (uploadError) {
      console.error("Upload error:", uploadError);
      alert("Erreur lors de l'upload");
      return;
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from("files")
      .getPublicUrl(storagePath);

    if (options?.asNewVersion && options.existingFileId) {
      // Creer une nouvelle version
      const { error: versionError } = await supabase
        .from("file_versions")
        .insert({
          file_id: options.existingFileId,
          url: publicUrl,
          size: file.size,
          uploaded_by: user.email || user.id,
          changelog: options.changelog || null,
        });

      if (versionError) {
        console.error("Version error:", versionError);
        alert("Erreur lors de la creation de la version");
        return;
      }
    } else if (options?.replaceExisting && options.existingFileId) {
      // Remplacer le fichier existant (mise a jour simple)
      const { error: updateError } = await supabase
        .from("files")
        .update({
          url: publicUrl,
          size: file.size,
        })
        .eq("id", options.existingFileId);

      if (updateError) {
        console.error("Update error:", updateError);
        alert("Erreur lors du remplacement");
        return;
      }
    } else {
      // Determine file type
      const fileType = isPdf ? "pdf" : isVideo ? "video" : "image";

      // Creer un nouveau fichier
      const insertData: Record<string, unknown> = {
        project_id: projectId,
        title: file.name,
        type: fileType,
        url: publicUrl,
        size: file.size,
        status: "review",
      };

      // Only include space_id if it's provided
      if (spaceId) {
        insertData.space_id = spaceId;
      }

      const { data: newFile, error: dbError } = await supabase
        .from("files")
        .insert(insertData)
        .select()
        .single();

      if (dbError) {
        console.error("DB error:", dbError);
        alert(`Erreur lors de l'enregistrement: ${dbError.message}`);
        return;
      }

      // Creer la version initiale
      if (newFile) {
        await supabase.from("file_versions").insert({
          file_id: newFile.id,
          url: publicUrl,
          size: file.size,
          uploaded_by: user.email || user.id,
          changelog: "Version initiale",
        });

        // Log activity for new file upload
        if (workspaceId) {
          await logFileUpload(
            workspaceId,
            projectId,
            newFile.id,
            file.name,
            fileType,
            user.email || "Utilisateur",
            user.email
          );
        }

        // Send Slack/Discord notification (async, non-blocking)
        fetch("/api/files/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            file_id: newFile.id,
            event_type: "file_uploaded",
          }),
        }).catch(console.error);
      }
    }

    onVersionUploaded?.();
    router.refresh();
  };

  const checkExistingFile = (file: File): ExistingFile | null => {
    const existingFile = existingFiles.find(
      ef => ef.title.toLowerCase() === file.name.toLowerCase()
    );
    if (existingFile) {
      return {
        id: existingFile.id,
        title: existingFile.title,
        version: existingFile.version,
      };
    }
    return null;
  };

  const handleFiles = async (files: FileList) => {
    const file = files[0]; // Traiter un fichier a la fois pour la gestion des versions
    if (!file) return;

    const isValidType = file.type.startsWith("image/") ||
                        file.type.startsWith("video/") ||
                        file.type === "application/pdf";

    if (!isValidType) {
      alert("Seuls les images, videos et PDF sont acceptes");
      return;
    }

    // Limit PDF size to 50MB
    const MAX_PDF_SIZE = 50 * 1024 * 1024; // 50MB
    if (file.type === "application/pdf" && file.size > MAX_PDF_SIZE) {
      alert("La taille maximale pour les PDF est de 50MB");
      return;
    }

    // Si on upload vers un fichier cible specifique (nouvelle version directe)
    if (targetFileId && targetFile) {
      setPendingFile(file);
      setMatchingExistingFile({
        id: targetFile.id,
        title: targetFile.title,
        version: targetFile.version,
      });
      return;
    }

    // Verifier si un fichier avec le meme nom existe
    const existing = checkExistingFile(file);
    if (existing) {
      setPendingFile(file);
      setMatchingExistingFile(existing);
      return;
    }

    // Upload direct pour nouveau fichier
    setUploading(true);
    await uploadFile(file);
    setUploading(false);
  };

  const handleNewVersion = async (changelog: string) => {
    if (!pendingFile || !matchingExistingFile) return;

    setUploading(true);
    setPendingFile(null);
    setMatchingExistingFile(null);

    await uploadFile(pendingFile, {
      asNewVersion: true,
      existingFileId: matchingExistingFile.id,
      changelog,
    });

    setUploading(false);
  };

  const handleReplace = async () => {
    if (!pendingFile || !matchingExistingFile) return;

    setUploading(true);
    setPendingFile(null);
    setMatchingExistingFile(null);

    await uploadFile(pendingFile, {
      replaceExisting: true,
      existingFileId: matchingExistingFile.id,
    });

    setUploading(false);
  };

  const handleCancel = () => {
    setPendingFile(null);
    setMatchingExistingFile(null);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [existingFiles, targetFileId]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  // Mode compact pour upload de nouvelle version
  if (targetFileId && targetFile) {
    return (
      <>
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`
            border-2 border-dashed rounded-xl p-4 text-center transition-all cursor-pointer
            ${dragOver ? "border-orange bg-orange/5" : "border-border hover:border-orange/50"}
            ${uploading ? "opacity-50 pointer-events-none" : ""}
          `}
        >
          <input
            type="file"
            id={`file-upload-${targetFileId}`}
            accept="image/*,video/*,application/pdf"
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
            className="hidden"
          />
          <label htmlFor={`file-upload-${targetFileId}`} className="cursor-pointer block">
            <div className="flex items-center justify-center gap-3">
              <div className="w-10 h-10 bg-orange-muted rounded-xl flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5v14M5 12l7-7 7 7" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="text-left">
                <p className="font-medium text-sm">
                  {uploading ? "Upload en cours..." : "Uploader nouvelle version"}
                </p>
                <p className="text-xs text-text-muted">
                  Glisse un fichier ou clique pour v{targetFile.version + 1}
                </p>
              </div>
            </div>
          </label>
        </div>

        {pendingFile && matchingExistingFile && (
          <VersionUploadModal
            existingFile={matchingExistingFile}
            onNewVersion={handleNewVersion}
            onReplace={handleReplace}
            onCancel={handleCancel}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          card border-2 border-dashed rounded-2xl p-10 text-center transition-all
          ${dragOver ? "border-orange bg-orange/5 shadow-[0_0_40px_rgba(255,102,0,0.15)]" : "border-border"}
          ${uploading ? "opacity-50 pointer-events-none" : "hover:border-orange/50"}
        `}
      >
        <input
          type="file"
          id="file-upload"
          multiple
          accept="image/*,video/*,application/pdf"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
          className="hidden"
        />
        <label htmlFor="file-upload" className="cursor-pointer">
          <div className="w-16 h-16 bg-orange-muted rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12l7-7 7 7" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <p className="font-semibold text-lg mb-2">
            {uploading ? "Upload en cours..." : "Glisse tes fichiers ici"}
          </p>
          <p className="text-sm text-text-muted">
            ou <span className="text-orange">clique pour selectionner</span> (images, videos, PDF)
          </p>
          {existingFiles.length > 0 && (
            <p className="text-xs text-text-muted mt-3 bg-bg-subtle px-3 py-1.5 rounded-full inline-block">
              Un fichier existant avec le meme nom creera une nouvelle version
            </p>
          )}
        </label>
      </div>

      {pendingFile && matchingExistingFile && (
        <VersionUploadModal
          existingFile={matchingExistingFile}
          onNewVersion={handleNewVersion}
          onReplace={handleReplace}
          onCancel={handleCancel}
        />
      )}
    </>
  );
}
