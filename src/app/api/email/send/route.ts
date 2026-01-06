import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  sendNotificationEmail,
  sendExtendedNotificationEmail,
  queueEmail,
  getEmailQueueStatus,
  type ExtendedNotificationType,
} from "@/lib/email";
import type { NotificationType } from "@/types/database";

interface SendEmailBody {
  to: string;
  type: ExtendedNotificationType;
  data: Record<string, unknown>;
  useQueue?: boolean;
  scheduledFor?: string;
}

// POST - Send an email directly or add to queue
export async function POST(request: NextRequest) {
  try {
    // Verify authorization
    const authHeader = request.headers.get("x-internal-token");
    const internalToken = process.env.INTERNAL_API_TOKEN;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Allow if internal token matches OR user is authenticated
    const isAuthorized = (internalToken && authHeader === internalToken) || user;

    if (!isAuthorized) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const body: SendEmailBody = await request.json();
    const { to, type, data, useQueue = false, scheduledFor } = body;

    if (!to || !type) {
      return NextResponse.json(
        { error: "Champs requis: to, type" },
        { status: 400 }
      );
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return NextResponse.json(
        { error: "Format d'email invalide" },
        { status: 400 }
      );
    }

    // Validate notification type
    const validTypes: ExtendedNotificationType[] = [
      "new_annotation",
      "annotation_reply",
      "file_upload",
      "file_approved",
      "file_rejected",
      "mention",
      "team_invitation",
      "weekly_digest",
    ];

    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: `Type invalide. Types valides: ${validTypes.join(", ")}` },
        { status: 400 }
      );
    }

    // Use queue or send directly
    if (useQueue) {
      const queueId = queueEmail(
        to,
        type,
        {
          title: (data.title as string) || "",
          message: (data.message as string) || "",
          ...data,
        },
        scheduledFor ? new Date(scheduledFor) : undefined
      );

      return NextResponse.json({
        success: true,
        queued: true,
        queueId,
        message: "Email ajoute a la file d'attente",
      });
    }

    // Send directly
    let result;
    if (type === "team_invitation" || type === "weekly_digest") {
      result = await sendExtendedNotificationEmail(to, type, {
        title: (data.title as string) || "",
        message: (data.message as string) || "",
        ...data,
      });
    } else {
      result = await sendNotificationEmail(to, type as NotificationType, {
        title: (data.title as string) || "",
        message: (data.message as string) || "",
        ...data,
      });
    }

    if (result.success) {
      return NextResponse.json({ success: true, message: "Email envoye" });
    } else {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in POST send email:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// GET - Get email queue status
export async function GET(request: NextRequest) {
  try {
    // Verify authorization
    const authHeader = request.headers.get("x-internal-token");
    const internalToken = process.env.INTERNAL_API_TOKEN;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const isAuthorized = (internalToken && authHeader === internalToken) || user;

    if (!isAuthorized) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const status = getEmailQueueStatus();
    return NextResponse.json({ success: true, ...status });
  } catch (error) {
    console.error("Error in GET email queue status:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
