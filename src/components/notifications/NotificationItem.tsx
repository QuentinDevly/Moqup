"use client";

import { useState } from "react";
import Link from "next/link";
import type { SmartNotification, NotificationPriority } from "@/lib/notifications-smart";
import { getPriorityInfo, formatSnoozeTime } from "@/lib/notifications-smart";
import type { NotificationType } from "@/types/database";
import SnoozeMenu from "./SnoozeMenu";
import NotificationActions from "./NotificationActions";

// =============================================================================
// TYPES
// =============================================================================

interface NotificationItemProps {
  notification: SmartNotification;
  onMarkAsRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  onSnooze?: (id: string, until: Date) => void;
  onMarkAsResolved?: (id: string) => void;
  onMuteThread?: (threadId: string) => void;
  onReply?: (notification: SmartNotification) => void;
  showActions?: boolean;
  compact?: boolean;
}

// =============================================================================
// ICON COMPONENTS
// =============================================================================

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case "new_annotation":
      return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="9" cy="9" r="3" />
          <path d="M9 3v2M9 13v2M3 9h2M13 9h2" strokeLinecap="round" />
        </svg>
      );
    case "annotation_reply":
      return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M15 9.5c0 2.7-2.8 4.9-6.3 4.9-.6 0-1.2-.1-1.7-.2L3.5 15.5l1.3-3C4 11.7 3.5 10.7 3.5 9.5 3.5 6.8 6.3 4.5 10 4.5c3.3 0 5 2.2 5 5z" />
        </svg>
      );
    case "file_upload":
      return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M9 12.5V5.5M9 5.5l-2.5 2.5M9 5.5l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3 12.5v2a1.5 1.5 0 001.5 1.5h9a1.5 1.5 0 001.5-1.5v-2" strokeLinecap="round" />
        </svg>
      );
    case "file_approved":
      return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M14.5 5.5L7.5 12.5 4 9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "file_rejected":
      return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M13.5 4.5l-9 9M4.5 4.5l9 9" strokeLinecap="round" />
        </svg>
      );
    case "mention":
      return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="9" cy="9" r="3" />
          <path d="M12 9a3 3 0 11-6 0 3 3 0 016 0zM12 9v1.5a1.5 1.5 0 003 0V9a6 6 0 10-2.4 4.8" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="9" cy="9" r="6.5" />
          <path d="M9 5.5v3.5M9 11.5v.5" strokeLinecap="round" />
        </svg>
      );
  }
}

function getPriorityIcon(priority: NotificationPriority) {
  const info = getPriorityInfo(priority);

  if (priority === "high") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke={info.color} strokeWidth="1.5">
        <path d="M6 1v4M6 8v.5M1.5 10.5h9L6 2l-4.5 8.5z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return null;
}

