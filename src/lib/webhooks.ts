import type { Integration, IntegrationEventType, Annotation, Project, File as FileType } from "@/types/database";

// Delay utility for retry logic
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Exponential backoff delay calculation
const getBackoffDelay = (retryCount: number, baseDelay = 1000, maxDelay = 30000): number => {
  const exponentialDelay = baseDelay * Math.pow(2, retryCount);
  return Math.min(exponentialDelay + Math.random() * 1000, maxDelay);
};

// Types for webhook payloads
export interface SlackBlock {
  type: string;
  text?: {
    type: string;
    text: string;
    emoji?: boolean;
  };
  elements?: Array<{
    type: string;
    text?: string | {
      type: string;
      text: string;
      emoji?: boolean;
    };
    url?: string;
    action_id?: string;
    style?: string;
  }>;
  accessory?: {
    type: string;
    text?: {
      type: string;
      text: string;
      emoji?: boolean;
    };
    url?: string;
    action_id?: string;
  };
}

export interface SlackMessage {
  text: string; // Fallback text
  blocks: SlackBlock[];
}

export interface DiscordEmbed {
  title: string;
  description: string;
  color: number;
  footer?: {
    text: string;
    icon_url?: string;
  };
  timestamp?: string;
  url?: string;
  fields?: Array<{
    name: string;
    value: string;
    inline?: boolean;
  }>;
  thumbnail?: {
    url: string;
  };
}

export interface DiscordMessage {
  content?: string;
  embeds: DiscordEmbed[];
}

// Webhook result type
export interface WebhookResult {
  success: boolean;
  statusCode?: number;
  error?: string;
}

// Event labels in French
const eventLabels: Record<IntegrationEventType, string> = {
  new_annotation: "Nouvelle annotation",
  annotation_reply: "Reponse a une annotation",
  file_uploaded: "Nouveau fichier uploade",
  status_changed: "Changement de statut",
  project_viewed: "Projet consulte",
};

// Orange color for Discord embeds (decimal value of #ff6600)
const MOQUP_ORANGE = 16737280;

/**
 * Send a notification to Slack webhook with retry logic
 */
export async function sendSlackNotification(
  webhookUrl: string,
  message: SlackMessage,
  maxRetries = 3
): Promise<WebhookResult> {
  let lastError: string | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(message),
      });

      if (response.ok) {
        return { success: true, statusCode: response.status };
      }

      // Slack returns "ok" text for success, or error info
      const responseText = await response.text();

      // Rate limiting - wait and retry
      if (response.status === 429) {
        const retryAfter = parseInt(response.headers.get("Retry-After") || "5", 10);
        await delay(retryAfter * 1000);
        continue;
      }

      // Server error - retry with backoff
      if (response.status >= 500) {
        lastError = `Slack server error: ${response.status} - ${responseText}`;
        if (attempt < maxRetries) {
          await delay(getBackoffDelay(attempt));
          continue;
        }
      }

      // Client error - don't retry
      return {
        success: false,
        statusCode: response.status,
        error: `Slack error: ${response.status} - ${responseText}`,
      };
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown error";
      if (attempt < maxRetries) {
        await delay(getBackoffDelay(attempt));
        continue;
      }
    }
  }

  return {
    success: false,
    error: lastError || "Max retries exceeded",
  };
}

/**
 * Send a notification to Discord webhook with retry logic
 */
export async function sendDiscordNotification(
  webhookUrl: string,
  message: DiscordMessage,
  maxRetries = 3
): Promise<WebhookResult> {
  let lastError: string | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(message),
      });

      // Discord returns 204 No Content on success
      if (response.ok || response.status === 204) {
        return { success: true, statusCode: response.status };
      }

      // Rate limiting - Discord includes retry_after in response
      if (response.status === 429) {
        const rateLimitInfo = await response.json();
        const retryAfter = rateLimitInfo.retry_after || 5;
        await delay(retryAfter * 1000);
        continue;
      }

      // Server error - retry with backoff
      if (response.status >= 500) {
        const responseText = await response.text();
        lastError = `Discord server error: ${response.status} - ${responseText}`;
        if (attempt < maxRetries) {
          await delay(getBackoffDelay(attempt));
          continue;
        }
      }

      // Client error - don't retry
      const errorText = await response.text();
      return {
        success: false,
        statusCode: response.status,
        error: `Discord error: ${response.status} - ${errorText}`,
      };
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown error";
      if (attempt < maxRetries) {
        await delay(getBackoffDelay(attempt));
        continue;
      }
    }
  }

  return {
    success: false,
    error: lastError || "Max retries exceeded",
  };
}

