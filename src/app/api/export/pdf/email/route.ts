import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM_EMAIL = process.env.FROM_EMAIL || "Moqup <notifications@moqup.app>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://moqup.app";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorise" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { projectId, projectName, recipients, pdfBase64, filename } = body;

    // Validate inputs
    if (!projectId || !projectName || !recipients || !pdfBase64 || !filename) {
      return NextResponse.json(
        { error: "Parametres manquants" },
        { status: 400 }
      );
    }

    if (!Array.isArray(recipients) || recipients.length === 0) {
      return NextResponse.json(
        { error: "Au moins un destinataire est requis" },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = recipients.filter(
      (email: string) => !emailRegex.test(email)
    );
    if (invalidEmails.length > 0) {
      return NextResponse.json(
        { error: `Emails invalides: ${invalidEmails.join(", ")}` },
        { status: 400 }
      );
    }

    // Check if Resend is configured
    if (!resend) {
      return NextResponse.json(
        { error: "Service email non configure" },
        { status: 503 }
      );
    }

    // Get user info
    const senderName =
      user.user_metadata?.full_name || user.email?.split("@")[0] || "Moqup";

    // Build email HTML
    const htmlContent = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rapport d'annotations - ${projectName}</title>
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
      background: #ff6600;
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
      color: #ff6600;
      font-weight: 500;
    }
    .attachment-info {
      background: #1a1a1a;
      border-left: 3px solid #ff6600;
      padding: 16px 20px;
      border-radius: 0 8px 8px 0;
      margin: 20px 0;
    }
    .attachment-icon {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: #ff6600;
      font-weight: 500;
    }
    .btn {
      display: inline-block;
      background: #ff6600;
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
      color: #ff6600;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">M</div>
    </div>
    <div class="card">
      <h1>Rapport d'annotations</h1>
      <p>
        <span class="highlight">${senderName}</span> vous a envoye le rapport d'annotations
        pour le projet <span class="highlight">${projectName}</span>.
      </p>
      <div class="attachment-info">
        <div class="attachment-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
          ${filename}
        </div>
        <p style="margin-top: 8px; margin-bottom: 0; font-size: 14px;">
          Le rapport PDF est joint a cet email.
        </p>
      </div>
      <a href="${APP_URL}" class="btn">Voir sur Moqup</a>
    </div>
    <div class="footer">
      <p>
        Cet email a ete envoye via <a href="${APP_URL}">Moqup</a>.<br>
        La plateforme de feedback visuel pour les creatifs.
      </p>
    </div>
  </div>
</body>
</html>
    `;

    // Convert base64 to buffer
    const pdfBuffer = Buffer.from(pdfBase64, "base64");

    // Send email with attachment
    const { error: emailError } = await resend.emails.send({
      from: FROM_EMAIL,
      to: recipients,
      subject: `Rapport d'annotations - ${projectName}`,
      html: htmlContent,
      attachments: [
        {
          filename: filename,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });

    if (emailError) {
      console.error("Resend error:", emailError);
      return NextResponse.json(
        { error: emailError.message || "Erreur lors de l'envoi de l'email" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Email envoye a ${recipients.length} destinataire(s)`,
      recipients,
    });
  } catch (error) {
    console.error("Error sending PDF email:", error);
    return NextResponse.json(
      {
        error: "Erreur lors de l'envoi de l'email",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
