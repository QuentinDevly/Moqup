import type { NotificationType } from "@/types/database";

// =============================================================================
// TYPES
// =============================================================================

export type NotificationPriority = "high" | "medium" | "low";
export type DigestFrequency = "realtime" | "hourly" | "daily" | "weekly" | "none";
export type SnoozeType = "notification" | "thread" | "project";
export type SuggestionType =
  | "unanswered_annotations"
  | "inactive_project"
  | "upcoming_deadline"
  | "pending_approvals"
  | "unread_mentions";

export interface DNDSettings {
  id: string;
  user_id: string;
  is_enabled: boolean;
  manual_enabled: boolean;
  manual_until: string | null;
  auto_enabled: boolean;
  auto_start_hour: number;
  auto_end_hour: number;
  auto_weekends: boolean;
  allow_urgents: boolean;
  show_status_to_team: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationSnooze {
  id: string;
  user_id: string;
  notification_id: string | null;
  thread_id: string | null;
  project_id: string | null;
  snooze_until: string;
  snooze_type: SnoozeType;
  reminder_sent: boolean;
  created_at: string;
}

export interface NotificationBatch {
  id: string;
  user_id: string;
  batch_key: string;
  notification_type: string;
  project_id: string | null;
  file_id: string | null;
  notification_ids: string[];
  count: number;
  first_notification_at: string;
  last_notification_at: string;
  processed: boolean;
  created_at: string;
}

export interface ProjectNotificationPrefs {
  id: string;
  user_id: string;
  project_id: string;
  muted: boolean;
  muted_until: string | null;
  digest_override: DigestFrequency | null;
  email_override: boolean | null;
  push_override: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationSuggestion {
  id: string;
  user_id: string;
  suggestion_type: SuggestionType;
  title: string;
  message: string;
  data: Record<string, unknown>;
  priority: NotificationPriority;
  dismissed: boolean;
  action_taken: boolean;
  expires_at: string | null;
  created_at: string;
}

export interface GroupedNotification {
  group_key: string;
  type: NotificationType;
  priority: NotificationPriority;
  count: number;
  latest_at: string;
  earliest_at: string;
  notification_ids: string[];
  has_unread: boolean;
  sample_data: Record<string, unknown>;
}

export interface SmartNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  group_key?: string;
  thread_id?: string;
  data: Record<string, unknown>;
  read: boolean;
  created_at: string;
  is_snoozed?: boolean;
  snooze_until?: string;
}

// =============================================================================
// PRIORITY HELPERS
// =============================================================================

/**
 * Get priority for a notification type
 */
export function getNotificationPriority(type: NotificationType): NotificationPriority {
  switch (type) {
    case "mention":
    case "file_rejected":
      return "high";
    case "new_annotation":
    case "annotation_reply":
    case "file_approved":
      return "medium";
    case "file_upload":
    default:
      return "low";
  }
}

/**
 * Get priority display info
 */
export function getPriorityInfo(priority: NotificationPriority): {
  label: string;
  color: string;
  bgColor: string;
  icon: string;
} {
  switch (priority) {
    case "high":
      return {
        label: "Haute",
        color: "var(--error)",
        bgColor: "rgba(239, 68, 68, 0.1)",
        icon: "alert-triangle",
      };
    case "medium":
      return {
        label: "Moyenne",
        color: "var(--orange)",
        bgColor: "rgba(255, 102, 0, 0.1)",
        icon: "bell",
      };
    case "low":
      return {
        label: "Basse",
        color: "var(--text-muted)",
        bgColor: "var(--bg-subtle)",
        icon: "info",
      };
  }
}

// =============================================================================
// BATCHING HELPERS
// =============================================================================

/**
 * Generate a batch key for grouping similar notifications
 */
export function generateBatchKey(
  type: NotificationType,
  projectId?: string | null,
  fileId?: string | null
): string {
  return `${type}:${projectId || "null"}:${fileId || "null"}`;
}

/**
 * Parse a batch key to extract its components
 */
export function parseBatchKey(batchKey: string): {
  type: string;
  projectId: string | null;
  fileId: string | null;
} {
  const [type, projectId, fileId] = batchKey.split(":");
  return {
    type,
    projectId: projectId === "null" ? null : projectId,
    fileId: fileId === "null" ? null : fileId,
  };
}

/**
 * Check if a notification should be batched (5 min window)
 */
export function shouldBatchNotification(
  lastNotificationTime: Date,
  batchWindowMs: number = 5 * 60 * 1000 // 5 minutes
): boolean {
  const now = new Date();
  return now.getTime() - lastNotificationTime.getTime() < batchWindowMs;
}

/**
 * Create a grouped message from batched notifications
 */
export function createBatchedMessage(
  type: NotificationType,
  count: number,
  contextName: string
): { title: string; message: string } {
  switch (type) {
    case "new_annotation":
      return {
        title: `${count} nouvelles annotations`,
        message: `${count} nouvelles annotations sur "${contextName}"`,
      };
    case "annotation_reply":
      return {
        title: `${count} nouvelles reponses`,
        message: `${count} nouvelles reponses dans la discussion`,
      };
    case "file_upload":
      return {
        title: `${count} fichiers uploades`,
        message: `${count} nouveaux fichiers dans "${contextName}"`,
      };
    default:
      return {
        title: `${count} notifications`,
        message: `${count} nouvelles notifications`,
      };
  }
}

// =============================================================================
// DND HELPERS
// =============================================================================

/**
 * Check if current time is within DND hours
 */
export function isInDNDHours(
  startHour: number,
  endHour: number,
  currentHour?: number
): boolean {
  const hour = currentHour ?? new Date().getHours();

  // Handle overnight range (e.g., 22-8)
  if (startHour > endHour) {
    return hour >= startHour || hour < endHour;
  }

  // Same day range (e.g., 12-14)
  return hour >= startHour && hour < endHour;
}

/**
 * Check if current day is weekend
 */
export function isWeekend(date?: Date): boolean {
  const day = (date || new Date()).getDay();
  return day === 0 || day === 6;
}

/**
 * Calculate when DND mode ends
 */
export function getDNDEndTime(settings: DNDSettings): Date | null {
  if (settings.manual_enabled && settings.manual_until) {
    return new Date(settings.manual_until);
  }

  if (settings.auto_enabled) {
    const now = new Date();
    const endTime = new Date();
    endTime.setHours(settings.auto_end_hour, 0, 0, 0);

    // If end time is before now, it's tomorrow
    if (endTime <= now) {
      endTime.setDate(endTime.getDate() + 1);
    }

    return endTime;
  }

  return null;
}

/**
 * Get DND status message
 */
export function getDNDStatusMessage(settings: DNDSettings): string {
  if (!settings.is_enabled) {
    return "Notifications actives";
  }

  if (settings.manual_enabled) {
    if (settings.manual_until) {
      const until = new Date(settings.manual_until);
      return `Ne pas deranger jusqu'a ${until.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
    }
    return "Ne pas deranger active";
  }

  if (settings.auto_enabled) {
    return `Ne pas deranger auto (${settings.auto_start_hour}h-${settings.auto_end_hour}h)`;
  }

  return "Ne pas deranger";
}

// =============================================================================
// SNOOZE HELPERS
// =============================================================================

export type SnoozeOption = {
  label: string;
  value: string;
  getTime: () => Date;
};

/**
 * Get available snooze options
 */
export function getSnoozeOptions(): SnoozeOption[] {
  return [
    {
      label: "Dans 1 heure",
      value: "1h",
      getTime: () => {
        const date = new Date();
        date.setHours(date.getHours() + 1);
        return date;
      },
    },
    {
      label: "Dans 3 heures",
      value: "3h",
      getTime: () => {
        const date = new Date();
        date.setHours(date.getHours() + 3);
        return date;
      },
    },
    {
      label: "Demain matin",
      value: "tomorrow",
      getTime: () => {
        const date = new Date();
        date.setDate(date.getDate() + 1);
        date.setHours(9, 0, 0, 0);
        return date;
      },
    },
    {
      label: "Lundi prochain",
      value: "next_monday",
      getTime: () => {
        const date = new Date();
        const daysUntilMonday = (8 - date.getDay()) % 7 || 7;
        date.setDate(date.getDate() + daysUntilMonday);
        date.setHours(9, 0, 0, 0);
        return date;
      },
    },
  ];
}

/**
 * Format snooze time for display
 */
export function formatSnoozeTime(snoozeUntil: string): string {
  const date = new Date(snoozeUntil);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffHours < 1) {
    return "dans moins d'une heure";
  } else if (diffHours < 24) {
    return `dans ${diffHours}h`;
  } else if (diffDays === 1) {
    return `demain a ${date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
  } else {
    return date.toLocaleDateString("fr-FR", {
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
}

// =============================================================================
// GROUPING HELPERS
// =============================================================================

/**
 * Group notifications by day
 */
export function groupNotificationsByDay(
  notifications: SmartNotification[]
): Map<string, SmartNotification[]> {
  const groups = new Map<string, SmartNotification[]>();

  notifications.forEach((notification) => {
    const date = new Date(notification.created_at);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let key: string;
    if (date.toDateString() === today.toDateString()) {
      key = "Aujourd'hui";
    } else if (date.toDateString() === yesterday.toDateString()) {
      key = "Hier";
    } else {
      key = date.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
    }

    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(notification);
  });

  return groups;
}

/**
 * Group similar notifications together
 */
export function groupSimilarNotifications(
  notifications: SmartNotification[]
): GroupedNotification[] {
  const groups = new Map<string, SmartNotification[]>();

  notifications.forEach((notification) => {
    const key = notification.group_key || notification.id;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(notification);
  });

  return Array.from(groups.entries()).map(([groupKey, notifs]) => {
    const latest = notifs.reduce((a, b) =>
      new Date(a.created_at) > new Date(b.created_at) ? a : b
    );
    const earliest = notifs.reduce((a, b) =>
      new Date(a.created_at) < new Date(b.created_at) ? a : b
    );

    return {
      group_key: groupKey,
      type: latest.type,
      priority: latest.priority,
      count: notifs.length,
      latest_at: latest.created_at,
      earliest_at: earliest.created_at,
      notification_ids: notifs.map((n) => n.id),
      has_unread: notifs.some((n) => !n.read),
      sample_data: latest.data,
    };
  });
}

// =============================================================================
// SUGGESTION HELPERS
// =============================================================================

/**
 * Get suggestion type display info
 */
export function getSuggestionTypeInfo(type: SuggestionType): {
  icon: string;
  color: string;
  actionLabel: string;
} {
  switch (type) {
    case "unanswered_annotations":
      return {
        icon: "message-circle",
        color: "var(--orange)",
        actionLabel: "Voir les annotations",
      };
    case "inactive_project":
      return {
        icon: "folder",
        color: "var(--text-muted)",
        actionLabel: "Voir le projet",
      };
    case "upcoming_deadline":
      return {
        icon: "clock",
        color: "var(--error)",
        actionLabel: "Voir les details",
      };
    case "pending_approvals":
      return {
        icon: "check-circle",
        color: "var(--success)",
        actionLabel: "Voir les approbations",
      };
    case "unread_mentions":
      return {
        icon: "at-sign",
        color: "var(--orange)",
        actionLabel: "Voir les mentions",
      };
  }
}

// =============================================================================
// DIGEST HELPERS
// =============================================================================

/**
 * Check if should send based on digest frequency
 */
export function shouldSendForDigest(
  frequency: DigestFrequency,
  lastSentAt: Date | null,
  digestStartHour: number,
  digestEndHour: number
): boolean {
  const now = new Date();
  const currentHour = now.getHours();

  // Check if within active hours
  if (!isInDNDHours(digestEndHour, digestStartHour, currentHour)) {
    return false;
  }

  switch (frequency) {
    case "realtime":
      return true;
    case "hourly":
      if (!lastSentAt) return true;
      return now.getTime() - lastSentAt.getTime() >= 60 * 60 * 1000;
    case "daily":
      if (!lastSentAt) return true;
      return now.getDate() !== lastSentAt.getDate();
    case "weekly":
      if (!lastSentAt) return true;
      const weekMs = 7 * 24 * 60 * 60 * 1000;
      return now.getTime() - lastSentAt.getTime() >= weekMs;
    case "none":
      return false;
  }
}

// =============================================================================
// FILTER TYPES
// =============================================================================

export type NotificationFilter = "all" | "unread" | "mentions" | "projects" | NotificationType;

/**
 * Get available filters
 */
export function getNotificationFilters(): Array<{
  value: NotificationFilter;
  label: string;
  icon: string;
}> {
  return [
    { value: "all", label: "Tout", icon: "inbox" },
    { value: "unread", label: "Non lues", icon: "circle" },
    { value: "mentions", label: "Mentions", icon: "at-sign" },
    { value: "projects", label: "Projets", icon: "folder" },
  ];
}

/**
 * Filter notifications
 */
export function filterNotifications(
  notifications: SmartNotification[],
  filter: NotificationFilter
): SmartNotification[] {
  switch (filter) {
    case "all":
      return notifications;
    case "unread":
      return notifications.filter((n) => !n.read);
    case "mentions":
      return notifications.filter((n) => n.type === "mention");
    case "projects":
      return notifications.filter((n) =>
        n.type === "file_upload" ||
        n.type === "file_approved" ||
        n.type === "file_rejected"
      );
    default:
      return notifications.filter((n) => n.type === filter);
  }
}

// =============================================================================
// PAGE TITLE BADGE
// =============================================================================

let originalTitle = "";

/**
 * Update page title with notification count
 */
export function updatePageTitleBadge(count: number): void {
  if (typeof document === "undefined") return;

  if (!originalTitle) {
    originalTitle = document.title.replace(/^\(\d+\)\s*/, "");
  }

  if (count > 0) {
    document.title = `(${count > 99 ? "99+" : count}) ${originalTitle}`;
  } else {
    document.title = originalTitle;
  }
}

/**
 * Reset page title
 */
export function resetPageTitle(): void {
  if (typeof document === "undefined") return;

  if (originalTitle) {
    document.title = originalTitle;
  }
}

// =============================================================================
// PWA BADGE (experimental)
// =============================================================================

/**
 * Update PWA app badge if supported
 */
export async function updateAppBadge(count: number): Promise<void> {
  if (typeof navigator === "undefined") return;

  try {
    if ("setAppBadge" in navigator) {
      if (count > 0) {
        await (navigator as unknown as { setAppBadge: (n: number) => Promise<void> }).setAppBadge(count);
      } else {
        await (navigator as unknown as { clearAppBadge: () => Promise<void> }).clearAppBadge();
      }
    }
  } catch (error) {
    // Badge API not supported or permission denied
    console.debug("App badge not supported:", error);
  }
}

// =============================================================================
// PUSH NOTIFICATIONS
// =============================================================================

/**
 * Check if push notifications are supported
 */
export function isPushSupported(): boolean {
  return typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator;
}

/**
 * Get push notification permission status
 */
export function getPushPermission(): NotificationPermission | "unsupported" {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}

/**
 * Request push notification permission
 */
export async function requestPushPermission(): Promise<NotificationPermission> {
  if (!isPushSupported()) {
    return "denied";
  }

  return Notification.requestPermission();
}

/**
 * Show a push notification
 */
export async function showPushNotification(
  title: string,
  options?: NotificationOptions
): Promise<void> {
  if (getPushPermission() !== "granted") return;

  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(title, {
      icon: "/icons/icon-192x192.png",
      badge: "/icons/badge-72x72.png",
      ...options,
    });
  } catch (error) {
    console.error("Failed to show push notification:", error);
  }
}
