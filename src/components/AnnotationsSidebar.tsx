"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { AnnotationWithReplies, AnnotationReply } from "@/types/database";
import type { MentionUser } from "@/lib/mentions";
import { logAnnotationStatusChanged } from "@/lib/activity";
import { extractMentionedUserIds, containsEveryoneMention } from "@/lib/mentions";
import AnnotationThread from "./AnnotationThread";

interface AnnotationsSidebarProps {
  annotations: AnnotationWithReplies[];
  fileId: string;
  projectId: string;
  workspaceId: string;
  isOwner: boolean;
}

export default function AnnotationsSidebar({
  annotations,
  fileId,
  projectId,
  workspaceId,
  isOwner,
}: AnnotationsSidebarProps) {
  const [filter, setFilter] = useState<"all" | "open" | "resolved">("all");
  const [selectedAnnotation, setSelectedAnnotation] = useState<AnnotationWithReplies | null>(null);
  const [workspaceMembers, setWorkspaceMembers] = useState<MentionUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>();
  const router = useRouter();
  const supabase = createClient();

  // Load workspace members for mentions
  const loadWorkspaceMembers = useCallback(async () => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
      }

      // Get workspace owner
      const { data: workspace } = await supabase
        .from("workspaces")
        .select("user_id, name")
        .eq("id", workspaceId)
        .single();

      // Get team members
      const { data: teamMembers } = await supabase
        .from("team_members")
        .select("user_id, email, role, status")
        .eq("workspace_id", workspaceId)
        .eq("status", "active");

      const members: MentionUser[] = [];

      // Add workspace owner
      if (workspace?.user_id) {
        members.push({
          id: workspace.user_id,
          email: "owner@workspace.com",
          displayName: workspace.name || "Owner",
          role: "owner",
          isOwner: true,
        });
      }

      // Add team members
      if (teamMembers) {
        for (const member of teamMembers) {
          if (!member.user_id) continue;

          const displayName = member.email.split("@")[0];
          members.push({
            id: member.user_id,
            email: member.email,
            displayName: displayName.charAt(0).toUpperCase() + displayName.slice(1),
            role: member.role,
            isOwner: false,
          });
        }
      }

      setWorkspaceMembers(members);
    } catch (error) {
      console.error("Error loading workspace members:", error);
    }
  }, [workspaceId, supabase]);

  useEffect(() => {
    loadWorkspaceMembers();
  }, [loadWorkspaceMembers]);

  const filteredAnnotations = annotations.filter((a) => {
    if (filter === "open") return !a.resolved;
    if (filter === "resolved") return a.resolved;
    return true;
  });

  const toggleResolved = async (annotation: AnnotationWithReplies) => {
    if (!isOwner) return;

    const newResolvedStatus = !annotation.resolved;

    await supabase
      .from("annotations")
      .update({ resolved: newResolvedStatus })
      .eq("id", annotation.id);

    // Get current user for activity logging
    const { data: { user } } = await supabase.auth.getUser();
    const actorName = user?.email || "Vous";

    // Log activity
    if (workspaceId && projectId) {
      await logAnnotationStatusChanged(
        workspaceId,
        projectId,
        fileId,
        annotation.id,
        newResolvedStatus ? "resolved" : "open",
        actorName,
        user?.email
      );
    }

    router.refresh();
  };

  const deleteAnnotation = async (annotationId: string) => {
    if (!isOwner) return;

    const confirmed = window.confirm("Supprimer cette annotation ?");
    if (!confirmed) return;

    await supabase
      .from("annotations")
      .delete()
      .eq("id", annotationId);

    router.refresh();
  };

  const handleAddReply = async (
    content: string,
    authorName: string,
    authorEmail?: string
  ) => {
    if (!selectedAnnotation) return;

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
      setSelectedAnnotation((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          replies: [...(prev.replies || []), newReply],
        };
      });
      router.refresh();
    }
  };

  const formatTime = (seconds: number | null) => {
    if (seconds === null) return null;
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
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

  const getReplyCount = (annotation: AnnotationWithReplies) => {
    return annotation.replies?.length || 0;
  };

  return (
    <>
      <div className="w-80 border-l border-border bg-bg-card flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-border">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <span className="text-orange">&#9679;</span>
            Annotations ({annotations.length})
          </h2>
          <div className="flex gap-1.5 bg-bg-elevated p-1 rounded-xl">
            {(["all", "open", "resolved"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                  filter === f
                    ? "bg-orange text-black shadow-[0_2px_10px_rgba(255,102,0,0.3)]"
                    : "text-text-muted hover:text-text hover:bg-bg-subtle"
                }`}
              >
                {f === "all" && "Toutes"}
                {f === "open" && "Ouvertes"}
                {f === "resolved" && "Resolues"}
              </button>
            ))}
          </div>
        </div>

        {/* Annotations List */}
        <div className="flex-1 overflow-y-auto">
          {filteredAnnotations.length > 0 ? (
            <div className="divide-y divide-border">
              {filteredAnnotations.map((annotation) => {
                const replyCount = getReplyCount(annotation);
                return (
                  <div
                    key={annotation.id}
                    className={`p-5 hover:bg-bg-card-hover transition-colors ${
                      annotation.resolved ? "opacity-50" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative">
                        <div className="w-7 h-7 bg-orange-muted rounded-full flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(255,102,0,0.2)]">
                          <span className="text-orange text-xs font-bold">
                            {annotations.indexOf(annotation) + 1}
                          </span>
                        </div>
                        {/* Reply count badge */}
                        {replyCount > 0 && (
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-orange text-black flex items-center justify-center text-[10px] font-bold">
                            {replyCount}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="font-semibold text-sm text-orange">
                            {annotation.author_name}
                          </span>
                          {annotation.timestamp !== null && (
                            <span className="text-xs text-text-muted px-2 py-0.5 bg-orange-muted rounded-full">
                              @ {formatTime(annotation.timestamp)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-text-secondary break-words leading-relaxed line-clamp-2">
                          {annotation.comment}
                        </p>
                        <div className="flex items-center gap-2 mt-3 flex-wrap">
                          <span className="text-xs text-text-muted">
                            {formatDate(annotation.created_at)}
                          </span>
                          {replyCount > 0 && (
                            <span className="text-xs text-text-muted flex items-center gap-1">
                              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                <path
                                  d="M10.5 5.75a4.19 4.19 0 0 1-.45 1.9A4.25 4.25 0 0 1 6.25 10a4.19 4.19 0 0 1-1.9-.45L1.5 10.5l.95-2.85a4.19 4.19 0 0 1-.45-1.9 4.25 4.25 0 0 1 2.35-3.8A4.19 4.19 0 0 1 6.25 1.5h.25a4.24 4.24 0 0 1 4 4v.25z"
                                  stroke="currentColor"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                              {replyCount}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-3 flex-wrap">
                          <button
                            onClick={() => setSelectedAnnotation(annotation)}
                            className="text-xs px-3 py-1 rounded-full font-medium transition-all bg-orange-muted text-orange hover:bg-orange hover:text-black"
                          >
                            {replyCount > 0 ? "Voir le thread" : "Repondre"}
                          </button>
                          {isOwner && (
                            <>
                              <button
                                onClick={() => toggleResolved(annotation)}
                                className={`text-xs px-3 py-1 rounded-full font-medium transition-all ${
                                  annotation.resolved
                                    ? "bg-success/15 text-success"
                                    : "bg-bg-subtle text-text-muted hover:bg-success/15 hover:text-success"
                                }`}
                              >
                                {annotation.resolved ? "Resolu" : "Resoudre"}
                              </button>
                              <button
                                onClick={() => deleteAnnotation(annotation.id)}
                                className="text-xs px-3 py-1 rounded-full font-medium transition-all bg-bg-subtle text-text-muted hover:bg-error/20 hover:text-error"
                              >
                                Supprimer
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-10 text-center">
              <div className="w-14 h-14 bg-orange-muted rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-[0_4px_15px_rgba(255,102,0,0.15)]">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5v14M5 12h14" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              <p className="text-text-secondary font-medium">Aucune annotation</p>
              <p className="text-sm text-text-muted mt-1">Clique sur l&apos;image pour en creer</p>
            </div>
          )}
        </div>
      </div>

      {/* Annotation Thread Panel */}
      {selectedAnnotation && (
        <AnnotationThread
          annotation={selectedAnnotation}
          replies={selectedAnnotation.replies || []}
          onAddReply={handleAddReply}
          onClose={() => setSelectedAnnotation(null)}
          brandColor="#ff6600"
          clientName="Vous"
          annotationIndex={annotations.findIndex((a) => a.id === selectedAnnotation.id) + 1}
          workspaceMembers={workspaceMembers}
          currentUserId={currentUserId}
        />
      )}
    </>
  );
}
