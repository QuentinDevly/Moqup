import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendNotificationEmail } from "@/lib/email";
import type { NotificationType } from "@/types/database";

interface SendNotificationBody {
  workspaceId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  sendEmail?: boolean;
}

// POST - Envoyer une notification (interne)
export async function POST(request: NextRequest) {
  try {
    // Vérifier le header d'autorisation interne
    const authHeader = request.headers.get("x-internal-token");
    const internalToken = process.env.INTERNAL_API_TOKEN;

    // En production, vérifier le token - en dev, permettre les requêtes authentifiées
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Autoriser si token interne valide OU si utilisateur authentifié
    const isAuthorized = (internalToken && authHeader === internalToken) || user;

    if (!isAuthorized) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body: SendNotificationBody = await request.json();
    const { workspaceId, userId, type, title, message, data = {}, sendEmail = true } = body;

    if (!workspaceId || !userId || !type || !title || !message) {
      return NextResponse.json(
        { error: "Champs requis: workspaceId, userId, type, title, message" },
        { status: 400 }
      );
    }

    // Créer la notification dans la base de données
    const { data: notification, error: notifError } = await supabase
      .from("notifications")
      .insert({
        workspace_id: workspaceId,
        user_id: userId,
        type,
        title,
        message,
        data,
        read: false,
        email_sent: false,
      })
      .select()
      .single();

    if (notifError) {
      console.error("Error creating notification:", notifError);
      return NextResponse.json({ error: notifError.message }, { status: 500 });
    }

    // Vérifier les préférences de notification de l'utilisateur
    if (sendEmail) {
      const { data: preferences } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", userId)
        .single();

      // Déterminer si on doit envoyer l'email selon les préférences
      let shouldSendEmail = false;
      const digest = preferences?.email_digest || "realtime";

      if (digest === "realtime") {
        switch (type) {
          case "new_annotation":
            shouldSendEmail = preferences?.email_on_new_annotation !== false;
            break;
          case "annotation_reply":
            shouldSendEmail = preferences?.email_on_reply !== false;
            break;
          case "file_upload":
            shouldSendEmail = preferences?.email_on_file_upload !== false;
            break;
          case "file_approved":
          case "file_rejected":
            shouldSendEmail = preferences?.email_on_status_change !== false;
            break;
          default:
            shouldSendEmail = true;
        }
      }

      if (shouldSendEmail) {
        // Récupérer l'email de l'utilisateur
        const { data: userData } = await supabase.auth.admin.getUserById(userId);
        const userEmail = userData?.user?.email;

        if (userEmail) {
          try {
            await sendNotificationEmail(userEmail, type, {
              title,
              message,
              ...data,
            });

            // Marquer comme envoyé
            await supabase
              .from("notifications")
              .update({ email_sent: true })
              .eq("id", notification.id);
          } catch (emailError) {
            console.error("Error sending notification email:", emailError);
            // Ne pas faire échouer la requête si l'email échoue
          }
        }
      }
    }

    return NextResponse.json({ success: true, notification });
  } catch (error) {
    console.error("Error in POST send notification:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
