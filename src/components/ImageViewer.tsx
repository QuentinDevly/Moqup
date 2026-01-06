"use client";

import { useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import MentionInput from "./MentionInput";
import type { AnnotationWithReplies } from "@/types/database";
import type { MentionUser } from "@/lib/mentions";

interface ImageViewerProps {
  file: {
    id: string;
    url: string;
    title: string;
  };
  annotations: AnnotationWithReplies[];
  isOwner: boolean;
  authorName?: string;
  onAnnotationClick?: (annotation: AnnotationWithReplies) => void;
  highlightedAnnotationId?: string | null;
  workspaceMembers?: MentionUser[];
  currentUserId?: string;
  brandColor?: string;
}

export default function ImageViewer({
  file,
  annotations,
  isOwner,
  authorName = "Client",
  onAnnotationClick,
  highlightedAnnotationId,
  workspaceMembers = [],
  currentUserId,
  brandColor = "#ff6600",
}: ImageViewerProps) {
  const [showForm, setShowForm] = useState(false);
  const [clickPosition, setClickPosition] = useState({ x: 0, y: 0 });
  const [comment, setComment] = useState("");
  const [hoveredAnnotation, setHoveredAnnotation] = useState<string | null>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const supabase = createClient();

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageRef.current) return;

    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setClickPosition({ x, y });
    setShowForm(true);
    setComment("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    const { data: { user } } = await supabase.auth.getUser();

    // Utiliser l'API pour créer l'annotation et envoyer la notification
    const response = await fetch("/api/annotations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        file_id: file.id,
        author_name: user ? "Vous" : authorName,
        x_percent: clickPosition.x,
        y_percent: clickPosition.y,
        comment: comment.trim(),
      }),
    });

    if (response.ok) {
      setShowForm(false);
      setComment("");
      router.refresh();
    }
  };

  const handleAnnotationClick = (e: React.MouseEvent, annotation: AnnotationWithReplies) => {
    e.stopPropagation();
    if (onAnnotationClick) {
      onAnnotationClick(annotation);
    }
  };

  const getReplyCount = (annotation: AnnotationWithReplies) => {
    return annotation.replies?.length || 0;
  };

  return (
    <div className="w-full h-full flex items-center justify-center bg-bg-elevated/80 p-8">
      <div
        ref={imageRef}
        className="relative max-w-full max-h-full cursor-crosshair"
        onClick={handleImageClick}
      >
        <img
          src={file.url}
          alt={file.title}
          className="max-w-full max-h-[calc(100vh-200px)] object-contain rounded-xl shadow-lg"
          draggable={false}
        />

        {/* Annotation Markers */}
        {annotations.map((annotation, index) => {
          const replyCount = getReplyCount(annotation);
          const hasReplies = replyCount > 0;
          const isHighlighted = highlightedAnnotationId === annotation.id;

          return (
            <div
              key={annotation.id}
              className={`absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full flex items-center justify-center text-xs font-bold cursor-pointer transition-all
                ${hoveredAnnotation === annotation.id
                  ? "scale-125 bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.5)]"
                  : hasReplies
                    ? "bg-orange shadow-[0_4px_20px_rgba(255,102,0,0.5)] ring-2 ring-white/30"
                    : "bg-orange shadow-[0_4px_15px_rgba(255,102,0,0.4)]"}
                ${annotation.resolved ? "opacity-50" : ""}
                ${isHighlighted ? "animate-pulseScale ring-4 ring-white/50" : ""}
              `}
              style={{
                left: `${annotation.x_percent}%`,
                top: `${annotation.y_percent}%`,
              }}
              onMouseEnter={() => setHoveredAnnotation(annotation.id)}
              onMouseLeave={() => setHoveredAnnotation(null)}
              onClick={(e) => handleAnnotationClick(e, annotation)}
            >
              <span className="text-black">{index + 1}</span>

              {/* Reply count badge */}
              {hasReplies && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-white text-orange flex items-center justify-center text-[10px] font-bold shadow-md">
                  {replyCount}
                </div>
              )}

              {/* Tooltip */}
              {hoveredAnnotation === annotation.id && (
                <div className="absolute left-10 top-0 bg-bg-card border border-border rounded-xl p-4 min-w-[220px] text-left z-10 shadow-xl">
                  <p className="text-sm font-semibold mb-1 text-orange">{annotation.author_name}</p>
                  <p className="text-sm text-text-secondary line-clamp-3">{annotation.comment}</p>
                  {hasReplies && (
                    <p className="text-xs text-text-muted mt-2 flex items-center gap-1">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path
                          d="M10.5 5.75a4.19 4.19 0 0 1-.45 1.9A4.25 4.25 0 0 1 6.25 10a4.19 4.19 0 0 1-1.9-.45L1.5 10.5l.95-2.85a4.19 4.19 0 0 1-.45-1.9 4.25 4.25 0 0 1 2.35-3.8A4.19 4.19 0 0 1 6.25 1.5h.25a4.24 4.24 0 0 1 4 4v.25z"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      {replyCount} reponse{replyCount > 1 ? "s" : ""} - Cliquer pour voir
                    </p>
                  )}
                  {!hasReplies && (
                    <p className="text-xs text-text-muted mt-2">Cliquer pour repondre</p>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* New Annotation Form */}
        {showForm && (
          <div
            className="absolute z-20"
            style={{
              left: `${clickPosition.x}%`,
              top: `${clickPosition.y}%`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute left-4 top-0 bg-bg-card border border-border rounded-xl p-5 w-80 shadow-[0_8px_40px_rgba(0,0,0,0.5)]">
              <form onSubmit={handleSubmit}>
                <MentionInput
                  value={comment}
                  onChange={setComment}
                  onSubmit={() => {
                    if (comment.trim()) {
                      handleSubmit({ preventDefault: () => {} } as React.FormEvent);
                    }
                  }}
                  placeholder="Ton commentaire... Utilise @ pour mentionner"
                  workspaceMembers={workspaceMembers}
                  currentUserId={currentUserId}
                  brandColor={brandColor}
                  rows={3}
                />
                <div className="flex gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="btn btn-secondary flex-1 py-2.5 text-sm"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={!comment.trim()}
                    className="btn btn-primary flex-1 py-2.5 text-sm"
                  >
                    Envoyer
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
