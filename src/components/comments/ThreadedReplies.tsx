"use client";

import { useState, useMemo, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import ReactionButton, { useReactions, type ReactionCount } from "./ReactionButton";
import CommentFormatting from "./CommentFormatting";
import PinnedBadge from "./PinnedBadge";

export interface ThreadedReply {
  id: string;
  annotation_id: string;
  content: string;
  author_name: string;
  author_email?: string;
  user_id?: string;
  created_at: string;
  edited_at?: string;
  edit_count?: number;
  parent_reply_id?: string;
  quoted_reply_id?: string;
  quoted_text?: string;
  is_accepted_answer?: boolean;
  reactions?: ReactionCount[];
  children?: ThreadedReply[];
}

interface ThreadedRepliesProps {
  replies: ThreadedReply[];
  annotationId: string;
  acceptedReplyId?: string;
  currentUserName: string;
  currentUserEmail?: string;
  currentUserId?: string;
  isOwner: boolean;
  brandColor?: string;
  onReply?: (parentReplyId: string, quotedText?: string) => void;
  onAcceptAnswer?: (replyId: string) => void;
  onEdit?: (replyId: string, newContent: string) => void;
  onDelete?: (replyId: string) => void;
  onReactionsChange?: () => void;
}

export default function ThreadedReplies({
  replies,
  annotationId,
  acceptedReplyId,
  currentUserName,
  currentUserEmail,
  currentUserId,
  isOwner,
  brandColor = "#ff6600",
  onReply,
  onAcceptAnswer,
  onEdit,
  onDelete,
  onReactionsChange,
}: ThreadedRepliesProps) {
  const [collapsedThreads, setCollapsedThreads] = useState<Set<string>>(new Set());
  const [highlightedReplyId, setHighlightedReplyId] = useState<string | null>(null);
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");

  // Build tree structure from flat replies (max 2 levels)
  const threadedReplies = useMemo(() => {
    const rootReplies: ThreadedReply[] = [];
    const childrenMap = new Map<string, ThreadedReply[]>();

    // First pass: organize by parent
    replies.forEach((reply) => {
      if (!reply.parent_reply_id) {
        rootReplies.push({ ...reply, children: [] });
      } else {
        const children = childrenMap.get(reply.parent_reply_id) || [];
        children.push({ ...reply, children: [] });
        childrenMap.set(reply.parent_reply_id, children);
      }
    });

    // Second pass: attach children to parents
    rootReplies.forEach((root) => {
      root.children = childrenMap.get(root.id) || [];
    });

    return rootReplies;
  }, [replies]);

  const toggleCollapse = useCallback((replyId: string) => {
    setCollapsedThreads((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(replyId)) {
        newSet.delete(replyId);
      } else {
        newSet.add(replyId);
      }
      return newSet;
    });
  }, []);

  const handleQuote = useCallback(
    (replyId: string, text: string) => {
      const selectedText = window.getSelection()?.toString().trim();
      const quotedText = selectedText || text.slice(0, 100);
      onReply?.(replyId, quotedText);
    },
    [onReply]
  );

  const scrollToReply = useCallback((replyId: string) => {
    setHighlightedReplyId(replyId);
    const element = document.getElementById(`reply-${replyId}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    setTimeout(() => setHighlightedReplyId(null), 2000);
  }, []);

  const canEdit = useCallback(
    (reply: ThreadedReply): boolean => {
      if (!reply.user_id || !currentUserId) {
        return reply.author_name === currentUserName;
      }
      if (reply.user_id !== currentUserId) return false;

      // Check 5 minute window
      const createdAt = new Date(reply.created_at);
      const now = new Date();
      const diffMinutes = (now.getTime() - createdAt.getTime()) / 60000;
      return diffMinutes <= 5;
    },
    [currentUserId, currentUserName]
  );

  const handleStartEdit = useCallback((reply: ThreadedReply) => {
    setEditingReplyId(reply.id);
    setEditContent(reply.content);
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!editingReplyId || !editContent.trim()) return;
    onEdit?.(editingReplyId, editContent.trim());
    setEditingReplyId(null);
    setEditContent("");
  }, [editingReplyId, editContent, onEdit]);

  const handleCancelEdit = useCallback(() => {
    setEditingReplyId(null);
    setEditContent("");
  }, []);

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

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const renderReply = (reply: ThreadedReply, level: number = 0) => {
    const isCollapsed = collapsedThreads.has(reply.id);
    const isHighlighted = highlightedReplyId === reply.id;
    const isAcceptedAnswer = reply.id === acceptedReplyId;
    const isEditing = editingReplyId === reply.id;
    const hasChildren = reply.children && reply.children.length > 0;

    return (
      <div
        key={reply.id}
        id={`reply-${reply.id}`}
        className={`relative ${level > 0 ? "ml-8" : ""}`}
      >
        {/* Thread line for nested replies */}
        {level > 0 && (
          <div
            className="absolute left-[-16px] top-0 bottom-0 w-0.5"
            style={{ backgroundColor: `${brandColor}20` }}
          />
        )}

        <div
          className={`p-4 rounded-2xl transition-all duration-300 ${
            isHighlighted
              ? "ring-2 ring-orange bg-orange-muted/30"
              : isAcceptedAnswer
              ? "bg-success/10 border border-success/30"
              : level % 2 === 0
              ? "bg-bg-subtle"
              : "bg-bg-elevated"
          }`}
          style={{
            "--tw-ring-color": isHighlighted ? brandColor : undefined,
          } as React.CSSProperties}
        >
          {/* Reply header */}
          <div className="flex items-center gap-2 mb-2">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold"
              style={{
                backgroundColor: isAcceptedAnswer ? "var(--success)" : `${brandColor}20`,
                color: isAcceptedAnswer ? "#fff" : brandColor,
              }}
            >
              {getInitials(reply.author_name)}
            </div>
            <span className="font-semibold text-sm text-text">
              {reply.author_name}
            </span>
            <span className="text-xs text-text-muted">
              {formatDate(reply.created_at)}
            </span>
            {reply.edited_at && (
              <span className="text-xs text-text-muted italic">
                (modifie)
              </span>
            )}
            {isAcceptedAnswer && (
              <span className="text-xs font-semibold text-success flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path
                    d="M2.5 6l2.5 2.5 4.5-4.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Reponse acceptee
              </span>
            )}
          </div>

          {/* Quoted text */}
          {reply.quoted_text && (
            <div
              className="mb-3 pl-3 py-2 border-l-2 text-sm text-text-muted italic bg-bg-elevated/50 rounded-r-lg cursor-pointer hover:bg-bg-elevated"
              onClick={() => reply.quoted_reply_id && scrollToReply(reply.quoted_reply_id)}
              style={{ borderColor: `${brandColor}50` }}
            >
              &quot;{reply.quoted_text}&quot;
            </div>
          )}

          {/* Reply content */}
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full p-3 rounded-xl bg-bg-elevated border border-border text-sm resize-none focus:ring-2 focus:ring-orange focus:border-transparent"
                rows={3}
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSaveEdit}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-orange text-black"
                >
                  Enregistrer
                </button>
                <button
                  onClick={handleCancelEdit}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-bg-subtle text-text-muted hover:bg-bg-elevated"
                >
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <div className="text-sm text-text-secondary leading-relaxed">
              <CommentFormatting text={reply.content} brandColor={brandColor} />
            </div>
          )}

          {/* Reply actions */}
          {!isEditing && (
            <div className="mt-3 flex items-center gap-3 flex-wrap">
              {/* Reactions */}
              <ReactionButton
                targetType="reply"
                targetId={reply.id}
                reactions={reply.reactions || []}
                currentUserName={currentUserName}
                currentUserEmail={currentUserEmail}
                currentUserId={currentUserId}
                onReactionChange={onReactionsChange}
                brandColor={brandColor}
                compact
              />

              {/* Reply button (only if level 0 to maintain max 2 levels) */}
              {level === 0 && (
                <button
                  onClick={() => onReply?.(reply.id)}
                  className="text-xs text-text-muted hover:text-text transition-colors"
                >
                  Repondre
                </button>
              )}

              {/* Quote button */}
              <button
                onClick={() => handleQuote(reply.id, reply.content)}
                className="text-xs text-text-muted hover:text-text transition-colors"
              >
                Citer
              </button>

              {/* Edit button */}
              {canEdit(reply) && (
                <button
                  onClick={() => handleStartEdit(reply)}
                  className="text-xs text-text-muted hover:text-text transition-colors"
                >
                  Modifier
                </button>
              )}

              {/* Accept as answer (owner only, level 0 only) */}
              {isOwner && level === 0 && !isAcceptedAnswer && (
                <button
                  onClick={() => onAcceptAnswer?.(reply.id)}
                  className="text-xs text-success hover:text-success/80 transition-colors"
                >
                  Accepter comme reponse
                </button>
              )}

              {/* Delete button (owner only) */}
              {isOwner && (
                <button
                  onClick={() => onDelete?.(reply.id)}
                  className="text-xs text-text-muted hover:text-error transition-colors"
                >
                  Supprimer
                </button>
              )}
            </div>
          )}

          {/* Collapse/expand children */}
          {hasChildren && (
            <button
              onClick={() => toggleCollapse(reply.id)}
              className="mt-3 flex items-center gap-1.5 text-xs text-text-muted hover:text-text transition-colors"
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                className={`transition-transform ${isCollapsed ? "" : "rotate-90"}`}
              >
                <path
                  d="M4 2l4 4-4 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {isCollapsed
                ? `Afficher ${reply.children!.length} reponse${reply.children!.length > 1 ? "s" : ""}`
                : `Masquer les reponses`}
            </button>
          )}
        </div>

        {/* Nested replies */}
        {hasChildren && !isCollapsed && (
          <div className="mt-2 space-y-2">
            {reply.children!.map((child) => renderReply(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  if (replies.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      {/* Thread indicator */}
      <div className="flex items-center gap-2 text-xs text-text-muted">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path
            d="M12 6.5a3.5 3.5 0 0 1-.4 1.6A3.56 3.56 0 0 1 8.5 10a3.5 3.5 0 0 1-1.6-.4L4 10.5l.9-2.9A3.5 3.5 0 0 1 4.5 6 3.56 3.56 0 0 1 6.4 3.1 3.5 3.5 0 0 1 8 2.7h.5a3.56 3.56 0 0 1 3.5 3.5v.3z"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>
          {replies.length} reponse{replies.length > 1 ? "s" : ""}
        </span>
      </div>

      {/* Replies */}
      {threadedReplies.map((reply) => renderReply(reply, 0))}
    </div>
  );
}

// Sort options for replies
export type ReplySortOption = "recent" | "oldest" | "most_reactions";

export function sortReplies(
  replies: ThreadedReply[],
  sortBy: ReplySortOption
): ThreadedReply[] {
  const sorted = [...replies];

  switch (sortBy) {
    case "recent":
      sorted.sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      break;
    case "oldest":
      sorted.sort((a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      break;
    case "most_reactions":
      sorted.sort((a, b) => {
        const aCount = a.reactions?.reduce((sum, r) => sum + r.count, 0) || 0;
        const bCount = b.reactions?.reduce((sum, r) => sum + r.count, 0) || 0;
        return bCount - aCount;
      });
      break;
  }

  return sorted;
}
