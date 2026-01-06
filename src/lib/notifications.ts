import type { NotificationType } from "@/types/database";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "";

interface NotificationPayload {
  workspaceId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  sendEmail?: boolean;
}

// Helper pour créer une notification via l'API interne
export async function createNotification(payload: NotificationPayload): Promise<boolean> {
  try {
    const response = await fetch(`${APP_URL}/api/notifications/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-token": process.env.INTERNAL_API_TOKEN || "",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Failed to create notification:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error creating notification:", error);
    return false;
  }
}

// Helpers spécifiques pour chaque type de notification
export const notificationHelpers = {
  async newAnnotation(params: {
    workspaceId: string;
    userId: string;
    authorName: string;
    fileName: string;
    projectName: string;
    projectId: string;
    fileId: string;
    comment: string;
  }) {
    return createNotification({
      workspaceId: params.workspaceId,
      userId: params.userId,
      type: "new_annotation",
      title: `Nouvelle annotation de ${params.authorName}`,
      message: `${params.authorName} a commenté sur "${params.fileName}"`,
      data: {
        authorName: params.authorName,
        fileName: params.fileName,
        projectName: params.projectName,
        projectId: params.projectId,
        fileId: params.fileId,
        comment: params.comment,
        actionUrl: `${APP_URL}/projects/${params.projectId}/files/${params.fileId}`,
      },
    });
  },

  async annotationReply(params: {
    workspaceId: string;
    userId: string;
    authorName: string;
    fileName: string;
    projectName: string;
    projectId: string;
    fileId: string;
    comment: string;
    annotationId: string;
  }) {
    return createNotification({
      workspaceId: params.workspaceId,
      userId: params.userId,
      type: "annotation_reply",
      title: `${params.authorName} a répondu`,
      message: `Nouvelle réponse sur "${params.fileName}"`,
      data: {
        authorName: params.authorName,
        fileName: params.fileName,
        projectName: params.projectName,
        projectId: params.projectId,
        fileId: params.fileId,
        annotationId: params.annotationId,
        comment: params.comment,
        actionUrl: `${APP_URL}/projects/${params.projectId}/files/${params.fileId}`,
      },
    });
  },

  async fileUpload(params: {
    workspaceId: string;
    userId: string;
    fileName: string;
    projectName: string;
    projectId: string;
    fileId: string;
  }) {
    return createNotification({
      workspaceId: params.workspaceId,
      userId: params.userId,
      type: "file_upload",
      title: "Nouveau fichier uploadé",
      message: `"${params.fileName}" a été ajouté au projet "${params.projectName}"`,
      data: {
        fileName: params.fileName,
        projectName: params.projectName,
        projectId: params.projectId,
        fileId: params.fileId,
        actionUrl: `${APP_URL}/projects/${params.projectId}/files/${params.fileId}`,
      },
    });
  },

  async fileApproved(params: {
    workspaceId: string;
    userId: string;
    fileName: string;
    projectName: string;
    projectId: string;
    fileId: string;
  }) {
    return createNotification({
      workspaceId: params.workspaceId,
      userId: params.userId,
      type: "file_approved",
      title: "Fichier approuvé",
      message: `"${params.fileName}" a été validé par le client`,
      data: {
        fileName: params.fileName,
        projectName: params.projectName,
        projectId: params.projectId,
        fileId: params.fileId,
        actionUrl: `${APP_URL}/projects/${params.projectId}/files/${params.fileId}`,
      },
    });
  },

  async fileRejected(params: {
    workspaceId: string;
    userId: string;
    fileName: string;
    projectName: string;
    projectId: string;
    fileId: string;
    reason?: string;
  }) {
    return createNotification({
      workspaceId: params.workspaceId,
      userId: params.userId,
      type: "file_rejected",
      title: "Fichier rejeté",
      message: `"${params.fileName}" nécessite des modifications`,
      data: {
        fileName: params.fileName,
        projectName: params.projectName,
        projectId: params.projectId,
        fileId: params.fileId,
        comment: params.reason,
        actionUrl: `${APP_URL}/projects/${params.projectId}/files/${params.fileId}`,
      },
    });
  },

  async mention(params: {
    workspaceId: string;
    userId: string;
    mentionedByName: string;
    fileName: string;
    projectName: string;
    projectId: string;
    fileId: string;
    annotationId?: string;
    comment: string;
    context: "annotation" | "reply";
  }) {
    return createNotification({
      workspaceId: params.workspaceId,
      userId: params.userId,
      type: "mention",
      title: `${params.mentionedByName} t'a mentionné`,
      message: `Tu as été mentionné dans ${params.context === "annotation" ? "une annotation" : "une réponse"} sur "${params.fileName}"`,
      data: {
        mentionedByName: params.mentionedByName,
        fileName: params.fileName,
        projectName: params.projectName,
        projectId: params.projectId,
        fileId: params.fileId,
        annotationId: params.annotationId,
        comment: params.comment,
        context: params.context,
        actionUrl: `${APP_URL}/projects/${params.projectId}/files/${params.fileId}`,
      },
      sendEmail: true, // Always send email for mentions
    });
  },

  /**
   * Notify multiple users when mentioned
   */
  async notifyMentionedUsers(params: {
    workspaceId: string;
    mentionedUserIds: string[];
    mentionedByName: string;
    fileName: string;
    projectName: string;
    projectId: string;
    fileId: string;
    annotationId?: string;
    comment: string;
    context: "annotation" | "reply";
  }) {
    const results = await Promise.all(
      params.mentionedUserIds.map((userId) =>
        notificationHelpers.mention({
          workspaceId: params.workspaceId,
          userId,
          mentionedByName: params.mentionedByName,
          fileName: params.fileName,
          projectName: params.projectName,
          projectId: params.projectId,
          fileId: params.fileId,
          annotationId: params.annotationId,
          comment: params.comment,
          context: params.context,
        })
      )
    );

    return results.every((r) => r);
  },
};
