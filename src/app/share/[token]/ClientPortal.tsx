"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import {
  ProgressBar,
  FileStatusFilter,
  ClientFileCard,
  ApprovalButtons,
  PasswordProtection,
  MobileSwipeView,
  VersionTimeline,
} from "@/components/client-portal";
import type { FilterStatus } from "@/components/client-portal";
import ImageViewer from "@/components/ImageViewer";
import VideoViewer from "@/components/VideoViewer";
import AnnotationThread from "@/components/AnnotationThread";
import OnlineUsers from "@/components/presence/OnlineUsers";
import { RemoteCursors } from "@/components/presence/LiveCursor";
import TypingIndicator from "@/components/presence/TypingIndicator";
import VersionCompare from "@/components/VersionCompare";
import { NotificationProvider, useNotifications } from "@/components/RealtimeNotification";
import { useRealtimeAnnotations } from "@/hooks/useRealtimeAnnotations";
import { usePresence } from "@/hooks/usePresence";
import type { AnnotationWithReplies, AnnotationReply, FileVersion } from "@/types/database";

// Lazy load PDFViewer
const PDFViewer = dynamic(() => import("@/components/PDFViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-orange/30 border-t-orange rounded-full animate-spin" />
        <p className="text-text-muted">Chargement du PDF...</p>
      </div>
    </div>
  ),
});

interface FileWithAnnotations {
  id: string;
  title: string;
  type: "image" | "video" | "pdf";
  url: string;
  thumbnail_url?: string | null;
  version: number;
  current_version_id: string | null;
  status: string;
  duration?: number | null;
  page_count?: number | null;
  annotations: AnnotationWithReplies[];
  versions?: FileVersion[];
}

interface ClientPortalProps {
  project: {
    id: string;
    name: string;
    client_name: string | null;
    share_password?: string | null;
  };
  workspace: {
    id: string;
    name: string;
    logo_url: string | null;
    brand_color: string | null;
    plan?: "free" | "solo" | "team";
  };
  files: FileWithAnnotations[];
  shareToken: string;
  isPasswordProtected: boolean;
  isAuthenticated: boolean;
}