// =============================================================================
// HELPERS
// =============================================================================

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "A l'instant";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
  if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days}j`;
  }

  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
}

function getTypeColor(type: NotificationType): string {
  switch (type) {
    case "file_approved":
      return "var(--success)";
    case "file_rejected":
      return "var(--error)";
    case "mention":
      return "var(--orange)";
    default:
      return "var(--text-muted)";
  }
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function NotificationItem({
  notification,
  onMarkAsRead,
  onDelete,
  onSnooze,
  onMarkAsResolved,
  onMuteThread,
  onReply,
  showActions = true,
  compact = false,
}: NotificationItemProps) {
  const [showSnoozeMenu, setShowSnoozeMenu] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const data = notification.data || {};
  const actionUrl = data.actionUrl as string | undefined;
  const comment = data.comment as string | undefined;
  const priorityInfo = getPriorityInfo(notification.priority);
  const typeColor = getTypeColor(notification.type);

  const handleClick = () => {
    if (!notification.read && onMarkAsRead) {
      onMarkAsRead(notification.id);
    }
  };

  const handleSnooze = (until: Date) => {
    onSnooze?.(notification.id, until);
    setShowSnoozeMenu(false);
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case "mark_read":
        onMarkAsRead?.(notification.id);
        break;
      case "delete":
        onDelete?.(notification.id);
        break;
      case "resolve":
        onMarkAsResolved?.(notification.id);
        break;
      case "mute":
        if (notification.thread_id) {
          onMuteThread?.(notification.thread_id);
        }
        break;
      case "reply":
        onReply?.(notification);
        break;
    }
    setShowActionMenu(false);
  };

  const content = (
    <div
      className={`group relative rounded-xl border transition-all duration-200 ${
        !notification.read
          ? "border-orange/30 bg-orange-subtle/5"
          : "border-border bg-bg-elevated"
      } ${
        isHovered ? "border-border-light shadow-sm" : ""
      } ${
        compact ? "p-3" : "p-4"
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
    >
      <div className="flex gap-3">
        {/* Icon */}
        <div
          className={`flex-shrink-0 rounded-xl flex items-center justify-center ${
            compact ? "w-9 h-9" : "w-11 h-11"
          }`}
          style={{
            backgroundColor: !notification.read ? "rgba(255, 102, 0, 0.1)" : "var(--bg-subtle)",
            color: !notification.read ? "var(--orange)" : typeColor,
          }}
        >
          {getNotificationIcon(notification.type)}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              {/* Title with priority indicator */}
              <div className="flex items-center gap-2 mb-0.5">
                {notification.priority === "high" && (
                  <span className="flex-shrink-0">
                    {getPriorityIcon(notification.priority)}
                  </span>
                )}
                <h4
                  className={`font-medium truncate ${
                    compact ? "text-sm" : ""
                  } ${
                    !notification.read ? "text-text" : "text-text-secondary"
                  }`}
                >
                  {notification.title}
                </h4>
                {!notification.read && (
                  <span className="w-2 h-2 rounded-full bg-orange flex-shrink-0" />
                )}
              </div>

              {/* Message */}
              <p
                className={`text-text-muted truncate ${
                  compact ? "text-xs" : "text-sm"
                }`}
              >
                {notification.message}
              </p>

              {/* Comment preview */}
              {comment && !compact && (
                <div className="mt-2 p-2.5 bg-bg-subtle rounded-lg border-l-2 border-orange">
                  <p className="text-sm text-text-secondary line-clamp-2 italic">
                    &ldquo;{comment}&rdquo;
                  </p>
                </div>
              )}

              {/* Snoozed indicator */}
              {notification.is_snoozed && notification.snooze_until && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-text-muted">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="6" cy="6" r="5" />
                    <path d="M6 3v3l2 1" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>Rappel {formatSnoozeTime(notification.snooze_until)}</span>
                </div>
              )}

              {/* Meta */}
              <div className={`flex items-center gap-3 ${compact ? "mt-1" : "mt-2"}`}>
                <span className="text-xs text-text-muted">
                  {formatTimeAgo(notification.created_at)}
                </span>

                {/* Priority badge for non-high */}
                {notification.priority !== "high" && !compact && (
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: priorityInfo.bgColor,
                      color: priorityInfo.color,
                    }}
                  >
                    {priorityInfo.label}
                  </span>
                )}
              </div>
            </div>

            {/* Actions */}
            {showActions && (
              <div
                className={`flex items-center gap-1 transition-opacity ${
                  isHovered ? "opacity-100" : "opacity-0"
                }`}
              >
                {/* Quick action buttons */}
                {!notification.read && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onMarkAsRead?.(notification.id);
                    }}
                    className="p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
                    title="Marquer comme lu"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M11.5 4L5.5 10 2.5 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}

                {/* Snooze button */}
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setShowSnoozeMenu(!showSnoozeMenu);
                    }}
                    className="p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
                    title="Reporter"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="7" cy="7" r="5.5" />
                      <path d="M7 4v3l2 1" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {showSnoozeMenu && (
                    <SnoozeMenu
                      onSelect={handleSnooze}
                      onClose={() => setShowSnoozeMenu(false)}
                    />
                  )}
                </div>

                {/* More actions */}
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setShowActionMenu(!showActionMenu);
                    }}
                    className="p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
                    title="Plus d'actions"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="7" cy="3" r="1" fill="currentColor" />
                      <circle cx="7" cy="7" r="1" fill="currentColor" />
                      <circle cx="7" cy="11" r="1" fill="currentColor" />
                    </svg>
                  </button>

                  {showActionMenu && (
                    <NotificationActions
                      notification={notification}
                      onAction={handleQuickAction}
                      onClose={() => setShowActionMenu(false)}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // Wrap with link if there's an action URL
  if (actionUrl) {
    return (
      <Link href={actionUrl} className="block">
        {content}
      </Link>
    );
  }

  return content;
}

// =============================================================================
// GROUPED NOTIFICATION ITEM
// =============================================================================

interface GroupedNotificationItemProps {
  group: {
    group_key: string;
    type: NotificationType;
    priority: NotificationPriority;
    count: number;
    latest_at: string;
    has_unread: boolean;
    sample_data: Record<string, unknown>;
  };
  onClick?: () => void;
}

export function GroupedNotificationItem({
  group,
  onClick,
}: GroupedNotificationItemProps) {
  const priorityInfo = getPriorityInfo(group.priority);
  const typeColor = getTypeColor(group.type);

  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-xl border p-4 transition-all hover:border-border-light hover:shadow-sm ${
        group.has_unread
          ? "border-orange/30 bg-orange-subtle/5"
          : "border-border bg-bg-elevated"
      }`}
    >
      <div className="flex gap-3">
        {/* Icon */}
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            backgroundColor: group.has_unread ? "rgba(255, 102, 0, 0.1)" : "var(--bg-subtle)",
            color: group.has_unread ? "var(--orange)" : typeColor,
          }}
        >
          {getNotificationIcon(group.type)}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h4 className={`font-medium ${group.has_unread ? "text-text" : "text-text-secondary"}`}>
              {group.count} {getGroupTitle(group.type)}
            </h4>
            {group.has_unread && (
              <span className="w-2 h-2 rounded-full bg-orange flex-shrink-0" />
            )}
          </div>

          <p className="text-sm text-text-muted truncate">
            {getGroupDescription(group.type, group.sample_data)}
          </p>

          <div className="flex items-center gap-3 mt-2">
            <span className="text-xs text-text-muted">
              {formatTimeAgo(group.latest_at)}
            </span>
            <span
              className="text-xs px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: priorityInfo.bgColor,
                color: priorityInfo.color,
              }}
            >
              {group.count} notifications
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

function getGroupTitle(type: NotificationType): string {
  switch (type) {
    case "new_annotation":
      return "nouvelles annotations";
    case "annotation_reply":
      return "nouvelles reponses";
    case "file_upload":
      return "fichiers uploades";
    case "file_approved":
      return "fichiers approuves";
    case "file_rejected":
      return "fichiers rejetes";
    case "mention":
      return "mentions";
    default:
      return "notifications";
  }
}

function getGroupDescription(
  type: NotificationType,
  data: Record<string, unknown>
): string {
  const projectName = data.projectName as string | undefined;
  const fileName = data.fileName as string | undefined;

  if (fileName) {
    return `sur "${fileName}"`;
  }

  if (projectName) {
    return `dans le projet "${projectName}"`;
  }

  return "";
}
