import { createClient } from "@/lib/supabase/client";
import type {
  Integration,
  IntegrationEventType,
  Annotation,
  Project,
  File as FileType,
  Json
} from "@/types/database";
import {
  sendSlackNotification,
  sendDiscordNotification,
  formatAnnotationSlackMessage,
  formatAnnotationDiscordMessage,
  formatFileUploadSlackMessage,
  formatFileUploadDiscordMessage,
  formatStatusChangeSlackMessage,
  formatStatusChangeDiscordMessage,
  formatProjectViewedSlackMessage,
  formatProjectViewedDiscordMessage,
  WebhookResult,
} from "@/lib/webhooks";

// Get the app base URL
function getBaseUrl(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  // Server-side fallback
  return process.env.NEXT_PUBLIC_APP_URL || "https://moqup.app";
}

// Log webhook result to database
async function logWebhookResult(
  integrationId: string,
  eventType: string,
  payload: Record<string, unknown>,
  result: WebhookResult
) {
  const supabase = createClient();

  await supabase.from("webhook_logs").insert({
    integration_id: integrationId,
    event_type: eventType,
    payload: payload as Json,
    status: result.success ? "success" : "failed",
    response_code: result.statusCode || null,
    error_message: result.error || null,
  });

  // Update integration status
  if (result.success) {
    await supabase
      .from("integrations")
      .update({
        last_notification_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("id", integrationId);
  } else {
    // Get current error count
    const { data: integration } = await supabase
      .from("integrations")
      .select("error_count")
      .eq("id", integrationId)
      .single();

    await supabase
      .from("integrations")
      .update({
        last_error: result.error,
        error_count: (integration?.error_count || 0) + 1,
      })
      .eq("id", integrationId);
  }
}

// Get active integrations for a workspace that are subscribed to an event
async function getActiveIntegrations(
  workspaceId: string,
  eventType: IntegrationEventType
): Promise<Integration[]> {
  const supabase = createClient();

  const { data: integrations } = await supabase
    .from("integrations")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("enabled", true);

  if (!integrations) return [];

  // Filter integrations that have this event enabled
  return integrations.filter((integration) =>
    integration.events.includes(eventType)
  );
}

/**
 * Send notification for a new annotation
 */
export async function notifyNewAnnotation(
  annotation: Annotation & { file?: FileType },
  project: Project,
  workspaceId: string
): Promise<void> {
  const integrations = await getActiveIntegrations(workspaceId, "new_annotation");
  if (integrations.length === 0) return;

  const baseUrl = getBaseUrl();
  const viewUrl = `${baseUrl}/view/${project.share_token}`;

  // Send to all active integrations in parallel (don't block)
  Promise.all(
    integrations.map(async (integration) => {
      try {
        let result: WebhookResult;

        if (integration.type === "slack") {
          const message = formatAnnotationSlackMessage(
            annotation,
            project,
            "new_annotation",
            viewUrl
          );
          result = await sendSlackNotification(integration.webhook_url, message);
        } else {
          const message = formatAnnotationDiscordMessage(
            annotation,
            project,
            "new_annotation",
            viewUrl
          );
          result = await sendDiscordNotification(integration.webhook_url, message);
        }

        await logWebhookResult(integration.id, "new_annotation", {
          annotation_id: annotation.id,
          project_id: project.id,
          author: annotation.author_name,
        }, result);
      } catch (error) {
        console.error(`Error sending notification to ${integration.type}:`, error);
      }
    })
  ).catch(console.error);
}

/**
 * Send notification for an annotation reply
 */
export async function notifyAnnotationReply(
  reply: Annotation,
  parentAnnotation: Annotation,
  project: Project,
  workspaceId: string
): Promise<void> {
  const integrations = await getActiveIntegrations(workspaceId, "annotation_reply");
  if (integrations.length === 0) return;

  const baseUrl = getBaseUrl();
  const viewUrl = `${baseUrl}/view/${project.share_token}`;

  Promise.all(
    integrations.map(async (integration) => {
      try {
        let result: WebhookResult;

        if (integration.type === "slack") {
          const message = formatAnnotationSlackMessage(
            reply,
            project,
            "annotation_reply",
            viewUrl
          );
          result = await sendSlackNotification(integration.webhook_url, message);
        } else {
          const message = formatAnnotationDiscordMessage(
            reply,
            project,
            "annotation_reply",
            viewUrl
          );
          result = await sendDiscordNotification(integration.webhook_url, message);
        }

        await logWebhookResult(integration.id, "annotation_reply", {
          reply_id: reply.id,
          parent_annotation_id: parentAnnotation.id,
          project_id: project.id,
          author: reply.author_name,
        }, result);
      } catch (error) {
        console.error(`Error sending reply notification to ${integration.type}:`, error);
      }
    })
  ).catch(console.error);
}

/**
 * Send notification for a file upload
 */
export async function notifyFileUploaded(
  file: FileType,
  project: Project,
  workspaceId: string,
  uploaderName: string
): Promise<void> {
  const integrations = await getActiveIntegrations(workspaceId, "file_uploaded");
  if (integrations.length === 0) return;

  const baseUrl = getBaseUrl();
  const viewUrl = `${baseUrl}/view/${project.share_token}`;

  Promise.all(
    integrations.map(async (integration) => {
      try {
        let result: WebhookResult;

        if (integration.type === "slack") {
          const message = formatFileUploadSlackMessage(
            file,
            project,
            uploaderName,
            viewUrl
          );
          result = await sendSlackNotification(integration.webhook_url, message);
        } else {
          const message = formatFileUploadDiscordMessage(
            file,
            project,
            uploaderName,
            viewUrl
          );
          result = await sendDiscordNotification(integration.webhook_url, message);
        }

        await logWebhookResult(integration.id, "file_uploaded", {
          file_id: file.id,
          file_name: file.title,
          project_id: project.id,
          uploader: uploaderName,
        }, result);
      } catch (error) {
        console.error(`Error sending file upload notification to ${integration.type}:`, error);
      }
    })
  ).catch(console.error);
}

/**
 * Send notification for a status change
 */
export async function notifyStatusChanged(
  file: FileType,
  project: Project,
  workspaceId: string,
  changedBy: string,
  oldStatus: string
): Promise<void> {
  const integrations = await getActiveIntegrations(workspaceId, "status_changed");
  if (integrations.length === 0) return;

  const baseUrl = getBaseUrl();
  const viewUrl = `${baseUrl}/view/${project.share_token}`;

  Promise.all(
    integrations.map(async (integration) => {
      try {
        let result: WebhookResult;

        if (integration.type === "slack") {
          const message = formatStatusChangeSlackMessage(
            file,
            project,
            changedBy,
            oldStatus,
            viewUrl
          );
          result = await sendSlackNotification(integration.webhook_url, message);
        } else {
          const message = formatStatusChangeDiscordMessage(
            file,
            project,
            changedBy,
            oldStatus,
            viewUrl
          );
          result = await sendDiscordNotification(integration.webhook_url, message);
        }

        await logWebhookResult(integration.id, "status_changed", {
          file_id: file.id,
          file_name: file.title,
          project_id: project.id,
          old_status: oldStatus,
          new_status: file.status,
          changed_by: changedBy,
        }, result);
      } catch (error) {
        console.error(`Error sending status change notification to ${integration.type}:`, error);
      }
    })
  ).catch(console.error);
}

/**
 * Send notification when project is viewed by client
 */
export async function notifyProjectViewed(
  project: Project,
  workspaceId: string,
  viewerName: string,
  viewerInfo?: string
): Promise<void> {
  const integrations = await getActiveIntegrations(workspaceId, "project_viewed");
  if (integrations.length === 0) return;

  Promise.all(
    integrations.map(async (integration) => {
      try {
        let result: WebhookResult;

        if (integration.type === "slack") {
          const message = formatProjectViewedSlackMessage(
            project,
            viewerName,
            viewerInfo
          );
          result = await sendSlackNotification(integration.webhook_url, message);
        } else {
          const message = formatProjectViewedDiscordMessage(
            project,
            viewerName,
            viewerInfo
          );
          result = await sendDiscordNotification(integration.webhook_url, message);
        }

        await logWebhookResult(integration.id, "project_viewed", {
          project_id: project.id,
          viewer: viewerName,
          viewer_info: viewerInfo,
        }, result);
      } catch (error) {
        console.error(`Error sending project viewed notification to ${integration.type}:`, error);
      }
    })
  ).catch(console.error);
}

/**
 * Server-side function to send notifications (for use in API routes)
 * This version creates its own Supabase client for server-side use
 */
export async function sendIntegrationNotifications(
  workspaceId: string,
  eventType: IntegrationEventType,
  payload: {
    annotation?: Annotation & { file?: FileType };
    file?: FileType;
    project: Project;
    actorName: string;
    oldStatus?: string;
    viewerInfo?: string;
  }
): Promise<void> {
  switch (eventType) {
    case "new_annotation":
      if (payload.annotation) {
        await notifyNewAnnotation(payload.annotation, payload.project, workspaceId);
      }
      break;
    case "annotation_reply":
      if (payload.annotation) {
        // For reply, we pass the reply as both the reply and parent (simplified)
        await notifyAnnotationReply(payload.annotation, payload.annotation, payload.project, workspaceId);
      }
      break;
    case "file_uploaded":
      if (payload.file) {
        await notifyFileUploaded(payload.file, payload.project, workspaceId, payload.actorName);
      }
      break;
    case "status_changed":
      if (payload.file && payload.oldStatus) {
        await notifyStatusChanged(payload.file, payload.project, workspaceId, payload.actorName, payload.oldStatus);
      }
      break;
    case "project_viewed":
      await notifyProjectViewed(payload.project, workspaceId, payload.actorName, payload.viewerInfo);
      break;
  }
}
