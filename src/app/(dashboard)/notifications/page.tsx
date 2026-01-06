"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import type { Notification, NotificationType } from "@/types/database";

type FilterType = "all" | NotificationType;

export default function NotificationsPage() {
  const [workspace, setWorkspace] = useState<{ name: string } | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [offset, setOffset] = useState(0);
  const limit = 20;

  const router = useRouter();
  const supabase = createClient();

  const fetchNotifications = useCallback(async (reset = false) => {
    if (reset) {
      setLoading(true);
      setOffset(0);
    } else {
      setLoadingMore(true);
    }

    const currentOffset = reset ? 0 : offset;

    try {
      let url = `/api/notifications?limit=${limit}&offset=${currentOffset}`;
      if (unreadOnly) {
        url += "&unread=true";
      }

      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();

        // Filter by type if needed (client-side for simplicity)
        let filteredNotifications = data.notifications || [];
        if (filter !== "all") {
          filteredNotifications = filteredNotifications.filter(
            (n: Notification) => n.type === filter
          );
        }

        if (reset) {
          setNotifications(filteredNotifications);
        } else {
          setNotifications((prev) => [...prev, ...filteredNotifications]);
        }

        setTotal(data.total || 0);
        setUnreadCount(data.unreadCount || 0);

        if (!reset) {
          setOffset(currentOffset + limit);
        }
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }

    setLoading(false);
    setLoadingMore(false);
  }, [offset, unreadOnly, filter]);

  useEffect(() => {
    async function loadWorkspace() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: workspaceData } = await supabase
        .from("workspaces")
        .select("name")
        .eq("user_id", user.id)
        .single();

      if (workspaceData) {
        setWorkspace(workspaceData);
      }
    }

    loadWorkspace();
  }, [router, supabase]);

  useEffect(() => {
    fetchNotifications(true);
  }, [filter, unreadOnly]);

  const markAsRead = async (notificationIds: string[]) => {
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationIds }),
      });

      setNotifications((prev) =>
        prev.map((n) =>
          notificationIds.includes(n.id) ? { ...n, read: true } : n
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - notificationIds.length));
    } catch (error) {
      console.error("Error marking as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllAsRead: true }),
      });

      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      await fetch("/api/notifications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationIds: [notificationId] }),
      });

      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      setTotal((prev) => prev - 1);
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  };

  const deleteAllNotifications = async () => {
    const confirmed = window.confirm("Supprimer toutes les notifications ?");
    if (!confirmed) return;

    try {
      await fetch("/api/notifications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deleteAll: true }),
      });

      setNotifications([]);
      setTotal(0);
      setUnreadCount(0);
    } catch (error) {
      console.error("Error deleting all notifications:", error);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read) {
      markAsRead([notification.id]);
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case "new_annotation":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="10" cy="10" r="3" />
            <path d="M10 3v2M10 15v2M3 10h2M15 10h2" strokeLinecap="round" />
          </svg>
        );
      case "annotation_reply":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M17 10.5c0 3-3 5.5-7 5.5-.7 0-1.4-.06-2-.18L4 17l1.5-3.5C4.5 12.5 4 11.5 4 10.5 4 7.5 7 5 11 5c3.5 0 6 2.5 6 5.5z" />
          </svg>
        );
      case "file_upload":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 14V6M10 6l-3 3M10 6l3 3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 14v2a2 2 0 002 2h8a2 2 0 002-2v-2" strokeLinecap="round" />
          </svg>
        );
      case "file_approved":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--success)" strokeWidth="1.5">
            <path d="M16 6L8 14l-4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case "file_rejected":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="var(--error)" strokeWidth="1.5">
            <path d="M15 5L5 15M5 5l10 10" strokeLinecap="round" />
          </svg>
        );
      case "mention":
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="10" cy="10" r="3" />
            <path d="M13 10a3 3 0 11-6 0 3 3 0 016 0zM13 10v1.5a2 2 0 004 0V10a7 7 0 10-2.8 5.6" strokeLinecap="round" />
          </svg>
        );
      default:
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="10" cy="10" r="7" />
            <path d="M10 6v4M10 13v.5" strokeLinecap="round" />
          </svg>
        );
    }
  };

  const getNotificationTypeLabel = (type: NotificationType): string => {
    switch (type) {
      case "new_annotation":
        return "Annotation";
      case "annotation_reply":
        return "Reponse";
      case "file_upload":
        return "Upload";
      case "file_approved":
        return "Approuve";
      case "file_rejected":
        return "Rejete";
      case "mention":
        return "Mention";
      default:
        return "Autre";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return "A l'instant";
    if (diffInSeconds < 3600) return `Il y a ${Math.floor(diffInSeconds / 60)} min`;
    if (diffInSeconds < 86400) return `Il y a ${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 604800) return `Il y a ${Math.floor(diffInSeconds / 86400)} jour${Math.floor(diffInSeconds / 86400) > 1 ? "s" : ""}`;

    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  };

  const filterOptions: { value: FilterType; label: string }[] = [
    { value: "all", label: "Toutes" },
    { value: "new_annotation", label: "Annotations" },
    { value: "annotation_reply", label: "Reponses" },
    { value: "file_upload", label: "Uploads" },
    { value: "file_approved", label: "Approuves" },
    { value: "file_rejected", label: "Rejetes" },
  ];

  const hasMore = notifications.length < total;

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-headline mb-2">Notifications</h1>
            <p className="text-body text-text-secondary">
              {unreadCount > 0
                ? `${unreadCount} notification${unreadCount > 1 ? "s" : ""} non lue${unreadCount > 1 ? "s" : ""}`
                : "Toutes les notifications sont lues"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="btn btn-secondary text-sm"
              >
                Tout marquer comme lu
              </button>
            )}
            <Link href="/settings/notifications" className="btn btn-ghost text-sm">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="8" r="2" />
                <path d="M8 1v2M8 13v2M1 8h2M13 8h2M2.93 2.93l1.41 1.41M11.66 11.66l1.41 1.41M2.93 13.07l1.41-1.41M11.66 4.34l1.41-1.41" />
              </svg>
              Preferences
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="card p-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {/* Type Filter */}
            <div className="flex flex-wrap gap-2">
              {filterOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setFilter(option.value)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    filter === option.value
                      ? "bg-orange text-black"
                      : "bg-bg-subtle text-text-muted hover:text-text hover:bg-bg-elevated"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {/* Unread Toggle */}
            <div className="sm:ml-auto flex items-center gap-2">
              <button
                onClick={() => setUnreadOnly(!unreadOnly)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  unreadOnly
                    ? "bg-orange-muted text-orange"
                    : "bg-bg-subtle text-text-muted hover:text-text hover:bg-bg-elevated"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${unreadOnly ? "bg-orange" : "bg-text-muted"}`} />
                Non lues uniquement
              </button>
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {loading ? (
            <div className="py-20 text-center">
              <div className="w-8 h-8 border-2 border-orange border-t-transparent rounded-full animate-spin mx-auto" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-bg-subtle flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </div>
              <h3 className="text-title mb-2">Aucune notification</h3>
              <p className="text-text-muted">
                {unreadOnly
                  ? "Toutes vos notifications sont lues"
                  : filter !== "all"
                  ? "Aucune notification de ce type"
                  : "Vous n'avez pas encore de notifications"}
              </p>
            </div>
          ) : (
            <>
              {notifications.map((notification) => {
                const data = notification.data as { actionUrl?: string; comment?: string } | null;
                const actionUrl = data?.actionUrl;
                const comment = data?.comment;

                return (
                  <div
                    key={notification.id}
                    className={`card p-5 transition-all hover:border-border-light ${
                      !notification.read ? "border-orange/30 bg-orange-subtle/10" : ""
                    }`}
                  >
                    <div className="flex gap-4">
                      {/* Icon */}
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          !notification.read
                            ? "bg-orange-muted text-orange"
                            : "bg-bg-subtle text-text-muted"
                        }`}
                      >
                        {getNotificationIcon(notification.type)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3
                                className={`font-medium ${
                                  !notification.read ? "text-text" : "text-text-secondary"
                                }`}
                              >
                                {notification.title}
                              </h3>
                              {!notification.read && (
                                <span className="w-2 h-2 rounded-full bg-orange flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-sm text-text-muted mb-2">
                              {notification.message}
                            </p>

                            {/* Comment preview if available */}
                            {comment && (
                              <div className="p-3 bg-bg-subtle rounded-lg border-l-2 border-orange mb-3">
                                <p className="text-sm text-text-secondary line-clamp-2">
                                  &ldquo;{comment}&rdquo;
                                </p>
                              </div>
                            )}

                            <div className="flex items-center gap-4">
                              <span className="text-xs text-text-muted">
                                {formatDate(notification.created_at)}
                              </span>
                              <span className="text-xs px-2 py-0.5 bg-bg-subtle rounded-full text-text-muted">
                                {getNotificationTypeLabel(notification.type)}
                              </span>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2">
                            {actionUrl && (
                              <Link
                                href={actionUrl}
                                onClick={() => handleNotificationClick(notification)}
                                className="btn btn-secondary text-xs py-2 px-3"
                              >
                                Voir
                              </Link>
                            )}
                            {!notification.read && (
                              <button
                                onClick={() => markAsRead([notification.id])}
                                className="btn btn-ghost text-xs py-2 px-3"
                                title="Marquer comme lu"
                              >
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                                  <path d="M11 4L5.5 9.5 3 7" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </button>
                            )}
                            <button
                              onClick={() => deleteNotification(notification.id)}
                              className="btn btn-ghost text-xs py-2 px-3 text-text-muted hover:text-error"
                              title="Supprimer"
                            >
                              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M2 4h10M5 4V2.5a.5.5 0 01.5-.5h3a.5.5 0 01.5.5V4M11 4v7.5a1 1 0 01-1 1H4a1 1 0 01-1-1V4" strokeLinecap="round" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Load More */}
              {hasMore && (
                <div className="text-center py-4">
                  <button
                    onClick={() => fetchNotifications(false)}
                    disabled={loadingMore}
                    className="btn btn-secondary"
                  >
                    {loadingMore ? (
                      <div className="w-4 h-4 border-2 border-orange border-t-transparent rounded-full animate-spin" />
                    ) : (
                      "Charger plus"
                    )}
                  </button>
                </div>
              )}

              {/* Delete All */}
              {notifications.length > 0 && (
                <div className="text-center pt-4 border-t border-border mt-6">
                  <button
                    onClick={deleteAllNotifications}
                    className="text-sm text-text-muted hover:text-error transition-colors"
                  >
                    Supprimer toutes les notifications
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
