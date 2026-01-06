"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useNotifications } from "@/hooks/useNotifications";
import { useDNDStatus } from "@/hooks/useDND";
import type { SmartNotification, NotificationFilter } from "@/lib/notifications-smart";
import NotificationItem, { GroupedNotificationItem } from "./NotificationItem";
import NotificationFilters, { CompactFilters } from "./NotificationFilters";
import DNDToggle, { DNDStatus } from "./DNDToggle";
import { SnoozedList } from "./SnoozeMenu";

// =============================================================================
// TYPES
// =============================================================================

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  position?: "right" | "left";
}

// =============================================================================
// MAIN COMPONENT - SIDE PANEL
// =============================================================================

export default function NotificationCenter({
  isOpen,
  onClose,
  position = "right",
}: NotificationCenterProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<"list" | "grouped">("list");

  const {
    notifications,
    groupedByDay,
    groupedSimilar,
    snoozedNotifications,
    total,
    unreadCount,
    loading,
    loadingMore,
    hasMore,
    filter,
    setFilter,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    snoozeNotification,
    unsnoozeNotification,
    markAsResolved,
    muteThread,
    loadMore,
  } = useNotifications({ enableRealtime: true });

  const { isActive: isDNDActive } = useDNDStatus();

  // Close on escape
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    }

    if (isOpen) {
      setTimeout(() => {
        document.addEventListener("mousedown", handleClickOutside);
      }, 100);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-40 animate-in fade-in duration-200" />

      {/* Panel */}
      <div
        ref={panelRef}
        className={`fixed top-0 ${position === "right" ? "right-0" : "left-0"} h-full w-full max-w-md bg-bg-card border-l border-border shadow-2xl z-50 flex flex-col animate-in ${
          position === "right" ? "slide-in-from-right" : "slide-in-from-left"
        } duration-300`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-text">Notifications</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-orange-muted text-orange text-xs font-bold rounded-full">
                {unreadCount}
              </span>
            )}
            {isDNDActive && <DNDStatus />}
          </div>

          <div className="flex items-center gap-2">
            <DNDToggle compact showLabel={false} />
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M15 5L5 15M5 5l10 10" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="px-6 py-3 border-b border-border flex items-center justify-between flex-shrink-0">
          <CompactFilters
            filter={filter}
            onFilterChange={setFilter}
            unreadCount={unreadCount}
          />
        </div>

        {/* View toggle */}
        <div className="px-6 py-2 border-b border-border flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-1 bg-bg-subtle p-1 rounded-lg">
            <button
              onClick={() => setViewMode("list")}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                viewMode === "list"
                  ? "bg-bg-elevated text-text shadow-sm"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Liste
            </button>
            <button
              onClick={() => setViewMode("grouped")}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                viewMode === "grouped"
                  ? "bg-bg-elevated text-text shadow-sm"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Groupees
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-xs text-orange hover:text-orange-light transition-colors"
            >
              Tout marquer comme lu
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin" />
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState filter={filter} />
          ) : viewMode === "list" ? (
            <ListViewContent
              groupedByDay={groupedByDay}
              onMarkAsRead={(id) => markAsRead([id])}
              onDelete={deleteNotification}
              onSnooze={snoozeNotification}
              onMarkAsResolved={markAsResolved}
              onMuteThread={muteThread}
            />
          ) : (
            <GroupedViewContent
              groups={groupedSimilar}
              onExpand={(key) => {
                // Could expand to show individual notifications
                console.log("Expand group:", key);
              }}
            />
          )}

          {/* Snoozed notifications */}
          {snoozedNotifications.length > 0 && (
            <div className="px-4 pb-4">
              <SnoozedList
                snoozed={snoozedNotifications}
                onUnsnooze={unsnoozeNotification}
                className="mt-4 pt-4 border-t border-border"
              />
            </div>
          )}

          {/* Load more */}
          {hasMore && notifications.length > 0 && (
            <div className="p-4">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="w-full py-2 text-sm text-text-muted hover:text-text transition-colors"
              >
                {loadingMore ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-orange border-t-transparent rounded-full animate-spin" />
                    Chargement...
                  </span>
                ) : (
                  "Charger plus"
                )}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border flex-shrink-0">
          <div className="flex items-center justify-between">
            <Link
              href="/notifications"
              onClick={onClose}
              className="text-sm text-orange hover:text-orange-light transition-colors flex items-center gap-2"
            >
              Voir toutes les notifications
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M5.5 3.5l4 3.5-4 3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>

            <Link
              href="/settings/notifications"
              onClick={onClose}
              className="text-sm text-text-muted hover:text-text transition-colors flex items-center gap-2"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="7" cy="7" r="2" />
                <path d="M7 1.5v1.5M7 11v1.5M1.5 7H3M11 7h1.5M2.9 2.9l1 1M10.1 10.1l1 1M2.9 11.1l1-1M10.1 3.9l1-1" />
              </svg>
              Preferences
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================================
// LIST VIEW CONTENT
// =============================================================================

interface ListViewContentProps {
  groupedByDay: Map<string, SmartNotification[]>;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
  onSnooze: (id: string, until: Date) => void;
  onMarkAsResolved: (id: string) => void;
  onMuteThread: (threadId: string) => void;
}

function ListViewContent({
  groupedByDay,
  onMarkAsRead,
  onDelete,
  onSnooze,
  onMarkAsResolved,
  onMuteThread,
}: ListViewContentProps) {
  return (
    <div className="divide-y divide-border">
      {Array.from(groupedByDay.entries()).map(([day, notifications]) => (
        <div key={day} className="px-4 py-4">
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wider mb-3">
            {day}
          </h3>
          <div className="space-y-2">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={onMarkAsRead}
                onDelete={onDelete}
                onSnooze={onSnooze}
                onMarkAsResolved={onMarkAsResolved}
                onMuteThread={onMuteThread}
                compact
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// =============================================================================
// GROUPED VIEW CONTENT
// =============================================================================

interface GroupedViewContentProps {
  groups: Array<{
    group_key: string;
    type: string;
    priority: string;
    count: number;
    latest_at: string;
    has_unread: boolean;
    sample_data: Record<string, unknown>;
  }>;
  onExpand: (groupKey: string) => void;
}

function GroupedViewContent({ groups, onExpand }: GroupedViewContentProps) {
  return (
    <div className="px-4 py-4 space-y-2">
      {groups.map((group) => (
        <GroupedNotificationItem
          key={group.group_key}
          group={group as never}
          onClick={() => onExpand(group.group_key)}
        />
      ))}
    </div>
  );
}

// =============================================================================
// EMPTY STATE
// =============================================================================

function EmptyState({ filter }: { filter: NotificationFilter }) {
  const getMessage = () => {
    switch (filter) {
      case "unread":
        return "Toutes les notifications sont lues";
      case "mentions":
        return "Aucune mention";
      case "projects":
        return "Aucune notification de projet";
      default:
        return "Aucune notification";
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center">
      <div className="w-16 h-16 rounded-2xl bg-bg-subtle flex items-center justify-center mb-4">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
          <path d="M24 10.5a8 8 0 00-16 0c0 9.5-4 12-4 12h24s-4-2.5-4-12z" />
          <path d="M18.5 28a3 3 0 01-5 0" strokeLinecap="round" />
        </svg>
      </div>
      <h3 className="text-title mb-2">{getMessage()}</h3>
      <p className="text-sm text-text-muted max-w-xs">
        {filter === "all"
          ? "Les notifications apparaitront ici quand il y aura de l'activite"
          : "Essayez un autre filtre pour voir plus de notifications"}
      </p>
    </div>
  );
}

// =============================================================================
// NOTIFICATION CENTER TRIGGER (for header)
// =============================================================================

interface NotificationCenterTriggerProps {
  onClick: () => void;
  unreadCount?: number;
}

export function NotificationCenterTrigger({
  onClick,
  unreadCount = 0,
}: NotificationCenterTriggerProps) {
  const { isActive: isDNDActive } = useDNDStatus();

  return (
    <button
      onClick={onClick}
      className="relative p-2 rounded-lg text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
      aria-label="Notifications"
    >
      {isDNDActive ? (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2 2l16 16" strokeLinecap="round" />
          <path d="M14.5 7a4.5 4.5 0 00-9 0c0 4-1.5 5.5-1.5 5.5h10" strokeLinecap="round" />
          <path d="M11.5 15a1.5 1.5 0 01-3 0" strokeLinecap="round" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M15 7a5 5 0 00-10 0c0 5-2 6.5-2 6.5h14s-2-1.5-2-6.5z" />
          <path d="M11.5 15a1.5 1.5 0 01-3 0" strokeLinecap="round" />
        </svg>
      )}

      {unreadCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[1.25rem] h-5 px-1 bg-orange rounded-full flex items-center justify-center text-[10px] font-bold text-black shadow-[0_2px_10px_rgba(255,102,0,0.5)]">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}

// =============================================================================
// SMART SUGGESTIONS PANEL
// =============================================================================

interface SmartSuggestion {
  id: string;
  suggestion_type: string;
  title: string;
  message: string;
  data: Record<string, unknown>;
  priority: string;
}

interface SmartSuggestionsPanelProps {
  suggestions: SmartSuggestion[];
  onDismiss: (id: string) => void;
  onAction: (suggestion: SmartSuggestion) => void;
  className?: string;
}

export function SmartSuggestionsPanel({
  suggestions,
  onDismiss,
  onAction,
  className = "",
}: SmartSuggestionsPanelProps) {
  if (suggestions.length === 0) return null;

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center gap-2">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--orange)" strokeWidth="1.5">
          <circle cx="8" cy="8" r="6.5" />
          <path d="M8 5v3M8 10.5v.5" strokeLinecap="round" />
        </svg>
        <h3 className="text-sm font-medium text-text">Suggestions</h3>
      </div>

      {suggestions.map((suggestion) => (
        <div
          key={suggestion.id}
          className="p-4 bg-gradient-to-br from-orange-subtle/50 to-transparent border border-orange/20 rounded-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <h4 className="font-medium text-text text-sm mb-1">
                {suggestion.title}
              </h4>
              <p className="text-xs text-text-muted">
                {suggestion.message}
              </p>
            </div>
            <button
              onClick={() => onDismiss(suggestion.id)}
              className="p-1 text-text-muted hover:text-text transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M10.5 3.5l-7 7M3.5 3.5l7 7" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <button
            onClick={() => onAction(suggestion)}
            className="mt-3 text-xs text-orange hover:text-orange-light transition-colors flex items-center gap-1"
          >
            Voir les details
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4.5 2.5l4 3.5-4 3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
