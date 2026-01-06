import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Project, File as FileType, Json } from "@/types/database";
import {
  sendSlackNotification,
  sendDiscordNotification,
  formatFileUploadSlackMessage,
  formatFileUploadDiscordMessage,
  formatStatusChangeSlackMessage,
  formatStatusChangeDiscordMessage,
  WebhookResult,
} from "@/lib/webhooks";

// Helper to send file-related integration notifications
async function sendFileIntegrationNotifications(
  supabase: Awaited<ReturnType<typeof createClient>>,
  workspaceId: string,
  data: {
    file: FileType;
    project: Project;
    eventType: "file_uploaded" | "status_changed";
    uploaderName: string;
    oldStatus?: string;
  }
) {
  try {
    // Get active integrations for this workspace
    const { data: integrations } = await supabase
      .from("integrations")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("enabled", true);

    if (!integrations || integrations.length === 0) return;

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://moqup.app";
    const viewUrl = `${baseUrl}/view/${data.project.share_token}`;

    // Send to each active integration that has this event enabled
    for (const integration of integrations) {
      if (!integration.events.includes(data.eventType)) continue;

      let result: WebhookResult;

      try {
        if (data.eventType === "file_uploaded") {
          if (integration.type === "slack") {
            const message = formatFileUploadSlackMessage(
              data.file,
              data.project,
              data.uploaderName,
              viewUrl
            );
            result = await sendSlackNotification(integration.webhook_url, message);
          } else {
            const message = formatFileUploadDiscordMessage(
              data.file,
              data.project,
              data.uploaderName,
              viewUrl
            );
            result = await sendDiscordNotification(integration.webhook_url, message);
          }
        } else {
          // status_changed
          if (integration.type === "slack") {
            const message = formatStatusChangeSlackMessage(
              data.file,
              data.project,
              data.uploaderName,
              data.oldStatus || "unknown",
              viewUrl
            );
            result = await sendSlackNotification(integration.webhook_url, message);
          } else {
            const message = formatStatusChangeDiscordMessage(
              data.file,
              data.project,
              data.uploaderName,
              data.oldStatus || "unknown",
              viewUrl
            );
            result = await sendDiscordNotification(integration.webhook_url, message);
          }
        }

        // Log the webhook result
        await supabase.from("webhook_logs").insert({
          integration_id: integration.id,
          event_type: data.eventType,
          payload: {
            file_id: data.file.id,
            file_name: data.file.title,
            project_id: data.project.id,
            uploader: data.uploaderName,
            old_status: data.oldStatus,
            new_status: data.file.status,
          } as Json,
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
            .eq("id", integration.id);
        } else {
          await supabase
            .from("integrations")
            .update({
              last_error: result.error,
              error_count: (integration.error_count || 0) + 1,
            })
            .eq("id", integration.id);
        }
      } catch (error) {
        console.error(`Error sending ${integration.type} notification:`, error);
      }
    }
  } catch (error) {
    console.error("Error in sendFileIntegrationNotifications:", error);
  }
}

// POST - Send notification for file upload or status change
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    const { file_id, event_type, old_status } = body;

    if (!file_id || !event_type) {
      return NextResponse.json(
        { error: "file_id et event_type sont requis" },
        { status: 400 }
      );
    }

    if (!["file_uploaded", "status_changed"].includes(event_type)) {
      return NextResponse.json(
        { error: "event_type doit etre 'file_uploaded' ou 'status_changed'" },
        { status: 400 }
      );
    }

    // Get the current user
    const { data: { user } } = await supabase.auth.getUser();

    // Get file with project and workspace info
    const { data: file, error: fileError } = await supabase
      .from("files")
      .select(`
        *,
        projects!inner (
          id,
          name,
          share_token,
          workspace_id,
          workspaces!inner (
            id,
            user_id,
            name
          )
        )
      `)
      .eq("id", file_id)
      .single();

    if (fileError || !file) {
      return NextResponse.json({ error: "Fichier non trouve" }, { status: 404 });
    }

    const project = file.projects as unknown as Project & { workspaces: { id: string; user_id: string; name: string } };
    const workspace = project.workspaces;

    // Send integration notifications (async, non-blocking)
    sendFileIntegrationNotifications(supabase, workspace.id, {
      file: file as FileType,
      project: project as Project,
      eventType: event_type,
      uploaderName: user?.email || "Utilisateur",
      oldStatus: old_status,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in POST file notify:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
