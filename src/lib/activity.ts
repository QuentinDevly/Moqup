import { createClient } from "@/lib/supabase/client";
import type { ActivityType, Json } from "@/types/database";

// Type for activity metadata
export interface ActivityMetadata {
  fileName?: string;
  fileType?: string;
  fileId?: string;
  annotationId?: string;
  annotationComment?: string;
  previousStatus?: string;
  newStatus?: string;
  sharedWith?: string;
  shareUrl?: string;
  viewerInfo?: string;
  [key: string]: string | number | boolean | undefined;
}

// Main logging function
export async function logActivity(
  workspaceId: string,
  projectId: string,
  type: ActivityType,
  actorName: string,
  actorEmail?: string,
  fileId?: string,
  metadata?: ActivityMetadata
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();

  const { error } = await supabase.from("activities").insert({
    workspace_id: workspaceId,
    project_id: projectId,
    file_id: fileId || null,
    type,
    actor_name: actorName,
    actor_email: actorEmail || null,
    metadata: (metadata || {}) as Json,
  });

  if (error) {
    console.error("Error logging activity:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

// Helper: Log file upload
export async function logFileUpload(
  workspaceId: string,
  projectId: string,
  fileId: string,
  fileName: string,
  fileType: "image" | "video" | "pdf",
  actorName: string,
  actorEmail?: string
) {
  return logActivity(
    workspaceId,
    projectId,
    "file_uploaded",
    actorName,
    actorEmail,
    fileId,
    { fileName, fileType }
  );
}

// Helper: Log file deletion
export async function logFileDeleted(
  workspaceId: string,
  projectId: string,
  fileName: string,
  actorName: string,
  actorEmail?: string
) {
  return logActivity(
    workspaceId,
    projectId,
    "file_deleted",
    actorName,
    actorEmail,
    undefined,
    { fileName }
  );
}

// Helper: Log annotation added
export async function logAnnotationAdded(
  workspaceId: string,
  projectId: string,
  fileId: string,
  annotationId: string,
  comment: string,
  actorName: string,
  actorEmail?: string
) {
  return logActivity(
    workspaceId,
    projectId,
    "annotation_added",
    actorName,
    actorEmail,
    fileId,
    {
      annotationId,
      annotationComment: comment.substring(0, 100) + (comment.length > 100 ? "..." : ""),
    }
  );
}

// Helper: Log annotation reply
export async function logAnnotationReplied(
  workspaceId: string,
  projectId: string,
  fileId: string,
  annotationId: string,
  replyContent: string,
  actorName: string,
  actorEmail?: string
) {
  return logActivity(
    workspaceId,
    projectId,
    "annotation_replied",
    actorName,
    actorEmail,
    fileId,
    {
      annotationId,
      annotationComment: replyContent.substring(0, 100) + (replyContent.length > 100 ? "..." : ""),
    }
  );
}

// Helper: Log annotation status change (resolved/unresolved)
export async function logAnnotationStatusChanged(
  workspaceId: string,
  projectId: string,
  fileId: string,
  annotationId: string,
  newStatus: "resolved" | "open",
  actorName: string,
  actorEmail?: string
) {
  return logActivity(
    workspaceId,
    projectId,
    "annotation_status_changed",
    actorName,
    actorEmail,
    fileId,
    {
      annotationId,
      newStatus,
      previousStatus: newStatus === "resolved" ? "open" : "resolved",
    }
  );
}

// Helper: Log project creation
export async function logProjectCreated(
  workspaceId: string,
  projectId: string,
  projectName: string,
  actorName: string,
  actorEmail?: string
) {
  return logActivity(
    workspaceId,
    projectId,
    "project_created",
    actorName,
    actorEmail,
    undefined,
    { projectName }
  );
}

// Helper: Log project shared
export async function logProjectShared(
  workspaceId: string,
  projectId: string,
  shareUrl: string,
  sharedWith: string,
  actorName: string,
  actorEmail?: string
) {
  return logActivity(
    workspaceId,
    projectId,
    "project_shared",
    actorName,
    actorEmail,
    undefined,
    { shareUrl, sharedWith }
  );
}

// Helper: Log client viewed
export async function logClientViewed(
  workspaceId: string,
  projectId: string,
  viewerName: string,
  viewerEmail?: string,
  viewerInfo?: string
) {
  return logActivity(
    workspaceId,
    projectId,
    "client_viewed",
    viewerName,
    viewerEmail,
    undefined,
    { viewerInfo }
  );
}

// Format activity type for display
export function getActivityLabel(type: ActivityType): string {
  const labels: Record<ActivityType, string> = {
    project_created: "Projet cree",
    file_uploaded: "Fichier uploade",
    file_deleted: "Fichier supprime",
    annotation_added: "Annotation ajoutee",
    annotation_replied: "Reponse a annotation",
    annotation_status_changed: "Statut annotation modifie",
    project_shared: "Projet partage",
    client_viewed: "Projet consulte",
  };
  return labels[type] || type;
}

// Get activity icon info based on type
export function getActivityIcon(type: ActivityType): { icon: string; bgColor: string; color: string } {
  const icons: Record<ActivityType, { icon: string; bgColor: string; color: string }> = {
    project_created: {
      icon: "folder",
      bgColor: "bg-orange/10",
      color: "text-orange",
    },
    file_uploaded: {
      icon: "upload",
      bgColor: "bg-green-500/10",
      color: "text-green-500",
    },
    file_deleted: {
      icon: "trash",
      bgColor: "bg-red-500/10",
      color: "text-red-500",
    },
    annotation_added: {
      icon: "comment",
      bgColor: "bg-blue-500/10",
      color: "text-blue-500",
    },
    annotation_replied: {
      icon: "reply",
      bgColor: "bg-purple-500/10",
      color: "text-purple-500",
    },
    annotation_status_changed: {
      icon: "check",
      bgColor: "bg-emerald-500/10",
      color: "text-emerald-500",
    },
    project_shared: {
      icon: "share",
      bgColor: "bg-indigo-500/10",
      color: "text-indigo-500",
    },
    client_viewed: {
      icon: "eye",
      bgColor: "bg-amber-500/10",
      color: "text-amber-500",
    },
  };
  return icons[type] || { icon: "info", bgColor: "bg-gray-500/10", color: "text-gray-500" };
}

// Format relative time in French
export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const then = new Date(date);
  const diffInSeconds = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return "A l'instant";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `Il y a ${diffInMinutes} min`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `Il y a ${diffInHours}h`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) {
    return "Hier";
  }
  if (diffInDays < 7) {
    return `Il y a ${diffInDays} jours`;
  }

  // Format as date for older events
  return then.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
}

// Generate activity description
export function getActivityDescription(
  type: ActivityType,
  actorName: string,
  metadata?: Record<string, unknown>
): string {
  switch (type) {
    case "project_created":
      return `${actorName} a cree ce projet`;
    case "file_uploaded":
      return `${actorName} a uploade ${metadata?.fileName || "un fichier"}`;
    case "file_deleted":
      return `${actorName} a supprime ${metadata?.fileName || "un fichier"}`;
    case "annotation_added":
      return `${actorName} a ajoute une annotation`;
    case "annotation_replied":
      return `${actorName} a repondu a une annotation`;
    case "annotation_status_changed":
      return `${actorName} a ${metadata?.newStatus === "resolved" ? "resolu" : "rouvert"} une annotation`;
    case "project_shared":
      return `${actorName} a partage le projet${metadata?.sharedWith ? ` avec ${metadata.sharedWith}` : ""}`;
    case "client_viewed":
      return `${actorName} a consulte le projet`;
    default:
      return `${actorName} a effectue une action`;
  }
}
