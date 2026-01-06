"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { TypingIndicatorCompact } from "./presence/TypingIndicator";
import MentionInput, { MentionText } from "./MentionInput";
import type { AnnotationWithReplies, AnnotationReply } from "@/types/database";
import type { PresenceUser } from "@/hooks/usePresence";
import type { MentionUser } from "@/lib/mentions";

interface AnnotationThreadProps {
  annotation: AnnotationWithReplies;
  replies: AnnotationReply[];
  onAddReply: (content: string, authorName: string, authorEmail?: string) => Promise<void>;
  onClose: () => void;
  brandColor?: string;
  clientName?: string;
  annotationIndex: number;
  onTypingChange?: (isTyping: boolean) => void;
  typingUsers?: PresenceUser[];
  workspaceMembers?: MentionUser[];
  currentUserId?: string;
}

export default function AnnotationThread({
  annotation,
  replies,
  onAddReply,
  onClose,
  brandColor = "#ff6600",
  clientName = "",
  annotationIndex,
  onTypingChange,
  typingUsers = [],
  workspaceMembers = [],
  currentUserId,
}: AnnotationThreadProps) {
  const [replyContent, setReplyContent] = useState("");
  const [replyAuthorName, setReplyAuthorName] = useState(clientName);
  const [replyAuthorEmail, setReplyAuthorEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Animation on mount
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  // Handle typing indicator with debounce
  const handleContentChange = useCallback(
    (value: string) => {
      setReplyContent(value);

      if (onTypingChange) {
        // Clear previous timeout
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }

        // Set typing to true
        if (value.length > 0) {
          onTypingChange(true);
        }

        // Set typing to false after 2 seconds of inactivity
        typingTimeoutRef.current = setTimeout(() => {
          onTypingChange(false);
        }, 2000);
      }
    },
    [onTypingChange]
  );

  // Cleanup typing timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      // Notify that typing stopped when closing
      onTypingChange?.(false);
    };
  }, [onTypingChange]);

  // Scroll to bottom when replies change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [replies]);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim() || !replyAuthorName.trim()) return;

    setIsSubmitting(true);
    try {
      await onAddReply(
        replyContent.trim(),
        replyAuthorName.trim(),
        replyAuthorEmail.trim() || undefined
      );
      setReplyContent("");
    } catch (error) {
      console.error("Failed to add reply:", error);
    } finally {
      setIsSubmitting(false);
    }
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

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity duration-200 ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
        onClick={handleClose}
      />

      {/* Panel */}
      <div
        className={`fixed right-0 top-0 h-full w-full max-w-md bg-bg-card border-l border-border z-50 flex flex-col transition-transform duration-200 ease-out ${
          isVisible ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="p-5 border-b border-border shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shadow-lg"
                style={{
                  backgroundColor: brandColor,
                  boxShadow: `0 4px 15px ${brandColor}40`,
                }}
              >
                <span className="text-black">{annotationIndex}</span>
              </div>
              <div>
                <h2 className="font-semibold text-text">Conversation</h2>
                <p className="text-xs text-text-muted">
                  {replies.length} reponse{replies.length !== 1 ? "s" : ""}
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="w-9 h-9 rounded-full bg-bg-subtle hover:bg-bg-subtle/80 flex items-center justify-center transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M13.5 4.5L4.5 13.5M4.5 4.5l9 9"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Thread content */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Original annotation */}
          <div className="relative">
            <div
              className="p-4 rounded-2xl rounded-tl-sm"
              style={{ backgroundColor: `${brandColor}15` }}
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold"
                  style={{
                    backgroundColor: brandColor,
                    color: "#000",
                  }}
                >
                  {getInitials(annotation.author_name)}
                </div>
                <span className="font-semibold text-sm" style={{ color: brandColor }}>
                  {annotation.author_name}
                </span>
                <span className="text-xs text-text-muted">
                  {formatDate(annotation.created_at)}
                </span>
              </div>
              <p className="text-sm text-text leading-relaxed">
                <MentionText text={annotation.comment} brandColor={brandColor} />
              </p>
              {annotation.resolved && (
                <div className="mt-3 flex items-center gap-1.5 text-success text-xs font-medium">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M2.5 6l2.5 2.5 4.5-4.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Resolu
                </div>
              )}
            </div>
            {/* Thread line */}
            {replies.length > 0 && (
              <div
                className="absolute left-5 top-full w-0.5 h-4"
                style={{ backgroundColor: `${brandColor}30` }}
              />
            )}
          </div>

          {/* Replies */}
          {replies.map((reply, index) => (
            <div key={reply.id} className="relative pl-4">
              {/* Thread line connecting */}
              {index < replies.length - 1 && (
                <div
                  className="absolute left-5 top-full w-0.5 h-4"
                  style={{ backgroundColor: `${brandColor}30` }}
                />
              )}
              <div
                className={`p-4 rounded-2xl ${
                  index % 2 === 0
                    ? "bg-bg-subtle rounded-tl-sm"
                    : "bg-bg-elevated rounded-tr-sm"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold bg-text-muted/20 text-text-secondary"
                  >
                    {getInitials(reply.author_name)}
                  </div>
                  <span className="font-semibold text-sm text-text">
                    {reply.author_name}
                  </span>
                  <span className="text-xs text-text-muted">
                    {formatDate(reply.created_at)}
                  </span>
                </div>
                <p className="text-sm text-text-secondary leading-relaxed">
                  <MentionText text={reply.content} brandColor={brandColor} />
                </p>
              </div>
            </div>
          ))}

          {/* Empty state */}
          {replies.length === 0 && (
            <div className="text-center py-8">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{
                  backgroundColor: `${brandColor}15`,
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
                    stroke={brandColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="text-text-secondary text-sm">
                Pas encore de reponses
              </p>
              <p className="text-text-muted text-xs mt-1">
                Sois le premier a repondre !
              </p>
            </div>
          )}

          {/* Typing indicator for other users */}
          {typingUsers.length > 0 && (
            <div className="pl-4">
              <TypingIndicatorCompact users={typingUsers} brandColor={brandColor} />
            </div>
          )}
        </div>

        {/* Reply form */}
        <div className="p-5 border-t border-border bg-bg-elevated/50 shrink-0">
          <form onSubmit={handleSubmit}>
            {/* Author name input (if not already set) */}
            {!clientName && (
              <div className="flex gap-3 mb-3">
                <input
                  type="text"
                  value={replyAuthorName}
                  onChange={(e) => setReplyAuthorName(e.target.value)}
                  placeholder="Ton nom"
                  className="input flex-1 py-2.5 text-sm"
                  required
                />
                <input
                  type="email"
                  value={replyAuthorEmail}
                  onChange={(e) => setReplyAuthorEmail(e.target.value)}
                  placeholder="Email (optionnel)"
                  className="input flex-1 py-2.5 text-sm"
                />
              </div>
            )}

            {/* Message input with mention support */}
            <div className="relative">
              <MentionInput
                value={replyContent}
                onChange={handleContentChange}
                onSubmit={() => {
                  if (replyContent.trim() && replyAuthorName.trim() && !isSubmitting) {
                    handleSubmit({ preventDefault: () => {} } as React.FormEvent);
                  }
                }}
                placeholder="Ecris ta reponse... Utilise @ pour mentionner"
                disabled={isSubmitting}
                workspaceMembers={workspaceMembers}
                currentUserId={currentUserId}
                brandColor={brandColor}
                rows={2}
                className="pr-12"
              />
              <button
                type="submit"
                disabled={!replyContent.trim() || !replyAuthorName.trim() || isSubmitting}
                className="absolute bottom-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all disabled:opacity-40 z-10"
                style={{
                  backgroundColor: brandColor,
                  boxShadow: `0 2px 10px ${brandColor}40`,
                }}
              >
                {isSubmitting ? (
                  <svg
                    className="animate-spin"
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                  >
                    <circle
                      cx="8"
                      cy="8"
                      r="6"
                      stroke="black"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray="32"
                      strokeDashoffset="12"
                    />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M14 2L7 9M14 2l-4 12-3-5M14 2L2 6l5 3"
                      stroke="black"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            </div>

            {/* Typing hint with mention info */}
            <p className="text-xs text-text-muted mt-2 flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-[10px] font-mono">
                  Enter
                </kbd>
                envoyer
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-[10px] font-mono">
                  @
                </kbd>
                mentionner
              </span>
            </p>
          </form>
        </div>
      </div>
    </>
  );
}
