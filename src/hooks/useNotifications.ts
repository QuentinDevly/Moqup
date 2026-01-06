"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Notification, NotificationType } from "@/types/database";
import {
  type SmartNotification,
  type NotificationPriority,
  type NotificationFilter,
  type GroupedNotification,
  type NotificationSnooze,
  groupNotificationsByDay,
  groupSimilarNotifications,
  filterNotifications,
  updatePageTitleBadge,
  updateAppBadge,
  getNotificationPriority,
} from "@/lib/notifications-smart";

// =============================================================================
// TYPES
// =============================================================================

interface UseNotificationsOptions {
  autoRefresh?: boolean;
  refreshInterval?: number; // in ms
  enableRealtime?: boolean;
  enableBadgeUpdates?: boolean;
  limit?: number;
}

interface UseNotificationsReturn {
  // Data
  notifications: SmartNotification[];
  groupedByDay: Map<string, SmartNotification[]>;
  groupedSimilar: GroupedNotification[];
  snoozedNotifications: NotificationSnooze[];

  // Counts
  total: number;
  unreadCount: number;

  // State
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;

  // Filter
  filter: NotificationFilter;
  setFilter: (filter: NotificationFilter) => void;

  // Actions
  fetchNotifications: (reset?: boolean) => Promise<void>;
  loadMore: () => Promise<void>;
  markAsRead: (notificationIds: string[]) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  deleteAllNotifications: () => Promise<void>;

  // Snooze
  snoozeNotification: (notificationId: string, until: Date) => Promise<void>;
  unsnoozeNotification: (snoozeId: string) => Promise<void>;

  // Quick actions
  markAsResolved: (notificationId: string) => Promise<void>;
  muteThread: (threadId: string) => Promise<void>;

  // Refresh
  refresh: () => Promise<void>;
}

// =============================================================================
// HOOK
// =============================================================================