/**
 * Format annotation for Slack Block Kit message
 */
export function formatAnnotationSlackMessage(
  annotation: Annotation & { file?: FileType },
  project: Project,
  eventType: "new_annotation" | "annotation_reply",
  viewUrl: string
): SlackMessage {
  const isReply = eventType === "annotation_reply";
  const headerText = isReply
    ? `Reponse sur ${project.name}`
    : `Nouvelle annotation sur ${project.name}`;

  return {
    text: `${headerText} - ${annotation.comment.substring(0, 100)}...`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: headerText,
          emoji: true,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*${annotation.author_name}* a ${isReply ? "repondu" : "ajoute un commentaire"}:\n\n> ${annotation.comment}`,
        },
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `${new Date(annotation.created_at).toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}`,
          },
        ],
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "Voir le retour",
              emoji: true,
            },
            url: viewUrl,
            action_id: "view_annotation",
            style: "primary",
          },
        ],
      },
    ],
  };
}

/**
 * Format annotation for Discord embed message
 */
export function formatAnnotationDiscordMessage(
  annotation: Annotation & { file?: FileType },
  project: Project,
  eventType: "new_annotation" | "annotation_reply",
  viewUrl: string
): DiscordMessage {
  const isReply = eventType === "annotation_reply";
  const title = isReply
    ? `Reponse sur ${project.name}`
    : `Nouvelle annotation sur ${project.name}`;

  return {
    embeds: [
      {
        title,
        description: annotation.comment,
        color: MOQUP_ORANGE,
        fields: [
          {
            name: "Auteur",
            value: annotation.author_name,
            inline: true,
          },
          {
            name: "Projet",
            value: project.name,
            inline: true,
          },
        ],
        footer: {
          text: `Moqup - ${isReply ? "Reponse" : "Annotation"}`,
        },
        timestamp: annotation.created_at,
        url: viewUrl,
      },
    ],
  };
}

/**
 * Format file upload for Slack Block Kit message
 */
export function formatFileUploadSlackMessage(
  file: FileType,
  project: Project,
  uploaderName: string,
  viewUrl: string
): SlackMessage {
  const fileTypeEmoji = file.type === "video" ? ":movie_camera:" : ":frame_with_picture:";

  return {
    text: `Nouveau fichier uploade sur ${project.name}: ${file.title}`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `Nouveau fichier sur ${project.name}`,
          emoji: true,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `${fileTypeEmoji} *${file.title}*\n\nUploade par *${uploaderName}*`,
        },
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `Type: ${file.type === "video" ? "Video" : "Image"} | Version ${file.version}`,
          },
        ],
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "Voir le fichier",
              emoji: true,
            },
            url: viewUrl,
            action_id: "view_file",
            style: "primary",
          },
        ],
      },
    ],
  };
}

/**
 * Format file upload for Discord embed message
 */
export function formatFileUploadDiscordMessage(
  file: FileType,
  project: Project,
  uploaderName: string,
  viewUrl: string
): DiscordMessage {
  return {
    embeds: [
      {
        title: `Nouveau fichier sur ${project.name}`,
        description: `**${file.title}**`,
        color: MOQUP_ORANGE,
        fields: [
          {
            name: "Type",
            value: file.type === "video" ? "Video" : "Image",
            inline: true,
          },
          {
            name: "Version",
            value: `v${file.version}`,
            inline: true,
          },
          {
            name: "Uploade par",
            value: uploaderName,
            inline: true,
          },
        ],
        footer: {
          text: "Moqup - Upload",
        },
        timestamp: file.created_at,
        url: viewUrl,
        thumbnail: file.thumbnail_url ? { url: file.thumbnail_url } : undefined,
      },
    ],
  };
}

/**
 * Format status change for Slack Block Kit message
 */
export function formatStatusChangeSlackMessage(
  file: FileType,
  project: Project,
  changedBy: string,
  oldStatus: string,
  viewUrl: string
): SlackMessage {
  const statusEmoji: Record<string, string> = {
    draft: ":pencil:",
    review: ":eyes:",
    approved: ":white_check_mark:",
    rejected: ":x:",
  };

  return {
    text: `Statut modifie sur ${project.name}: ${file.title}`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `Changement de statut sur ${project.name}`,
          emoji: true,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*${file.title}*\n\n${statusEmoji[oldStatus] || ""} ${oldStatus} -> ${statusEmoji[file.status] || ""} *${file.status}*\n\nModifie par *${changedBy}*`,
        },
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "Voir le fichier",
              emoji: true,
            },
            url: viewUrl,
            action_id: "view_file",
            style: "primary",
          },
        ],
      },
    ],
  };
}

