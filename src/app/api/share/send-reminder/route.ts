import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://moqup.app";

// Resend (if available)
let resendInstance: any = null;
async function getResend() {
  if (!process.env.RESEND_API_KEY) return null;
  if (!resendInstance) {
    const { Resend } = await import("resend");
    resendInstance = new Resend(process.env.RESEND_API_KEY);
  }
  return resendInstance;
}

export async function POST(request: NextRequest) {
  try {
    const { projectId, clientEmail, message } = await request.json();

    if (!projectId || !clientEmail) {
      return NextResponse.json(
        { success: false, error: "Project ID et email client requis" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Check user is authenticated
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Non autorise" },
        { status: 401 }
      );
    }

    // Get project with workspace info
    const { data: project } = await supabase
      .from("projects")
      .select(`
        id,
        name,
        share_token,
        workspace:workspaces(id, user_id, name, logo_url, brand_color)
      `)
      .eq("id", projectId)
      .single();

    const workspace = Array.isArray(project?.workspace) ? project.workspace[0] : project?.workspace;
    if (!project || !workspace || workspace.user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "Projet non trouve ou non autorise" },
        { status: 403 }
      );
    }

    // Get pending files count
    const { count } = await supabase
      .from("files")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId)
      .eq("status", "review");

    const pendingCount = count || 0;
    const shareUrl = `${APP_URL}/share/${project.share_token}`;
    const brandColor = workspace?.brand_color || "#ff6600";

    // Send email via Resend
    const resend = await getResend();
    if (!resend) {
      return NextResponse.json(
        { success: false, error: "Service email non configure" },
        { status: 500 }
      );
    }

    const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rappel - ${project.name}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background-color: #000000;
      color: #ffffff;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    .header {
      text-align: center;
      margin-bottom: 40px;
    }
    .logo {
      width: 48px;
      height: 48px;
      background: ${brandColor};
      border-radius: 12px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 24px;
      color: #000000;
      margin-bottom: 16px;
    }
    .card {
      background: #111111;
      border: 1px solid #222222;
      border-radius: 16px;
      padding: 32px;
      margin-bottom: 24px;
    }
    h1 {
      font-size: 24px;
      font-weight: 600;
      margin: 0 0 16px 0;
      color: #ffffff;
    }
    p {
      font-size: 16px;
      line-height: 1.6;
      color: #b3b3b3;
      margin: 0 0 16px 0;
    }
    .highlight {
      color: ${brandColor};
      font-weight: 500;
    }
    .pending-badge {
      display: inline-block;
      background: rgba(255, 204, 0, 0.15);
      color: #ffcc00;
      padding: 8px 16px;
      border-radius: 8px;
      font-weight: 600;
      margin: 16px 0;
    }
    .btn {
      display: inline-block;
      background: ${brandColor};
      color: #000000;
      text-decoration: none;
      padding: 14px 28px;
      border-radius: 9999px;
      font-weight: 500;
      font-size: 15px;
      margin-top: 8px;
    }
    .footer {
      text-align: center;
      padding-top: 32px;
      border-top: 1px solid #222222;
      margin-top: 32px;
    }
    .footer p {
      font-size: 13px;
      color: #666666;
    }
    .footer a {
      color: ${brandColor};
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      ${workspace?.logo_url
        ? `<img src="${workspace?.logo_url}" alt="${workspace?.name}" style="width: 48px; height: 48px; border-radius: 12px; margin-bottom: 16px;">`
        : `<div class="logo">${workspace?.name.charAt(0).toUpperCase()}</div>`
      }
    </div>

    <div class="card">
      <h1>Rappel: fichiers en attente</h1>
      <p>
        <span class="highlight">${workspace?.name}</span> vous rappelle que vous avez des fichiers en attente de review sur le projet <span class="highlight">${project.name}</span>.
      </p>

      ${pendingCount > 0 ? `
        <div class="pending-badge">
          ${pendingCount} fichier${pendingCount > 1 ? 's' : ''} en attente de review
        </div>
      ` : ''}

      ${message ? `
        <p style="background: #1a1a1a; border-left: 3px solid ${brandColor}; padding: 16px 20px; border-radius: 0 8px 8px 0; margin: 20px 0;">
          "${message}"
        </p>
      ` : ''}

      <a href="${shareUrl}" class="btn">Acceder au projet</a>
    </div>

    <div class="footer">
      <p>
        Cet email a ete envoye par <a href="${APP_URL}">Moqup</a> pour <a href="#">${workspace?.name}</a>.
      </p>
    </div>
  </div>
</body>
</html>
    `;

    const { error: sendError } = await resend.emails.send({
      from: process.env.FROM_EMAIL || "Moqup <notifications@moqup.app>",
      to: [clientEmail],
      subject: `Rappel: ${pendingCount} fichier${pendingCount > 1 ? 's' : ''} en attente sur ${project.name}`,
      html,
    });

    if (sendError) {
      console.error("Email send error:", sendError);
      return NextResponse.json(
        { success: false, error: "Erreur lors de l'envoi de l'email" },
        { status: 500 }
      );
    }

    // Log activity
    await supabase.from("activities").insert({
      workspace_id: workspace?.id,
      project_id: projectId,
      type: "project_shared",
      actor_name: user.email || "Utilisateur",
      metadata: {
        action: "reminder_sent",
        clientEmail,
        pendingCount,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Rappel envoye avec succes",
    });
  } catch (error) {
    console.error("Send reminder error:", error);
    return NextResponse.json(
      { success: false, error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
