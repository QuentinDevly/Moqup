"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import ImageViewer from "./ImageViewer";
import VideoViewer from "./VideoViewer";
import AnnotationThread from "./AnnotationThread";
import VersionHistory from "./VersionHistory";
import OnlineUsers from "./presence/OnlineUsers";
import { SimpleCursors } from "./presence/LiveCursor";
import TypingIndicator from "./presence/TypingIndicator";
import { NotificationProvider, useNotifications } from "./RealtimeNotification";
import { useRealtimeAnnotations } from "@/hooks/useRealtimeAnnotations";
import { usePresence } from "@/hooks/usePresence";
import type { AnnotationWithReplies, AnnotationReply, FileVersion } from "@/types/database";

// Lazy load PDFViewer for performance
const PDFViewer = dynamic(() => import("./PDFViewer"), {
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
  version: number;
  current_version_id: string | null;
  status: string;
  duration?: number | null;
  page_count?: number | null;
  annotations: AnnotationWithReplies[];
  versions?: FileVersion[];
}

interface ClientViewProps {
  project: {
    id: string;
    name: string;
    client_name: string | null;
  };
  workspace: {
    name: string;
    logo_url: string | null;
    brand_color: string | null;
    plan?: "free" | "solo" | "team";
  };
  files: FileWithAnnotations[];
}

// Inner component that uses the notification context
function ClientViewContent({
  project,
  workspace,
  files: initialFiles,
}: ClientViewProps) {
  const [files, setFiles] = useState<FileWithAnnotations[]>(initialFiles);
  const [selectedFile, setSelectedFile] = useState<FileWithAnnotations | null>(
    initialFiles[0] || null
  );
  const [clientName, setClientName] = useState("");
  const [showNamePrompt, setShowNamePrompt] = useState(true);
  const [selectedAnnotation, setSelectedAnnotation] = useState<AnnotationWithReplies | null>(null);
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [previewingVersion, setPreviewingVersion] = useState<FileVersion | null>(null);
  const [newAnnotationId, setNewAnnotationId] = useState<string | null>(null);
  const viewerRef = useRef<HTMLDivElement>(null);

  const supabase = createClient();
  const { addNotification } = useNotifications();

  const brandColor = workspace.brand_color || "#ff6600";
  const showPoweredBy = workspace.plan === "free" || !workspace.plan;

  // Realtime annotations for selected file
  const {
    annotations: realtimeAnnotations,
    loading: annotationsLoading,
  } = useRealtimeAnnotations({
    fileId: selectedFile?.id || "",
    initialAnnotations: selectedFile?.annotations || [],
    onNewAnnotation: (annotation) => {
      // Skip if this is our own annotation (optimistic update already added it)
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

  // Presence for real-time collaboration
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

  // Track cursor position
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!viewerRef.current || !isConnected) return;

      const rect = viewerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      updateCursor(x, y);
    },
    [updateCursor, isConnected]
  );

  const statusLabels = {
    draft: "Brouillon",
    review: "En review",
    approved: "Valide",
    rejected: "Modifications",
  };

  const statusColors = {
    draft: { bg: "rgba(102, 102, 102, 0.15)", text: "#666666" },
    review: { bg: "rgba(255, 204, 0, 0.15)", text: "#ffcc00" },
    approved: { bg: "rgba(0, 210, 106, 0.15)", text: "#00d26a" },
    rejected: { bg: "rgba(255, 59, 48, 0.15)", text: "#ff3b30" },
  };

  const handleAddReply = async (
    content: string,
    authorName: string,
    authorEmail?: string
  ) => {
    if (!selectedAnnotation) return;

    // Stop typing indicator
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
      // Update local state
      const newReply = data as AnnotationReply;

      // Update the annotation's replies
      setSelectedAnnotation((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          replies: [...(prev.replies || []), newReply],
        };
      });

      // Update the files state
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

      // Update selected file
      setSelectedFile((prevFile) => {
        if (!prevFile) return null;
        return {
          ...prevFile,
          annotations: prevFile.annotations.map((ann) =>
            ann.id === selectedAnnotation.id
              ? { ...ann, replies: [...(ann.replies || []), newReply] }
              : ann
          ),
        };
      });
    }
  };

  // Handle typing state for reply input
  const handleReplyTyping = useCallback(
    (isTyping: boolean) => {
      setTyping(isTyping, selectedAnnotation?.id);
    },
    [setTyping, selectedAnnotation?.id]
  );

  const getReplyCount = (annotation: AnnotationWithReplies) => {
    return annotation.replies?.length || 0;
  };

  const formatDate = (dateString: string) => {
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
    return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  };

  const handleVersionSelect = (version: FileVersion) => {
    setPreviewingVersion(version);
    setShowVersionHistory(false);
  };

  // URL a afficher (version preview ou fichier courant)
  const displayUrl = previewingVersion?.url || selectedFile?.url;

  // Format timestamp for video annotations
  const formatTimestamp = (seconds: number | null): string => {
    if (seconds === null || isNaN(seconds)) return "";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Format duration as M:SS
  const formatDuration = (seconds: number | null | undefined): string => {
    if (!seconds || isNaN(seconds)) return "";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  if (showNamePrompt) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center px-6 relative overflow-hidden">
        {/* Background glow */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full blur-[120px] pointer-events-none opacity-10"
          style={{ backgroundColor: brandColor }}
        />

        <div className="relative w-full max-w-md">
          {/* Logo */}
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

          {/* Card */}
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

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-bg-elevated/80 backdrop-blur-xl shrink-0">
        <div className="px-6 h-16 flex items-center justify-between">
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

          {/* Online users and connection status */}
          <div className="flex items-center gap-4">
            {onlineUsers.length > 0 && (
              <>
                <OnlineUsers
                  users={onlineUsers}
                  brandColor={brandColor}
                  maxVisible={4}
                />
                <div className="h-4 w-px bg-border" />
              </>
            )}
            <div className="text-sm text-text-muted flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success animate-pulse' : 'bg-text-muted'}`}
              />
              Connecte en tant que <span className="text-text font-medium">{clientName}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <div className="flex-1 flex overflow-hidden">
        {/* File List Sidebar */}
        <div className="w-72 border-r border-border bg-bg-card overflow-y-auto">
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
                  className={`w-full text-left p-4 rounded-xl transition-all ${
                    selectedFile?.id === file.id
                      ? "bg-bg-subtle border shadow-md"
                      : "hover:bg-bg-subtle border border-transparent"
                  }`}
                  style={{
                    borderColor: selectedFile?.id === file.id ? brandColor : undefined,
                    boxShadow: selectedFile?.id === file.id ? `0 4px 15px ${brandColor}20` : undefined,
                  }}
                >
                  <div className="flex items-center gap-2">
                    {file.type === "video" && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0" style={{ color: brandColor }}>
                        <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="2"/>
                        <path d="M10 9l5 3-5 3V9z" fill="currentColor"/>
                      </svg>
                    )}
                    {file.type === "pdf" && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0" style={{ color: brandColor }}>
                        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" stroke="currentColor" strokeWidth="2"/>
                        <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="2"/>
                        <path d="M10 12H8v5h2v-2h.5a1.5 1.5 0 0 0 0-3H10z" fill="currentColor"/>
                      </svg>
                    )}
                    <p className="font-medium text-text text-sm truncate">
                      {file.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(file);
                        setShowVersionHistory(true);
                      }}
                      className="text-xs text-text-muted flex items-center gap-1 hover:text-orange transition-colors cursor-pointer"
                      title="Voir l'historique des versions"
                    >
                      <span style={{ color: brandColor }}>v</span>{file.version}
                      {file.versions && file.versions.length > 1 && (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                          <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                      )}
                    </span>
                    {file.type === "video" && file.duration && (
                      <span className="text-xs text-text-muted flex items-center gap-1">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: brandColor }}>
                          <circle cx="12" cy="12" r="10"/>
                          <path d="M12 6v6l4 2"/>
                        </svg>
                        {formatDuration(file.duration)}
                      </span>
                    )}
                    {file.type === "pdf" && file.page_count && (
                      <span className="text-xs text-text-muted flex items-center gap-1">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: brandColor }}>
                          <rect x="3" y="3" width="18" height="18" rx="2"/>
                          <path d="M3 9h18"/>
                        </svg>
                        {file.page_count} page{file.page_count > 1 ? "s" : ""}
                      </span>
                    )}
                    <span
                      className="text-xs px-2.5 py-1 rounded-full font-medium"
                      style={{
                        backgroundColor: statusColors[file.status as keyof typeof statusColors]?.bg,
                        color: statusColors[file.status as keyof typeof statusColors]?.text,
                      }}
                    >
                      {statusLabels[file.status as keyof typeof statusLabels]}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Viewer */}
        <div
          ref={viewerRef}
          className="flex-1 relative overflow-hidden"
          onMouseMove={handleMouseMove}
        >
          {/* Remote cursors */}
          <SimpleCursors users={onlineUsers} containerRef={viewerRef as React.RefObject<HTMLElement | null>} />

          {/* Version preview banner */}
          {previewingVersion && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-bg-card border border-border rounded-xl px-4 py-2 flex items-center gap-3 shadow-lg">
              <span className="text-sm">
                Apercu de la <span className="font-semibold text-orange">version {previewingVersion.version_number}</span>
              </span>
              <button
                onClick={() => setPreviewingVersion(null)}
                className="text-xs px-3 py-1 bg-orange text-black rounded-lg font-medium hover:bg-orange-hover transition-colors"
              >
                Revenir a l'actuelle
              </button>
            </div>
          )}

          {selectedFile ? (
            selectedFile.type === "image" ? (
              <ImageViewer
                file={{ ...selectedFile, url: displayUrl || selectedFile.url }}
                annotations={previewingVersion ? [] : realtimeAnnotations}
                isOwner={false}
                authorName={clientName}
                onAnnotationClick={(annotation) => setSelectedAnnotation(annotation)}
                highlightedAnnotationId={newAnnotationId}
              />
            ) : selectedFile.type === "pdf" ? (
              <PDFViewer
                file={{ ...selectedFile, url: displayUrl || selectedFile.url }}
                annotations={previewingVersion ? [] : realtimeAnnotations}
                isOwner={false}
                authorName={clientName}
                onAnnotationClick={(annotation) => setSelectedAnnotation(annotation)}
                highlightedAnnotationId={newAnnotationId}
              />
            ) : (
              <VideoViewer
                file={{ ...selectedFile, url: displayUrl || selectedFile.url }}
                annotations={previewingVersion ? [] : realtimeAnnotations}
                isOwner={false}
                authorName={clientName}
                onAnnotationClick={(annotation) => setSelectedAnnotation(annotation)}
              />
            )
          ) : (
            <div className="flex items-center justify-center h-full text-text-muted">
              Selectionne un fichier
            </div>
          )}
        </div>

        {/* Right Sidebar - Annotations or Version History */}
        {selectedFile && (
          <div className="w-80 border-l border-border bg-bg-card overflow-y-auto">
            {/* Toggle between Annotations and Versions */}
            <div className="p-4 border-b border-border flex gap-2">
              <button
                onClick={() => setShowVersionHistory(false)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                  !showVersionHistory
                    ? "bg-orange/10 text-orange"
                    : "text-text-muted hover:bg-bg-subtle"
                }`}
              >
                Annotations
              </button>
              <button
                onClick={() => setShowVersionHistory(true)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${
                  showVersionHistory
                    ? "bg-orange/10 text-orange"
                    : "text-text-muted hover:bg-bg-subtle"
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Versions
                {selectedFile.versions && selectedFile.versions.length > 0 && (
                  <span className="text-xs bg-bg-subtle px-1.5 py-0.5 rounded-full">
                    {selectedFile.versions.length}
                  </span>
                )}
              </button>
            </div>

            {showVersionHistory ? (
              /* Version History Panel */
              <div className="p-4">
                {selectedFile.versions && selectedFile.versions.length > 0 ? (
                  <VersionHistory
                    fileId={selectedFile.id}
                    versions={selectedFile.versions}
                    currentVersionId={selectedFile.current_version_id}
                    onVersionSelect={handleVersionSelect}
                    isOwner={false}
                    compact
                  />
                ) : (
                  <div className="py-10 text-center">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                      style={{ backgroundColor: `${brandColor}20` }}
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke={brandColor} strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                    </div>
                    <p className="text-text-secondary font-medium">Version unique</p>
                    <p className="text-sm text-text-muted mt-1">Aucun historique disponible</p>
                  </div>
                )}
              </div>
            ) : (
              /* Annotations Panel */
              <>
                <div className="p-5 border-b border-border">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-text flex items-center gap-2">
                      <span style={{ color: brandColor }}>&#9679;</span>
                      Annotations ({realtimeAnnotations.length})
                    </h2>
                    {annotationsLoading && (
                      <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: brandColor }} />
                    )}
                  </div>
                </div>

                {/* Typing indicator */}
                {onlineUsers.some(u => u.isTyping && !u.typingIn) && (
                  <div className="px-5 py-2 border-b border-border">
                    <TypingIndicator users={onlineUsers} brandColor={brandColor} />
                  </div>
                )}

                <div className="divide-y divide-border">
                  {realtimeAnnotations.map((annotation, index) => {
                    const replyCount = getReplyCount(annotation);
                    const isNew = annotation.id === newAnnotationId;
                    return (
                      <button
                        key={annotation.id}
                        onClick={() => setSelectedAnnotation(annotation)}
                        className={`w-full p-5 hover:bg-bg-card-hover transition-colors text-left group ${
                          isNew ? 'animate-highlight' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 ${
                                isNew ? 'animate-pulseScale' : ''
                              }`}
                              style={{
                                backgroundColor: `${brandColor}20`,
                                boxShadow: `0 2px 8px ${brandColor}20`,
                              }}
                            >
                              <span style={{ color: brandColor }} className="text-xs font-bold">
                                {index + 1}
                              </span>
                            </div>
                            {/* Reply count badge */}
                            {replyCount > 0 && (
                              <div
                                className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold"
                                style={{
                                  backgroundColor: brandColor,
                                  color: "#000",
                                }}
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
                              {/* Video timestamp badge */}
                              {selectedFile.type === "video" && annotation.timestamp !== null && (
                                <span
                                  className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                                  style={{
                                    backgroundColor: `${brandColor}20`,
                                    color: brandColor
                                  }}
                                >
                                  @ {formatTimestamp(annotation.timestamp)}
                                </span>
                              )}
                              <span className="text-xs text-text-muted">
                                {formatDate(annotation.created_at)}
                              </span>
                            </div>
                            <p className="text-sm text-text-secondary mt-1 leading-relaxed line-clamp-2">
                              {annotation.comment}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              {annotation.resolved && (
                                <span className={`text-xs text-success inline-flex items-center gap-1 bg-success/10 px-2 py-0.5 rounded-full ${
                                  isNew ? 'animate-statusChange' : ''
                                }`}>
                                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                    <path d="M2 5l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                  Resolu
                                </span>
                              )}
                              {replyCount > 0 && (
                                <span className="text-xs text-text-muted inline-flex items-center gap-1">
                                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                    <path
                                      d="M10.5 5.75a4.19 4.19 0 0 1-.45 1.9A4.25 4.25 0 0 1 6.25 10a4.19 4.19 0 0 1-1.9-.45L1.5 10.5l.95-2.85a4.19 4.19 0 0 1-.45-1.9 4.25 4.25 0 0 1 2.35-3.8A4.19 4.19 0 0 1 6.25 1.5h.25a4.24 4.24 0 0 1 4 4v.25z"
                                      stroke="currentColor"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                  {replyCount} reponse{replyCount > 1 ? "s" : ""}
                                </span>
                              )}
                            </div>
                          </div>
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                            className="text-text-muted opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                          >
                            <path
                              d="M6 12l4-4-4-4"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      </button>
                    );
                  })}
                  {realtimeAnnotations.length === 0 && !annotationsLoading && (
                    <div className="p-10 text-center">
                      <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                        style={{
                          backgroundColor: `${brandColor}20`,
                          boxShadow: `0 4px 15px ${brandColor}15`,
                        }}
                      >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                          <path d="M12 5v14M5 12h14" stroke={brandColor} strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                      </div>
                      <p className="text-text-secondary font-medium">Aucune annotation</p>
                      <p className="text-sm text-text-muted mt-1">
                        {selectedFile.type === "video"
                          ? "Clique sur la video pour commenter un moment"
                          : selectedFile.type === "pdf"
                          ? "Clique sur le PDF pour commenter une page"
                          : "Clique sur l'image pour commenter"}
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Powered by Moqup Footer (for free tier only) */}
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

      {/* Annotation Thread Panel */}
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
          onTypingChange={handleReplyTyping}
          typingUsers={onlineUsers.filter(u => u.isTyping && u.typingIn === selectedAnnotation.id)}
        />
      )}
    </div>
  );
}

// Wrapper component that provides the notification context
export default function ClientView(props: ClientViewProps) {
  const brandColor = props.workspace.brand_color || "#ff6600";

  return (
    <NotificationProvider brandColor={brandColor}>
      <ClientViewContent {...props} />
    </NotificationProvider>
  );
}