/**
 * Format status change for Discord embed message
 */
export function formatStatusChangeDiscordMessage(
  file: FileType,
  project: Project,
  changedBy: string,
  oldStatus: string,
  viewUrl: string
): DiscordMessage {
  const statusColors: Record<string, number> = {
    draft: 0x808080,
    review: 0xffa500,
    approved: 0x00ff00,
    rejected: 0xff0000,
  };

  return {
    embeds: [
      {
        title: `Changement de statut sur ${project.name}`,
        description: `**${file.title}**\n\n${oldStatus} -> **${file.status}**`,
        color: statusColors[file.status] || MOQUP_ORANGE,
        fields: [
          {
            name: "Modifie par",
            value: changedBy,
            inline: true,
          },
          {
            name: "Nouveau statut",
            value: file.status,
            inline: true,
          },
        ],
        footer: {
          text: "Moqup - Statut",
        },
        timestamp: new Date().toISOString(),
        url: viewUrl,
      },
    ],
  };
}

/**
 * Format project viewed for Slack Block Kit message
 */
export function formatProjectViewedSlackMessage(
  project: Project,
  viewerName: string,
  viewerInfo?: string
): SlackMessage {
  return {
    text: `${viewerName} a consulte le projet ${project.name}`,
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `:eyes: *${viewerName}* a consulte le projet *${project.name}*${viewerInfo ? `\n\n_${viewerInfo}_` : ""}`,
        },
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `${new Date().toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "long",
              hour: "2-digit",
              minute: "2-digit",
            })}`,
          },
        ],
      },
    ],
  };
}

/**
 * Format project viewed for Discord embed message
 */
export function formatProjectViewedDiscordMessage(
  project: Project,
  viewerName: string,
  viewerInfo?: string
): DiscordMessage {
  return {
    embeds: [
      {
        title: `Projet consulte`,
        description: `**${viewerName}** a consulte le projet **${project.name}**${viewerInfo ? `\n\n_${viewerInfo}_` : ""}`,
        color: MOQUP_ORANGE,
        footer: {
          text: "Moqup - Vue",
        },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

/**
 * Test webhook connection
 */
export async function testWebhookConnection(
  integration: Pick<Integration, "type" | "webhook_url">
): Promise<WebhookResult> {
  const testMessage = integration.type === "slack"
    ? {
        text: "Test de connexion Moqup",
        blocks: [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: ":white_check_mark: *Connexion reussie!*\n\nMoqup est maintenant connecte a ce channel. Vous recevrez des notifications pour les evenements configures.",
            },
          },
          {
            type: "context",
            elements: [
              {
                type: "mrkdwn",
                text: `Test effectue le ${new Date().toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}`,
              },
            ],
          },
        ],
      }
    : {
        embeds: [
          {
            title: "Connexion reussie!",
            description: "Moqup est maintenant connecte a ce channel. Vous recevrez des notifications pour les evenements configures.",
            color: 0x00ff00, // Green for success
            footer: {
              text: "Moqup - Test de connexion",
            },
            timestamp: new Date().toISOString(),
          },
        ],
      };

  if (integration.type === "slack") {
    return sendSlackNotification(integration.webhook_url, testMessage as SlackMessage, 1);
  } else {
    return sendDiscordNotification(integration.webhook_url, testMessage as DiscordMessage, 1);
  }
}

/**
 * Get human-readable event label
 */
export function getEventLabel(eventType: IntegrationEventType): string {
  return eventLabels[eventType] || eventType;
}

/**
 * Get all available event types with labels
 */
export function getAllEventTypes(): Array<{ value: IntegrationEventType; label: string }> {
  return Object.entries(eventLabels).map(([value, label]) => ({
    value: value as IntegrationEventType,
    label,
  }));
}
