"use client";

import { useEffect, useRef } from "react";
import type { SmartNotification } from "@/lib/notifications-smart";

// =============================================================================
// TYPES
// =============================================================================

interface NotificationActionsProps {
  notification: SmartNotification;
  onAction: (action: string) => void;
  onClose: () => void;
}

interface ActionItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  show?: boolean;
  danger?: boolean;
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function NotificationActions({
  notification,
  onAction,
  onClose,
}: NotificationActionsProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  // Close on escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  // Determine available actions based on notification
  const hasAnnotation = !!notification.data?.annotationId;
  const hasThread = !!notification.thread_id;
  const canReply = notification.type === "new_annotation" || notification.type === "annotation_reply";

  const actions: ActionItem[] = [
    {
      id: "mark_read",
      label: notification.read ? "Marquer comme non lu" : "Marquer comme lu",
      icon: notification.read ? (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="7" cy="7" r="5.5" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M11.5 4L5.5 10 2.5 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      show: true,
    },
    {
      id: "reply",
      label: "Repondre",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M5 9L2 6l3-3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M2 6h7a3 3 0 013 3v2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      show: canReply,
    },
    {
      id: "resolve",
      label: "Marquer comme resolu",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="7" cy="7" r="5.5" />
          <path d="M9.5 5.5L6 9 4.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      show: hasAnnotation,
    },
    {
      id: "mute",
      label: "Mettre en sourdine ce thread",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2 2l10 10" strokeLinecap="round" />
          <path d="M10.5 5.5A3.5 3.5 0 007 2a3.5 3.5 0 00-.75.08M4.5 4.5A3.5 3.5 0 003.5 7c0 2.7-1 3.5-1 3.5h7" strokeLinecap="round" />
          <path d="M8.5 12a2 2 0 01-3 0" strokeLinecap="round" />
        </svg>
      ),
      show: hasThread,
    },
    {
      id: "delete",
      label: "Supprimer",
      icon: (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2 4h10M5 4V2.5a.5.5 0 01.5-.5h3a.5.5 0 01.5.5V4M11 4v7.5a1 1 0 01-1 1H4a1 1 0 01-1-1V4" strokeLinecap="round" />
        </svg>
      ),
      show: true,
      danger: true,
    },
  ];

  const visibleActions = actions.filter((action) => action.show);

  return (
    <div
      ref={menuRef}
      className="absolute right-0 top-full mt-1 z-50 w-56 py-1 bg-bg-card border border-border rounded-xl shadow-lg animate-in fade-in slide-in-from-top-2 duration-200"
      onClick={(e) => e.stopPropagation()}
    >
      {visibleActions.map((action, index) => (
        <div key={action.id}>
          {action.danger && index > 0 && (
            <div className="my-1 border-t border-border" />
          )}
          <button
            onClick={() => onAction(action.id)}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors ${
              action.danger
                ? "text-error hover:bg-error/10"
                : "text-text-secondary hover:text-text hover:bg-bg-subtle"
            }`}
          >
            <span className={action.danger ? "text-error" : "text-text-muted"}>
              {action.icon}
            </span>
            {action.label}
          </button>
        </div>
      ))}
    </div>
  );
}

// =============================================================================
// BULK ACTIONS BAR
// =============================================================================

interface BulkActionsBarProps {
  selectedCount: number;
  onMarkAsRead: () => void;
  onDelete: () => void;
  onClearSelection: () => void;
}

export function BulkActionsBar({
  selectedCount,
  onMarkAsRead,
  onDelete,
  onClearSelection,
}: BulkActionsBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-bg-card border border-border rounded-xl shadow-xl p-3 flex items-center gap-4 animate-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center gap-2 px-3 py-1.5 bg-orange-muted rounded-lg">
        <span className="font-bold text-orange">{selectedCount}</span>
        <span className="text-sm text-orange">selectionne{selectedCount > 1 ? "s" : ""}</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onMarkAsRead}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-text-secondary hover:text-text hover:bg-bg-subtle transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M11.5 4L5.5 10 2.5 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Marquer comme lu
        </button>

        <button
          onClick={onDelete}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-error hover:bg-error/10 transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 4h10M5 4V2.5a.5.5 0 01.5-.5h3a.5.5 0 01.5.5V4M11 4v7.5a1 1 0 01-1 1H4a1 1 0 01-1-1V4" strokeLinecap="round" />
          </svg>
          Supprimer
        </button>
      </div>

      <button
        onClick={onClearSelection}
        className="p-2 rounded-lg text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
        title="Annuler la selection"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M10.5 3.5l-7 7M3.5 3.5l7 7" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}

// =============================================================================
// INLINE REPLY
// =============================================================================

interface InlineReplyProps {
  onSubmit: (message: string) => void;
  onCancel: () => void;
  placeholder?: string;
  loading?: boolean;
}

export function InlineReply({
  onSubmit,
  onCancel,
  placeholder = "Ecrire une reponse...",
  loading = false,
}: InlineReplyProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const message = inputRef.current?.value.trim();
    if (message) {
      onSubmit(message);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
    if (e.key === "Escape") {
      onCancel();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-3 p-3 bg-bg-subtle rounded-lg">
      <textarea
        ref={inputRef}
        placeholder={placeholder}
        onKeyDown={handleKeyDown}
        disabled={loading}
        className="w-full bg-transparent border-none resize-none text-sm text-text placeholder:text-text-muted focus:outline-none"
        rows={2}
      />

      <div className="flex items-center justify-end gap-2 mt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="px-3 py-1.5 text-sm text-text-muted hover:text-text transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-3 py-1.5 text-sm font-medium bg-orange text-black rounded-lg hover:bg-orange-light transition-colors disabled:opacity-50"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
          ) : (
            "Envoyer"
          )}
        </button>
      </div>
    </form>
  );
}
