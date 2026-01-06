import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendNotificationEmail } from "@/lib/email";
import type { ActivityType, Project, Annotation, File as FileType, Integration, Json } from "@/types/database";
import {
  sendSlackNotification,
  sendDiscordNotification,
  formatAnnotationSlackMessage,
  formatAnnotationDiscordMessage,
  WebhookResult,
} from "@/lib/webhooks";
import {
  extractMentionedUserIds,
  containsEveryoneMention,
  stripMentions,
} from "@/lib/mentions";

// Helper to send integration notifications (Slack/Discord)
async function sendIntegrationNotifications(
  supabase: Awaited<ReturnType<typeof createClient>>,
  workspaceId: string,
  data: {
    annotation: Annotation;
    file: FileType;
    project: Project;
    eventType: "new_annotation" | "annotation_reply";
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

    const eventType = data.eventType;
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://moqup.app";
    const viewUrl = `${baseUrl}/view/${data.project.share_token}`;

    // Send to each active integration that has this event enabled
    for (const integration of integrations) {
      if (!integration.events.includes(eventType)) continue;

      let result: WebhookResult;

      try {
        if (integration.type === "slack") {
          const message = formatAnnotationSlackMessage(
            data.annotation,
            data.project,
            eventType,
            viewUrl
          );
          result = await sendSlackNotification(integration.webhook_url, message);
        } else {
          const message = formatAnnotationDiscordMessage(
            data.annotation,
            data.project,
            eventType,
            viewUrl
          );
          result = await sendDiscordNotification(integration.webhook_url, message);
        }

        // Log the webhook result
        await supabase.from("webhook_logs").insert({
          integration_id: integration.id,
          event_type: eventType,
          payload: {
            annotation_id: data.annotation.id,
            project_id: data.project.id,
            author: data.annotation.author_name,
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
    console.error("Error in sendIntegrationNotifications:", error);
  }
}

// Helper to send mention notifications
async function sendMentionNotifications(
  supabase: Awaited<ReturnType<typeof createClient>>,
  workspaceId: string,
  data: {
    mentionedUserIds: string[];
    mentionedByName: string;
    mentionedByUserId?: string;
    annotation: Annotation;
    file: { id: string; title: string };
    project: { id: string; name: string };
    context: "annotation" | "reply";
  }
) {
  try {
    const actionUrl = `${process.env.NEXT_PUBLIC_APP_URL || ""}/projects/${data.project.id}/files/${data.file.id}`;

    for (const userId of data.mentionedUserIds) {
      // Skip if user is mentioning themselves
      if (userId === data.mentionedByUserId) continue;

      // Create notification for each mentioned user
      const { data: notification } = await supabase
        .from("notifications")
        .insert({
          workspace_id: workspaceId,
          user_id: userId,
          type: "mention",
          title: `${data.mentionedByName} t'a mentionne`,
          message: `Tu as ete mentionne dans ${data.context === "annotation" ? "une annotation" : "une reponse"} sur "${data.file.title}"`,
          data: {
            mentionedByName: data.mentionedByName,
            fileName: data.file.title,
            projectName: data.project.name,
            projectId: data.project.id,
            fileId: data.file.id,
            annotationId: data.annotation.id,
            comment: stripMentions(data.annotation.comment).substring(0, 100),
            context: data.context,
            actionUrl,
          },
          read: false,
          email_sent: false,
        })
        .select()
        .single();

      // Store mention for analytics and smart autocomplete
      try {
        await supabase.from("mentions").insert({
          workspace_id: workspaceId,
          annotation_id: data.context === "annotation" ? data.annotation.id : null,
          reply_id: data.context === "reply" ? data.annotation.id : null,
          mentioned_user_id: userId,
          mentioned_by_user_id: data.mentionedByUserId || null,
          mentioned_by_name: data.mentionedByName,
          context_type: data.context,
        });
      } catch {
        // Ignore if mentions table doesn't exist yet
      }

      // Check preferences and send email if needed
      if (notification) {
        const { data: preferences } = await supabase
          .from("notification_preferences")
          .select("*")
          .eq("user_id", userId)
          .single();

        const shouldSendEmail =
          preferences?.email_digest === "realtime" &&
          preferences?.email_on_mention !== false;

        if (shouldSendEmail) {
          const { data: userData } = await supabase.auth.admin.getUserById(userId);
          const userEmail = userData?.user?.email;

          if (userEmail) {
            try {
              await sendNotificationEmail(userEmail, "mention", {
                title: `${data.mentionedByName} t'a mentionne`,
                message: `Tu as ete mentionne dans ${data.context === "annotation" ? "une annotation" : "une reponse"} sur "${data.file.title}"`,
                authorName: data.mentionedByName,
                fileName: data.file.title,
                projectName: data.project.name,
                comment: stripMentions(data.annotation.comment).substring(0, 200),
                actionUrl,
              });

              await supabase
                .from("notifications")
                .update({ email_sent: true })
                .eq("id", notification.id);
            } catch (emailError) {
              console.error("Error sending mention email:", emailError);
            }
          }
        }
      }
    }
  } catch (error) {
    console.error("Error in sendMentionNotifications:", error);
  }
}

// POST - Créer une annotation et envoyer une notification
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    const {
      file_id,
      author_name,
      x_percent,
      y_percent,
      timestamp,
      page_number,
      comment,
      parent_id,
    } = body;

    if (!file_id || !author_name || !comment) {
      return NextResponse.json(
        { error: "file_id, author_name et comment sont requis" },
        { status: 400 }
      );
    }

    // Récupérer l'utilisateur actuel (peut être null pour les clients)
    const { data: { user } } = await supabase.auth.getUser();

    // Créer l'annotation
    const { data: annotation, error: annotationError } = await supabase
      .from("annotations")
      .insert({
        file_id,
        user_id: user?.id || null,
        author_name,
        x_percent: x_percent || 0,
        y_percent: y_percent || 0,
        timestamp: timestamp || null,
        page_number: page_number || null,
        comment,
        parent_id: parent_id || null,
        resolved: false,
      })
      .select()
      .single();

    if (annotationError) {
      console.error("Error creating annotation:", annotationError);
      return NextResponse.json({ error: annotationError.message }, { status: 500 });
    }

    // Récupérer les infos du fichier, projet et workspace pour la notification
    const { data: file } = await supabase
      .from("files")
      .select(`
        id,
        title,
        project_id,
        projects!inner (
          id,
          name,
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

    if (file && file.projects) {
      const projectData = file.projects as unknown as { id: string; name: string; workspace_id: string; workspaces: { id: string; user_id: string; name: string } };
      const workspace = projectData.workspaces;
      const workspaceOwnerId = workspace.user_id;

      // Log activity
      const activityType: ActivityType = parent_id ? "annotation_replied" : "annotation_added";
      await supabase.from("activities").insert({
        workspace_id: workspace.id,
        project_id: projectData.id,
        file_id: file.id,
        type: activityType,
        actor_name: author_name,
        actor_email: null,
        metadata: {
          annotationId: annotation.id,
          annotationComment: comment.substring(0, 100) + (comment.length > 100 ? "..." : ""),
          fileName: file.title,
        },
      });

      // Ne pas notifier si c'est le propriétaire qui ajoute l'annotation
      if (!user || user.id !== workspaceOwnerId) {
        // Créer la notification pour le propriétaire du workspace
        const notificationType = parent_id ? "annotation_reply" : "new_annotation";
        const notificationTitle = parent_id
          ? `${author_name} a répondu`
          : `Nouvelle annotation de ${author_name}`;
        const notificationMessage = parent_id
          ? `Nouvelle réponse sur "${file.title}"`
          : `${author_name} a commenté sur "${file.title}"`;

        const actionUrl = `${process.env.NEXT_PUBLIC_APP_URL || ""}/projects/${projectData.id}/files/${file.id}`;

        // Insérer la notification
        const { data: notification } = await supabase
          .from("notifications")
          .insert({
            workspace_id: workspace.id,
            user_id: workspaceOwnerId,
            type: notificationType,
            title: notificationTitle,
            message: notificationMessage,
            data: {
              authorName: author_name,
              fileName: file.title,
              projectName: projectData.name,
              projectId: projectData.id,
              fileId: file.id,
              annotationId: annotation.id,
              comment,
              actionUrl,
            },
            read: false,
            email_sent: false,
          })
          .select()
          .single();

        // Vérifier les préférences et envoyer l'email si nécessaire
        if (notification) {
          const { data: preferences } = await supabase
            .from("notification_preferences")
            .select("*")
            .eq("user_id", workspaceOwnerId)
            .single();

          let shouldSendEmail = false;
          const digest = preferences?.email_digest || "realtime";

          if (digest === "realtime") {
            if (notificationType === "new_annotation") {
              shouldSendEmail = preferences?.email_on_new_annotation !== false;
            } else if (notificationType === "annotation_reply") {
              shouldSendEmail = preferences?.email_on_reply !== false;
            }
          }

          if (shouldSendEmail) {
            // Récupérer l'email du propriétaire
            const { data: ownerData } = await supabase.auth.admin.getUserById(workspaceOwnerId);
            const ownerEmail = ownerData?.user?.email;

            if (ownerEmail) {
              try {
                await sendNotificationEmail(ownerEmail, notificationType, {
                  title: notificationTitle,
                  message: notificationMessage,
                  authorName: author_name,
                  fileName: file.title,
                  projectName: projectData.name,
                  comment,
                  actionUrl,
                });

                // Marquer comme envoyé
                await supabase
                  .from("notifications")
                  .update({ email_sent: true })
                  .eq("id", notification.id);
              } catch (emailError) {
                console.error("Error sending notification email:", emailError);
              }
            }
          }
        }

        // Send Slack/Discord notifications (async, non-blocking)
        sendIntegrationNotifications(supabase, workspace.id, {
          annotation,
          file: file as unknown as FileType,
          project: projectData as unknown as Project,
          eventType: parent_id ? "annotation_reply" : "new_annotation",
        });
      }

      // Handle @mentions in the comment
      const mentionedUserIds = extractMentionedUserIds(comment);
      const isEveryoneMentioned = containsEveryoneMention(comment);

      if (mentionedUserIds.length > 0 || isEveryoneMentioned) {
        let userIdsToNotify = mentionedUserIds.filter((id) => id !== "everyone");

        // If @everyone is mentioned, get all team members
        if (isEveryoneMentioned) {
          const { data: teamMembers } = await supabase
            .from("team_members")
            .select("user_id")
            .eq("workspace_id", workspace.id)
            .eq("status", "active")
            .not("user_id", "is", null);

          if (teamMembers) {
            const teamMemberIds = teamMembers
              .map((m) => m.user_id)
              .filter((id): id is string => id !== null);
            userIdsToNotify = [...new Set([...userIdsToNotify, ...teamMemberIds, workspaceOwnerId])];
          }
        }

        // Send mention notifications (async, non-blocking)
        sendMentionNotifications(supabase, workspace.id, {
          mentionedUserIds: userIdsToNotify,
          mentionedByName: author_name,
          mentionedByUserId: user?.id,
          annotation,
          file: { id: file.id, title: file.title },
          project: { id: projectData.id, name: projectData.name },
          context: parent_id ? "reply" : "annotation",
        });
      }
    }

    return NextResponse.json({ success: true, annotation });
  } catch (error) {
    console.error("Error in POST annotation:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
