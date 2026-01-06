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
    const { projectId, fileId, clientEmail } = await request.json();

    if (!projectId || !fileId || !clientEmail) {
      return NextResponse.json(
        { success: false, error: "Project ID, File ID et email client requis" },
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

    // Get project with workspace and file info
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

    // Get file info
    const { data: file } = await supabase
      .from("files")
      .select("id, title, type, thumbnail_url")
      .eq("id", fileId)
      .single();

    if (!file) {
      return NextResponse.json(
        { success: false, error: "Fichier non trouve" },
        { status: 404 }
      );
    }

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

    const typeLabels: Record<string, string> = {
      image: "une image",
      video: "une video",
      pdf: "un PDF",
    };

    const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nouveau fichier - ${project.name}</title>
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
    .file-preview {
      background: #1a1a1a;
      border-radius: 12px;
      padding: 20px;
      margin: 20px 0;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .file-icon {
      width: 60px;
      height: 60px;
      background: ${brandColor}20;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .file-info h3 {
      margin: 0;
      color: #ffffff;
      font-size: 16px;
    }
    .file-info span {
      color: #666;
      font-size: 14px;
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
        ? `<img src="${workspace.logo_url}" alt="${workspace.name}" style="width: 48px; height: 48px; border-radius: 12px; margin-bottom: 16px;">`
        : `<div class="logo">${workspace?.name?.charAt(0).toUpperCase()}</div>`
      }
    </div>

    <div class="card">
      <h1>Nouveau fichier a reviewer</h1>
      <p>
        <span class="highlight">${workspace?.name}</span> a ajoute ${typeLabels[file.type] || "un fichier"} sur le projet <span class="highlight">${project.name}</span>.
      </p>

      <div class="file-preview">
        ${file.thumbnail_url
          ? `<img src="${file.thumbnail_url}" alt="${file.title}" style="width: 60px; height: 60px; border-radius: 12px; object-fit: cover;">`
          : `<div class="file-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${brandColor}" stroke-width="2">
                ${file.type === "video"
                  ? '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 9l5 3-5 3V9z"/>'
                  : file.type === "pdf"
                  ? '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/>'
                  : '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><path d="M21 15l-5-5L5 21"/>'
                }
              </svg>
            </div>`
        }
        <div class="file-info">
          <h3>${file.title}</h3>
          <span>${typeLabels[file.type] || file.type}</span>
        </div>
      </div>

      <a href="${shareUrl}" class="btn">Voir le fichier</a>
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
      subject: `Nouveau fichier a reviewer: ${file.title} - ${project.name}`,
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
      file_id: fileId,
      type: "file_uploaded",
      actor_name: user.email || "Utilisateur",
      metadata: {
        action: "client_notified",
        clientEmail,
        fileName: file.title,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Notification envoyee avec succes",
    });
  } catch (error) {
    console.error("Notify new file error:", error);
    return NextResponse.json(
      { success: false, error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