function ClientPortalContent({
  project,
  workspace,
  files: initialFiles,
  shareToken,
  isPasswordProtected,
  isAuthenticated: initialAuth,
}: ClientPortalProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();
  const { addNotification } = useNotifications();

  // Check for deep-linked file ID
  const initialFileId = searchParams.get("file");
  const initialFile = initialFileId
    ? initialFiles.find(f => f.id === initialFileId) || null
    : null;

  const [files, setFiles] = useState<FileWithAnnotations[]>(initialFiles);
  const [selectedFile, setSelectedFile] = useState<FileWithAnnotations | null>(initialFile);
  const [clientName, setClientName] = useState("");
  const [showNamePrompt, setShowNamePrompt] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(initialAuth);
  const [activeFilter, setActiveFilter] = useState<FilterStatus>("all");
  const [selectedAnnotation, setSelectedAnnotation] = useState<AnnotationWithReplies | null>(null);
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [previewingVersion, setPreviewingVersion] = useState<FileVersion | null>(null);
  const [showVersionCompare, setShowVersionCompare] = useState(false);
  const [compareVersions, setCompareVersions] = useState<[FileVersion, FileVersion] | null>(null);
  const [newAnnotationId, setNewAnnotationId] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileFileIndex, setMobileFileIndex] = useState(0);
  const [viewerRef, setViewerRef] = useState<HTMLDivElement | null>(null);

  const brandColor = workspace.brand_color || "#ff6600";
  const showPoweredBy = workspace.plan === "free" || !workspace.plan;

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Filter files
  const filteredFiles = files.filter((file) => {
    if (activeFilter === "all") return true;
    return file.status === activeFilter;
  });

  // Calculate counts
  const counts = {
    all: files.length,
    review: files.filter((f) => f.status === "review").length,
    approved: files.filter((f) => f.status === "approved").length,
    rejected: files.filter((f) => f.status === "rejected").length,
  };

  // Realtime annotations
  const {
    annotations: realtimeAnnotations,
    loading: annotationsLoading,
  } = useRealtimeAnnotations({
    fileId: selectedFile?.id || "",
    initialAnnotations: selectedFile?.annotations || [],
    onNewAnnotation: (annotation) => {
      if (annotation.author_name === clientName) return;
      setNewAnnotationId(annotation.id);
      setTimeout(() => setNewAnnotationId(null), 2000);
      addNotification({
        type: "annotation",
        title: "Nouvelle annotation",
        message: annotation.comment,
        authorName: annotation.author_name,
      });
    },
    onAnnotationUpdate: (annotation) => {
      if (annotation.author_name === clientName) return;
      addNotification({
        type: "status",
        title: annotation.resolved ? "Annotation resolue" : "Annotation rouverte",
        message: `Par ${annotation.author_name}`,
        authorName: annotation.author_name,
      });
    },
  });

  // Presence
  const {
    onlineUsers,
    updateCursor,
    setTyping,
    isConnected,
  } = usePresence({
    channelName: `file:${selectedFile?.id || ""}`,
    userName: clientName || "Visiteur",
    cursorThrottle: 50,
  });

  // Update local state when realtime annotations change
  useEffect(() => {
    if (selectedFile && realtimeAnnotations.length > 0) {
      setSelectedFile((prev) => {
        if (!prev) return null;
        return { ...prev, annotations: realtimeAnnotations };
      });
      setFiles((prevFiles) =>
        prevFiles.map((file) =>
          file.id === selectedFile.id
            ? { ...file, annotations: realtimeAnnotations }
            : file
        )
      );
    }
  }, [realtimeAnnotations, selectedFile?.id]);

  // Track cursor
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!viewerRef || !isConnected) return;
      const rect = viewerRef.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      updateCursor(x, y);
    },
    [viewerRef, updateCursor, isConnected]
  );

  // Password authentication
  const handlePasswordAuth = async (password: string): Promise<boolean> => {
    try {
      const response = await fetch("/api/share/verify-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: shareToken, password }),
      });
      const data = await response.json();
      if (data.success) {
        setIsAuthenticated(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Approve file
  const handleApprove = async () => {
    if (!selectedFile) return;
    const { error } = await supabase
      .from("files")
      .update({ status: "approved" })
      .eq("id", selectedFile.id);

    if (!error) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === selectedFile.id ? { ...f, status: "approved" } : f
        )
      );
      setSelectedFile((prev) =>
        prev ? { ...prev, status: "approved" } : null
      );

      // Log activity
      await supabase.from("activities").insert({
        workspace_id: workspace.id,
        project_id: project.id,
        file_id: selectedFile.id,
        type: "annotation_status_changed",
        actor_name: clientName,
        metadata: { action: "approved", fileName: selectedFile.title },
      });

      addNotification({
        type: "status",
        title: "Fichier approuve",
        message: `${selectedFile.title} a ete approuve`,
      });
    }
  };

  // Request changes
  const handleRequestChanges = async (feedback: string) => {
    if (!selectedFile) return;

    // Update status
    const { error: statusError } = await supabase
      .from("files")
      .update({ status: "rejected" })
      .eq("id", selectedFile.id);

    if (statusError) return;

    // Add annotation with feedback
    const { error: annotationError } = await supabase.from("annotations").insert({
      file_id: selectedFile.id,
      author_name: clientName,
      x_percent: 50,
      y_percent: 50,
      comment: `Demande de modifications: ${feedback}`,
      resolved: false,
    });

    if (!annotationError) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === selectedFile.id ? { ...f, status: "rejected" } : f
        )
      );
      setSelectedFile((prev) =>
        prev ? { ...prev, status: "rejected" } : null
      );

      // Log activity
      await supabase.from("activities").insert({
        workspace_id: workspace.id,
        project_id: project.id,
        file_id: selectedFile.id,
        type: "annotation_status_changed",
        actor_name: clientName,
        metadata: {
          action: "rejected",
          fileName: selectedFile.title,
          feedback,
        },
      });

      addNotification({
        type: "status",
        title: "Retours envoyes",
        message: "Vos demandes de modifications ont ete transmises",
      });
    }
  };

  // Handle reply
  const handleAddReply = async (
    content: string,
    authorName: string,
    authorEmail?: string
  ) => {
    if (!selectedAnnotation) return;
    setTyping(false);

    const { data, error } = await supabase
      .from("annotation_replies")
      .insert({
        annotation_id: selectedAnnotation.id,
        content,
        author_name: authorName,
        author_email: authorEmail || null,
      })
      .select()
      .single();

    if (!error && data) {
      const newReply = data as AnnotationReply;
      setSelectedAnnotation((prev) => {
        if (!prev) return null;
        return { ...prev, replies: [...(prev.replies || []), newReply] };
      });
      setFiles((prevFiles) =>
        prevFiles.map((file) => ({
          ...file,
          annotations: file.annotations.map((ann) =>
            ann.id === selectedAnnotation.id
              ? { ...ann, replies: [...(ann.replies || []), newReply] }
              : ann
          ),
        }))
      );
    }
  };

  const handleVersionSelect = (version: FileVersion) => {
    setPreviewingVersion(version);
    setShowVersionHistory(false);
  };

  const handleVersionCompare = (v1: FileVersion, v2: FileVersion) => {
    setCompareVersions([v1, v2]);
    setShowVersionCompare(true);
  };

  const displayUrl = previewingVersion?.url || selectedFile?.url;

  // Show password protection screen
  if (isPasswordProtected && !isAuthenticated) {
    return (
      <PasswordProtection
        projectName={project.name}
        workspaceName={workspace.name}
        workspaceLogo={workspace.logo_url}
        brandColor={brandColor}
        onAuthenticate={handlePasswordAuth}
      />
    );
  }

  // Show name prompt
  if (showNamePrompt) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center px-6 relative overflow-hidden">
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full blur-[120px] pointer-events-none opacity-10"
          style={{ backgroundColor: brandColor }}
        />

        <div className="relative w-full max-w-md">
          <div className="flex items-center justify-center gap-3 mb-12">
            {workspace.logo_url ? (
              <img
                src={workspace.logo_url}
                alt={workspace.name}
                className="w-11 h-11 rounded-xl object-cover shadow-lg"
              />
            ) : (
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg"
                style={{
                  backgroundColor: brandColor,
                  boxShadow: `0 4px 20px ${brandColor}50`,
                }}
              >
                <span className="text-black font-bold text-xl">
                  {workspace.name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <span className="font-semibold text-2xl text-text">{workspace.name}</span>
          </div>

          <div className="card p-10">
            <div className="text-center mb-10">
              <h1 className="text-headline mb-2">{project.name}</h1>
              <p className="text-text-secondary">
                Pour laisser des commentaires, entre ton nom
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (clientName.trim()) {
                  setShowNamePrompt(false);
                }
              }}
            >
              <div className="mb-6">
                <label className="label">Ton nom</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Jean Dupont"
                  className="input"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                disabled={!clientName.trim()}
                className="w-full py-4 font-medium rounded-full transition-all disabled:opacity-50"
                style={{
                  backgroundColor: brandColor,
                  color: "#000000",
                  boxShadow: `0 4px 30px ${brandColor}60`,
                }}
              >
                Acceder au projet
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Mobile swipe view when file selected
  if (isMobile && selectedFile) {
    return (
      <div className="min-h-screen bg-bg flex flex-col">
        {/* Mobile Header */}
        <header className="border-b border-border bg-bg-elevated/80 backdrop-blur-xl p-4 shrink-0">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedFile(null)}
              className="flex items-center gap-2 text-text-secondary"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Retour
            </button>
            <h1 className="font-semibold text-text truncate max-w-[50%]">
              {selectedFile.title}
            </h1>
            <div className="w-16" />
          </div>
        </header>

        {/* File viewer */}
        <div className="flex-1 overflow-hidden">
          {selectedFile.type === "image" ? (
            <ImageViewer
              file={{ ...selectedFile, url: displayUrl || selectedFile.url }}
              annotations={previewingVersion ? [] : realtimeAnnotations}
              isOwner={false}
              authorName={clientName}
              onAnnotationClick={(ann) => setSelectedAnnotation(ann)}
              highlightedAnnotationId={newAnnotationId}
            />
          ) : selectedFile.type === "pdf" ? (
            <PDFViewer
              file={{ ...selectedFile, url: displayUrl || selectedFile.url }}
              annotations={previewingVersion ? [] : realtimeAnnotations}
              isOwner={false}
              authorName={clientName}
              onAnnotationClick={(ann) => setSelectedAnnotation(ann)}
              highlightedAnnotationId={newAnnotationId}
            />
          ) : (
            <VideoViewer
              file={{ ...selectedFile, url: displayUrl || selectedFile.url }}
              annotations={previewingVersion ? [] : realtimeAnnotations}
              isOwner={false}
              authorName={clientName}
              onAnnotationClick={(ann) => setSelectedAnnotation(ann)}
            />
          )}
        </div>

        {/* Mobile approval buttons */}
        <div className="p-4 border-t border-border bg-bg-card shrink-0">
          <ApprovalButtons
            fileId={selectedFile.id}
            currentStatus={selectedFile.status}
            onApprove={handleApprove}
            onRequestChanges={handleRequestChanges}
            brandColor={brandColor}
          />
        </div>

        {/* Annotation thread modal */}
        {selectedAnnotation && (
          <AnnotationThread
            annotation={selectedAnnotation}
            replies={selectedAnnotation.replies || []}
            onAddReply={handleAddReply}
            onClose={() => setSelectedAnnotation(null)}
            brandColor={brandColor}
            clientName={clientName}
            annotationIndex={
              (realtimeAnnotations.findIndex((a) => a.id === selectedAnnotation.id) ?? 0) + 1
            }
            onTypingChange={(isTyping) => setTyping(isTyping, selectedAnnotation?.id)}
            typingUsers={onlineUsers.filter((u) => u.isTyping && u.typingIn === selectedAnnotation.id)}
          />
        )}
      </div>
    );
  }

  // Main portal view
  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-bg-elevated/80 backdrop-blur-xl shrink-0">
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {workspace.logo_url ? (
              <img
                src={workspace.logo_url}
                alt={workspace.name}
                className="w-9 h-9 rounded-xl object-cover"
              />
            ) : (
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: brandColor,
                  boxShadow: `0 4px 15px ${brandColor}40`,
                }}
              >
                <span className="text-black font-bold">
                  {workspace.name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <div>
              <h1 className="font-semibold text-text">{project.name}</h1>
              <p className="text-sm text-text-muted">Par {workspace.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {onlineUsers.length > 0 && (
              <>
                <OnlineUsers
                  users={onlineUsers}
                  brandColor={brandColor}
                  maxVisible={4}
                />
                <div className="h-4 w-px bg-border hidden sm:block" />
              </>
            )}
            <div className="text-sm text-text-muted hidden sm:flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${isConnected ? "bg-success animate-pulse" : "bg-text-muted"}`}
              />
              Connecte en tant que <span className="text-text font-medium">{clientName}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      {!selectedFile ? (
        // Files list view
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
            {/* Progress bar */}
            <div className="card p-5 sm:p-6 mb-6">
              <ProgressBar
                approved={counts.approved}
                total={counts.all}
                brandColor={brandColor}
              />
            </div>

            {/* Filters */}
            <div className="mb-6">
              <FileStatusFilter
                activeFilter={activeFilter}
                onFilterChange={setActiveFilter}
                counts={counts}
                brandColor={brandColor}
              />
            </div>

            {/* Files grid */}
            {filteredFiles.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {filteredFiles.map((file) => (
                  <ClientFileCard
                    key={file.id}
                    file={file}
                    onSelect={() => setSelectedFile(file)}
                    brandColor={brandColor}
                  />
                ))}
              </div>
            ) : (
              <div className="card p-10 text-center">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ backgroundColor: `${brandColor}20` }}
                >
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M9 12h6M12 9v6"
                      stroke={brandColor}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <rect
                      x="3"
                      y="3"
                      width="18"
                      height="18"
                      rx="2"
                      stroke={brandColor}
                      strokeWidth="2"
                    />
                  </svg>
                </div>
                <p className="text-text-secondary font-medium">Aucun fichier</p>
                <p className="text-sm text-text-muted mt-1">
                  {activeFilter !== "all"
                    ? "Aucun fichier ne correspond a ce filtre"
                    : "Les fichiers apparaitront ici une fois uploades"}
                </p>
              </div>
            )}
          </div>
        </main>
      ) : (
        // File detail view
        <div className="flex-1 flex overflow-hidden">
          {/* File List Sidebar */}
          <div className="w-72 border-r border-border bg-bg-card overflow-y-auto hidden lg:block">
            <div className="p-5">
              <h2 className="text-sm font-semibold text-text-secondary mb-4 flex items-center gap-2">
                <span style={{ color: brandColor }}>&#9679;</span>
                Fichiers ({files.length})
              </h2>
              <div className="space-y-2">
                {files.map((file) => (
                  <button
                    key={file.id}
                    onClick={() => {
                      setSelectedFile(file);
                      setPreviewingVersion(null);
                    }}
                    className={`w-full text-left p-3 rounded-xl transition-all text-sm ${
                      selectedFile?.id === file.id
                        ? "bg-bg-subtle border shadow-md"
                        : "hover:bg-bg-subtle border border-transparent"
                    }`}
                    style={{
                      borderColor: selectedFile?.id === file.id ? brandColor : undefined,
                    }}
                  >
                    <p className="font-medium text-text truncate">{file.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{
                          backgroundColor:
                            file.status === "approved"
                              ? "rgba(0, 210, 106, 0.15)"
                              : file.status === "rejected"
                              ? "rgba(255, 59, 48, 0.15)"
                              : "rgba(255, 204, 0, 0.15)",
                          color:
                            file.status === "approved"
                              ? "#00d26a"
                              : file.status === "rejected"
                              ? "#ff3b30"
                              : "#ffcc00",
                        }}
                      >
                        {file.status === "approved"
                          ? "Approuve"
                          : file.status === "rejected"
                          ? "Modifications"
                          : "A reviewer"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main viewer */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Back button (mobile) */}
            <div className="lg:hidden p-4 border-b border-border bg-bg-card shrink-0">
              <button
                onClick={() => setSelectedFile(null)}
                className="flex items-center gap-2 text-text-secondary"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                Retour aux fichiers
              </button>
            </div>

            {/* Viewer */}
            <div
              ref={setViewerRef}
              className="flex-1 relative overflow-hidden"
              onMouseMove={handleMouseMove}
            >
              <RemoteCursors users={onlineUsers} containerRef={{ current: viewerRef } as React.RefObject<HTMLElement>} />

              {/* Version preview banner */}
              {previewingVersion && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-bg-card border border-border rounded-xl px-4 py-2 flex items-center gap-3 shadow-lg">
                  <span className="text-sm">
                    Apercu de la{" "}
                    <span className="font-semibold" style={{ color: brandColor }}>
                      version {previewingVersion.version_number}
                    </span>
                  </span>
                  <button
                    onClick={() => setPreviewingVersion(null)}
                    className="text-xs px-3 py-1 text-black rounded-lg font-medium transition-colors"
                    style={{ backgroundColor: brandColor }}
                  >
                    Revenir a l'actuelle
                  </button>
                </div>
              )}

              {selectedFile.type === "image" ? (
                <ImageViewer
                  file={{ ...selectedFile, url: displayUrl || selectedFile.url }}
                  annotations={previewingVersion ? [] : realtimeAnnotations}
                  isOwner={false}
                  authorName={clientName}
                  onAnnotationClick={(ann) => setSelectedAnnotation(ann)}
                  highlightedAnnotationId={newAnnotationId}
                />
              ) : selectedFile.type === "pdf" ? (
                <PDFViewer
                  file={{ ...selectedFile, url: displayUrl || selectedFile.url }}
                  annotations={previewingVersion ? [] : realtimeAnnotations}
                  isOwner={false}
                  authorName={clientName}
                  onAnnotationClick={(ann) => setSelectedAnnotation(ann)}
                  highlightedAnnotationId={newAnnotationId}
                />
              ) : (
                <VideoViewer
                  file={{ ...selectedFile, url: displayUrl || selectedFile.url }}
                  annotations={previewingVersion ? [] : realtimeAnnotations}
                  isOwner={false}
                  authorName={clientName}
                  onAnnotationClick={(ann) => setSelectedAnnotation(ann)}
                />
              )}
            </div>

            {/* Approval buttons */}
            <div className="p-4 border-t border-border bg-bg-card shrink-0">
              <ApprovalButtons
                fileId={selectedFile.id}
                currentStatus={selectedFile.status}
                onApprove={handleApprove}
                onRequestChanges={handleRequestChanges}
                brandColor={brandColor}
              />
            </div>
          </div>

          {/* Right sidebar */}
          <div className="w-80 border-l border-border bg-bg-card overflow-y-auto hidden xl:block">
            {/* Tabs */}
            <div className="p-4 border-b border-border flex gap-2">
              <button
                onClick={() => setShowVersionHistory(false)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                  !showVersionHistory
                    ? "text-black"
                    : "text-text-muted hover:bg-bg-subtle"
                }`}
                style={!showVersionHistory ? { backgroundColor: brandColor } : undefined}
              >
                Annotations
              </button>
              <button
                onClick={() => setShowVersionHistory(true)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${
                  showVersionHistory
                    ? "text-black"
                    : "text-text-muted hover:bg-bg-subtle"
                }`}
                style={showVersionHistory ? { backgroundColor: brandColor } : undefined}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                Versions
              </button>
            </div>

            {showVersionHistory ? (
              <div className="p-4">
                {selectedFile.versions && selectedFile.versions.length > 0 ? (
                  <VersionTimeline
                    versions={selectedFile.versions}
                    currentVersionId={selectedFile.current_version_id}
                    onVersionSelect={handleVersionSelect}
                    onCompare={handleVersionCompare}
                    brandColor={brandColor}
                  />
                ) : (
                  <div className="py-10 text-center">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                      style={{ backgroundColor: `${brandColor}20` }}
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
                )}
              </div>
            ) : (
              <>
                <div className="p-5 border-b border-border">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-text flex items-center gap-2">
                      <span style={{ color: brandColor }}>&#9679;</span>
                      Annotations ({realtimeAnnotations.length})
                    </h2>
                    {annotationsLoading && (
                      <div
                        className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin"
                        style={{ borderColor: brandColor }}
                      />
                    )}
                  </div>
                </div>

                {/* Typing indicator */}
                {onlineUsers.some((u) => u.isTyping && !u.typingIn) && (
                  <div className="px-5 py-2 border-b border-border">
                    <TypingIndicator users={onlineUsers} brandColor={brandColor} />
                  </div>
                )}

                {/* Annotations list */}
                <div className="divide-y divide-border">
                  {realtimeAnnotations.map((annotation, index) => {
                    const replyCount = annotation.replies?.length || 0;
                    const isNew = annotation.id === newAnnotationId;

                    return (
                      <button
                        key={annotation.id}
                        onClick={() => setSelectedAnnotation(annotation)}
                        className={`w-full p-5 hover:bg-bg-card-hover transition-colors text-left group ${
                          isNew ? "animate-highlight" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative">
                            <div
                              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: `${brandColor}20`,
                                boxShadow: `0 2px 8px ${brandColor}20`,
                              }}
                            >
                              <span style={{ color: brandColor }} className="text-xs font-bold">
                                {index + 1}
                              </span>
                            </div>
                            {replyCount > 0 && (
                              <div
                                className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold"
                                style={{ backgroundColor: brandColor, color: "#000" }}
                              >
                                {replyCount}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-sm" style={{ color: brandColor }}>
                                {annotation.author_name}
                              </p>
                              <span className="text-xs text-text-muted">
                                {new Date(annotation.created_at).toLocaleDateString("fr-FR", {
                                  day: "numeric",
                                  month: "short",
                                })}
                              </span>
                            </div>
                            <p className="text-sm text-text-secondary mt-1 line-clamp-2">
                              {annotation.comment}
                            </p>
                            {annotation.resolved && (
                              <span className="text-xs text-success inline-flex items-center gap-1 bg-success/10 px-2 py-0.5 rounded-full mt-2">
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                  <path
                                    d="M2 5l2 2 4-4"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                                Resolu
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {realtimeAnnotations.length === 0 && !annotationsLoading && (
                    <div className="p-10 text-center">
                      <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                        style={{ backgroundColor: `${brandColor}20` }}
                      >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                          <path d="M12 5v14M5 12h14" stroke={brandColor} strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </div>
                      <p className="text-text-secondary font-medium">Aucune annotation</p>
                      <p className="text-sm text-text-muted mt-1">
                        Clique sur {selectedFile.type === "video" ? "la video" : selectedFile.type === "pdf" ? "le PDF" : "l'image"} pour commenter
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Powered by footer */}
      {showPoweredBy && (
        <footer className="border-t border-border bg-bg-elevated/50 backdrop-blur-sm py-3 shrink-0">
          <div className="px-6 flex items-center justify-center">
            <a
              href="https://moqup.io"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-text-muted hover:text-text transition-colors text-sm"
            >
              <span>Propulse par</span>
              <span className="font-semibold" style={{ color: "#ff6600" }}>
                Moqup
              </span>
              <span className="hidden sm:inline">- Simplifiez vos retours clients</span>
            </a>
          </div>
        </footer>
      )}

      {/* Annotation thread modal */}
      {selectedAnnotation && (
        <AnnotationThread
          annotation={selectedAnnotation}
          replies={selectedAnnotation.replies || []}
          onAddReply={handleAddReply}
          onClose={() => setSelectedAnnotation(null)}
          brandColor={brandColor}
          clientName={clientName}
          annotationIndex={
            (realtimeAnnotations.findIndex((a) => a.id === selectedAnnotation.id) ?? 0) + 1
          }
          onTypingChange={(isTyping) => setTyping(isTyping, selectedAnnotation?.id)}
          typingUsers={onlineUsers.filter((u) => u.isTyping && u.typingIn === selectedAnnotation.id)}
        />
      )}

      {/* Version compare modal */}
      {showVersionCompare && selectedFile?.versions && (
        <VersionCompare
          versions={selectedFile.versions}
          onClose={() => {
            setShowVersionCompare(false);
            setCompareVersions(null);
          }}
        />
      )}
    </div>
  );
}

function ClientPortalLoading({ brandColor }: { brandColor: string }) {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div
          className="w-12 h-12 border-4 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: brandColor, borderTopColor: "transparent" }}
        />
        <p className="text-text-muted">Chargement...</p>
      </div>
    </div>
  );
}

export default function ClientPortal(props: ClientPortalProps) {
  const brandColor = props.workspace.brand_color || "#ff6600";

  return (
    <NotificationProvider brandColor={brandColor}>
      <Suspense fallback={<ClientPortalLoading brandColor={brandColor} />}>
        <ClientPortalContent {...props} />
      </Suspense>
    </NotificationProvider>
  );
}