export function useNotifications(
  options: UseNotificationsOptions = {}
): UseNotificationsReturn {
  const {
    autoRefresh = true,
    refreshInterval = 30000, // 30 seconds
    enableRealtime = true,
    enableBadgeUpdates = true,
    limit = 20,
  } = options;

  // State
  const [notifications, setNotifications] = useState<SmartNotification[]>([]);
  const [snoozedNotifications, setSnoozedNotifications] = useState<NotificationSnooze[]>([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [offset, setOffset] = useState(0);

  const supabase = createClient();
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);

  // Convert DB notification to SmartNotification
  const toSmartNotification = useCallback(
    (notification: Notification): SmartNotification => {
      const data = notification.data as Record<string, unknown>;
      return {
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        priority:
          (notification as unknown as { priority?: NotificationPriority }).priority ||
          getNotificationPriority(notification.type),
        group_key: (notification as unknown as { group_key?: string }).group_key,
        thread_id: (notification as unknown as { thread_id?: string }).thread_id,
        data,
        read: notification.read,
        created_at: notification.created_at,
      };
    },
    []
  );

  // Fetch notifications
  const fetchNotifications = useCallback(
    async (reset = false) => {
      if (reset) {
        setLoading(true);
        setOffset(0);
      } else {
        setLoadingMore(true);
      }

      setError(null);
      const currentOffset = reset ? 0 : offset;

      try {
        const params = new URLSearchParams({
          limit: limit.toString(),
          offset: currentOffset.toString(),
        });

        if (filter === "unread") {
          params.set("unread", "true");
        }

        const response = await fetch(`/api/notifications?${params}`);

        if (!response.ok) {
          throw new Error("Erreur lors du chargement des notifications");
        }

        const data = await response.json();
        const fetchedNotifications: Notification[] = data.notifications || [];
        const smartNotifications = fetchedNotifications.map(toSmartNotification);

        // Apply client-side filtering for other filters
        let filteredNotifications = smartNotifications;
        if (filter !== "all" && filter !== "unread") {
          filteredNotifications = filterNotifications(smartNotifications, filter);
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

        // Update badge
        if (enableBadgeUpdates) {
          updatePageTitleBadge(data.unreadCount || 0);
          updateAppBadge(data.unreadCount || 0);
        }
      } catch (err) {
        if (isMountedRef.current) {
          setError(err instanceof Error ? err.message : "Erreur inconnue");
        }
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [offset, filter, limit, toSmartNotification, enableBadgeUpdates]
  );

  // Fetch snoozed notifications
  const fetchSnoozedNotifications = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("notification_snooze")
        .select("*")
        .eq("user_id", user.id)
        .gt("snooze_until", new Date().toISOString())
        .order("snooze_until", { ascending: true });

      if (data && isMountedRef.current) {
        setSnoozedNotifications(data);
      }
    } catch (err) {
      console.error("Error fetching snoozed notifications:", err);
    }
  }, [supabase]);

  // Load more notifications
  const loadMore = useCallback(async () => {
    if (!loadingMore && notifications.length < total) {
      await fetchNotifications(false);
    }
  }, [loadingMore, notifications.length, total, fetchNotifications]);

  // Mark notifications as read
  const markAsRead = useCallback(
    async (notificationIds: string[]) => {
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

        if (enableBadgeUpdates) {
          const newCount = Math.max(0, unreadCount - notificationIds.length);
          updatePageTitleBadge(newCount);
          updateAppBadge(newCount);
        }
      } catch (err) {
        console.error("Error marking notifications as read:", err);
      }
    },
    [unreadCount, enableBadgeUpdates]
  );

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllAsRead: true }),
      });

      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);

      if (enableBadgeUpdates) {
        updatePageTitleBadge(0);
        updateAppBadge(0);
      }
    } catch (err) {
      console.error("Error marking all as read:", err);
    }
  }, [enableBadgeUpdates]);

  // Delete notification
  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      await fetch("/api/notifications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationIds: [notificationId] }),
      });

      const deletedNotification = notifications.find((n) => n.id === notificationId);
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      setTotal((prev) => prev - 1);

      if (deletedNotification && !deletedNotification.read) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  }, [notifications]);

  // Delete all notifications
  const deleteAllNotifications = useCallback(async () => {
    try {
      await fetch("/api/notifications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deleteAll: true }),
      });

      setNotifications([]);
      setTotal(0);
      setUnreadCount(0);

      if (enableBadgeUpdates) {
        updatePageTitleBadge(0);
        updateAppBadge(0);
      }
    } catch (err) {
      console.error("Error deleting all notifications:", err);
    }
  }, [enableBadgeUpdates]);

  // Snooze notification
  const snoozeNotification = useCallback(
    async (notificationId: string, until: Date) => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
          .from("notification_snooze")
          .insert({
            user_id: user.id,
            notification_id: notificationId,
            snooze_until: until.toISOString(),
            snooze_type: "notification",
          })
          .select()
          .single();

        if (error) throw error;

        if (data) {
          setSnoozedNotifications((prev) => [...prev, data]);
          // Mark as read when snoozed
          await markAsRead([notificationId]);
        }
      } catch (err) {
        console.error("Error snoozing notification:", err);
      }
    },
    [supabase, markAsRead]
  );

  // Unsnooze notification
  const unsnoozeNotification = useCallback(
    async (snoozeId: string) => {
      try {
        await supabase.from("notification_snooze").delete().eq("id", snoozeId);

        setSnoozedNotifications((prev) =>
          prev.filter((s) => s.id !== snoozeId)
        );
      } catch (err) {
        console.error("Error unsnoozing notification:", err);
      }
    },
    [supabase]
  );

  // Mark as resolved (quick action)
  const markAsResolved = useCallback(
    async (notificationId: string) => {
      const notification = notifications.find((n) => n.id === notificationId);
      if (!notification) return;

      const annotationId = notification.data?.annotationId as string | undefined;
      if (!annotationId) return;

      try {
        // Mark annotation as resolved
        await supabase
          .from("annotations")
          .update({ resolved: true })
          .eq("id", annotationId);

        // Update notification
        await supabase
          .from("notifications")
          .update({ action_taken: true, action_type: "resolved" })
          .eq("id", notificationId);

        // Mark as read
        await markAsRead([notificationId]);
      } catch (err) {
        console.error("Error marking as resolved:", err);
      }
    },
    [notifications, supabase, markAsRead]
  );

  // Mute thread
  const muteThread = useCallback(
    async (threadId: string) => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Create a snooze for the thread indefinitely (far future)
        const farFuture = new Date();
        farFuture.setFullYear(farFuture.getFullYear() + 10);

        await supabase.from("notification_snooze").insert({
          user_id: user.id,
          thread_id: threadId,
          snooze_until: farFuture.toISOString(),
          snooze_type: "thread",
        });

        // Remove notifications from this thread from the UI
        setNotifications((prev) =>
          prev.filter((n) => n.thread_id !== threadId)
        );
      } catch (err) {
        console.error("Error muting thread:", err);
      }
    },
    [supabase]
  );

  // Refresh
  const refresh = useCallback(async () => {
    await Promise.all([fetchNotifications(true), fetchSnoozedNotifications()]);
  }, [fetchNotifications, fetchSnoozedNotifications]);

  // Computed values
  const groupedByDay = groupNotificationsByDay(notifications);
  const groupedSimilar = groupSimilarNotifications(notifications);
  const hasMore = notifications.length < total;

  // Initial fetch
  useEffect(() => {
    isMountedRef.current = true;
    fetchNotifications(true);
    fetchSnoozedNotifications();

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Refetch when filter changes
  useEffect(() => {
    fetchNotifications(true);
  }, [filter]);

  // Auto refresh
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      refreshTimerRef.current = setInterval(() => {
        fetchNotifications(true);
      }, refreshInterval);

      return () => {
        if (refreshTimerRef.current) {
          clearInterval(refreshTimerRef.current);
        }
      };
    }
  }, [autoRefresh, refreshInterval, fetchNotifications]);

  // Realtime subscription
  useEffect(() => {
    if (!enableRealtime) return;

    const channel = supabase
      .channel("notifications-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
        },
        (payload) => {
          const newNotification = toSmartNotification(
            payload.new as Notification
          );
          setNotifications((prev) => [newNotification, ...prev]);
          setTotal((prev) => prev + 1);
          if (!newNotification.read) {
            setUnreadCount((prev) => prev + 1);
            if (enableBadgeUpdates) {
              updatePageTitleBadge(unreadCount + 1);
              updateAppBadge(unreadCount + 1);
            }
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
        },
        (payload) => {
          const updatedNotification = toSmartNotification(
            payload.new as Notification
          );
          setNotifications((prev) =>
            prev.map((n) =>
              n.id === updatedNotification.id ? updatedNotification : n
            )
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
        },
        (payload) => {
          const deletedId = (payload.old as { id: string }).id;
          setNotifications((prev) => prev.filter((n) => n.id !== deletedId));
          setTotal((prev) => Math.max(0, prev - 1));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    enableRealtime,
    supabase,
    toSmartNotification,
    unreadCount,
    enableBadgeUpdates,
  ]);

  return {
    // Data
    notifications,
    groupedByDay,
    groupedSimilar,
    snoozedNotifications,

    // Counts
    total,
    unreadCount,

    // State
    loading,
    loadingMore,
    error,
    hasMore,

    // Filter
    filter,
    setFilter,

    // Actions
    fetchNotifications,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,

    // Snooze
    snoozeNotification,
    unsnoozeNotification,

    // Quick actions
    markAsResolved,
    muteThread,

    // Refresh
    refresh,
  };
}

// =============================================================================
// SIMPLE UNREAD COUNT HOOK
// =============================================================================

export function useUnreadCount(): {
  unreadCount: number;
  loading: boolean;
  refresh: () => void;
} {
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchCount = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications?limit=1&offset=0");
      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.error("Error fetching unread count:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCount();

    // Refresh every 30 seconds
    const interval = setInterval(fetchCount, 30000);
    return () => clearInterval(interval);
  }, [fetchCount]);

  return { unreadCount, loading, refresh: fetchCount };
}

export default useNotifications;
