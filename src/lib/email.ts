import { Resend } from "resend";
import type { NotificationType } from "@/types/database";

// Initialize Resend lazily to avoid build errors when API key is not set
let resendInstance: Resend | null = null;

function getResend(): Resend | null {
  if (!process.env.RESEND_API_KEY) {
    return null;
  }
  if (!resendInstance) {
    resendInstance = new Resend(process.env.RESEND_API_KEY);
  }
  return resendInstance;
}

const FROM_EMAIL = process.env.FROM_EMAIL || "Moqup <notifications@moqup.app>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://moqup.app";

// Extended notification types including team and digest
export type ExtendedNotificationType = NotificationType | "team_invitation" | "weekly_digest";

interface EmailData {
  title: string;
  message: string;
  projectName?: string;
  projectId?: string;
  fileId?: string;
  fileName?: string;
  authorName?: string;
  comment?: string;
  annotationId?: string;
  workspaceName?: string;
  actionUrl?: string;
  [key: string]: unknown;
}

// Weekly digest data structure
export interface WeeklyDigestData {
  workspaceName: string;
  periodStart: string;
  periodEnd: string;
  stats: {
    newAnnotations: number;
    annotationsResolved: number;
    filesUploaded: number;
    filesApproved: number;
    filesRejected: number;
    totalViews: number;
    uniqueVisitors: number;
  };
  recentActivity: Array<{
    type: string;
    description: string;
    time: string;
  }>;
  topProjects: Array<{
    name: string;
    views: number;
    annotations: number;
  }>;
}

// Email queue item structure
export interface EmailQueueItem {
  id: string;
  to: string;
  type: ExtendedNotificationType;
  data: EmailData | WeeklyDigestData;
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  createdAt: Date;
  scheduledFor?: Date;
}

// In-memory email queue (in production, use Redis or database)
const emailQueue: EmailQueueItem[] = [];
let isProcessingQueue = false;

// Queue configuration
const QUEUE_CONFIG = {
  maxAttempts: 3,
  retryDelayMs: 5000,
  batchSize: 10,
  processingIntervalMs: 1000,
};

// Templates HTML pour les emails
const emailTemplates = {
  base: (content: string, title: string) => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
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
    .comment-box {
      background: #1a1a1a;
      border-left: 3px solid #ff6600;
      padding: 16px 20px;
      border-radius: 0 8px 8px 0;
      margin: 20px 0;
    }
    .comment-author {
      font-weight: 600;
      color: #ff6600;
      margin-bottom: 8px;
    }
    .comment-text {
      color: #ffffff;
      font-size: 15px;
      line-height: 1.5;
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
    .btn:hover {
      background: #ff8533;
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
    .meta {
      font-size: 13px;
      color: #666666;
      margin-top: 16px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">M</div>
    </div>
    ${content}
    <div class="footer">
      <p>
        Cet email a ete envoye par <a href="${APP_URL}">Moqup</a>.<br>
        <a href="${APP_URL}/settings/notifications">Gerer mes preferences de notification</a>
      </p>
    </div>
  </div>
</body>
</html>
  `,

  new_annotation: (data: EmailData) => `
    <div class="card">
      <h1>Nouvelle annotation</h1>
      <p>
        <span class="highlight">${data.authorName || "Un client"}</span> a ajoute une annotation
        sur le fichier <span class="highlight">${data.fileName || "votre fichier"}</span>
        ${data.projectName ? ` dans le projet <span class="highlight">${data.projectName}</span>` : ""}.
      </p>
      ${data.comment ? `
        <div class="comment-box">
          <div class="comment-author">${data.authorName || "Client"}</div>
          <div class="comment-text">${data.comment}</div>
        </div>
      ` : ""}
      ${data.actionUrl ? `
        <a href="${data.actionUrl}" class="btn">Voir l'annotation</a>
      ` : ""}
    </div>
  `,

  annotation_reply: (data: EmailData) => `
    <div class="card">
      <h1>Nouvelle reponse</h1>
      <p>
        <span class="highlight">${data.authorName || "Quelqu'un"}</span> a repondu a une annotation
        sur le fichier <span class="highlight">${data.fileName || "votre fichier"}</span>
        ${data.projectName ? ` dans le projet <span class="highlight">${data.projectName}</span>` : ""}.
      </p>
      ${data.comment ? `
        <div class="comment-box">
          <div class="comment-author">${data.authorName || "Utilisateur"}</div>
          <div class="comment-text">${data.comment}</div>
        </div>
      ` : ""}
      ${data.actionUrl ? `
        <a href="${data.actionUrl}" class="btn">Voir la conversation</a>
      ` : ""}
    </div>
  `,

  file_upload: (data: EmailData) => `
    <div class="card">
      <h1>Nouveau fichier uploade</h1>
      <p>
        Un nouveau fichier <span class="highlight">${data.fileName || "fichier"}</span> a ete ajoute
        ${data.projectName ? `au projet <span class="highlight">${data.projectName}</span>` : "a votre projet"}.
      </p>
      ${data.actionUrl ? `
        <a href="${data.actionUrl}" class="btn">Voir le fichier</a>
      ` : ""}
    </div>
  `,

  file_approved: (data: EmailData) => `
    <div class="card">
      <h1>Fichier approuve</h1>
      <p>
        Le fichier <span class="highlight">${data.fileName || "votre fichier"}</span> a ete approuve
        ${data.projectName ? `dans le projet <span class="highlight">${data.projectName}</span>` : ""}.
      </p>
      <p style="color: #00d26a; font-weight: 500;">Le client a valide ce fichier !</p>
      ${data.actionUrl ? `
        <a href="${data.actionUrl}" class="btn">Voir le fichier</a>
      ` : ""}
    </div>
  `,

  file_rejected: (data: EmailData) => `
    <div class="card">
      <h1>Fichier rejete</h1>
      <p>
        Le fichier <span class="highlight">${data.fileName || "votre fichier"}</span> a ete rejete
        ${data.projectName ? `dans le projet <span class="highlight">${data.projectName}</span>` : ""}.
      </p>
      ${data.comment ? `
        <div class="comment-box">
          <div class="comment-author">Raison du rejet</div>
          <div class="comment-text">${data.comment}</div>
        </div>
      ` : ""}
      ${data.actionUrl ? `
        <a href="${data.actionUrl}" class="btn">Voir le fichier</a>
      ` : ""}
    </div>
  `,

  mention: (data: EmailData) => `
    <div class="card">
      <h1>Vous avez ete mentionne</h1>
      <p>
        <span class="highlight">${data.authorName || "Quelqu'un"}</span> vous a mentionne dans une annotation
        ${data.projectName ? `sur le projet <span class="highlight">${data.projectName}</span>` : ""}.
      </p>
      ${data.comment ? `
        <div class="comment-box">
          <div class="comment-author">${data.authorName || "Utilisateur"}</div>
          <div class="comment-text">${data.comment}</div>
        </div>
      ` : ""}
      ${data.actionUrl ? `
        <a href="${data.actionUrl}" class="btn">Voir la mention</a>
      ` : ""}
    </div>
  `,

  team_invitation: (data: EmailData) => `
    <div class="card">
      <h1>Invitation a rejoindre ${data.workspaceName || "un workspace"}</h1>
      <p>
        <span class="highlight">${data.authorName || "Un membre"}</span> vous invite a rejoindre
        l'espace de travail <span class="highlight">${data.workspaceName || "Moqup"}</span>
        en tant que <span class="highlight">${data.role || "membre"}</span>.
      </p>
      ${data.comment ? `
        <div class="comment-box">
          <div class="comment-author">Message de ${data.authorName || "l'invite"}</div>
          <div class="comment-text">${data.comment}</div>
        </div>
      ` : ""}
      ${data.actionUrl ? `
        <a href="${data.actionUrl}" class="btn">Accepter l'invitation</a>
      ` : ""}
      <p class="meta">Ce lien est valide pendant 7 jours.</p>
    </div>
  `,

  weekly_digest: (data: WeeklyDigestData) => `
    <div class="card">
      <h1>Resume hebdomadaire</h1>
      <p>Voici l'activite de votre workspace <span class="highlight">${data.workspaceName}</span> du ${data.periodStart} au ${data.periodEnd}.</p>

      <div style="margin: 24px 0;">
        <h2 style="font-size: 18px; margin-bottom: 16px; color: #ffffff;">Statistiques</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 12px; background: #1a1a1a; border-radius: 8px 0 0 0;">
              <div style="font-size: 24px; font-weight: bold; color: #ff6600;">${data.stats.newAnnotations}</div>
              <div style="font-size: 13px; color: #888;">Nouvelles annotations</div>
            </td>
            <td style="padding: 12px; background: #1a1a1a;">
              <div style="font-size: 24px; font-weight: bold; color: #00d26a;">${data.stats.annotationsResolved}</div>
              <div style="font-size: 13px; color: #888;">Resolues</div>
            </td>
            <td style="padding: 12px; background: #1a1a1a; border-radius: 0 8px 0 0;">
              <div style="font-size: 24px; font-weight: bold; color: #3b82f6;">${data.stats.filesUploaded}</div>
              <div style="font-size: 13px; color: #888;">Fichiers uploades</div>
            </td>
          </tr>
          <tr>
            <td style="padding: 12px; background: #1a1a1a; border-radius: 0 0 0 8px;">
              <div style="font-size: 24px; font-weight: bold; color: #00d26a;">${data.stats.filesApproved}</div>
              <div style="font-size: 13px; color: #888;">Fichiers approuves</div>
            </td>
            <td style="padding: 12px; background: #1a1a1a;">
              <div style="font-size: 24px; font-weight: bold; color: #ef4444;">${data.stats.filesRejected}</div>
              <div style="font-size: 13px; color: #888;">Fichiers rejetes</div>
            </td>
            <td style="padding: 12px; background: #1a1a1a; border-radius: 0 0 8px 0;">
              <div style="font-size: 24px; font-weight: bold; color: #a855f7;">${data.stats.totalViews}</div>
              <div style="font-size: 13px; color: #888;">Vues totales</div>
            </td>
          </tr>
        </table>
      </div>

      ${data.topProjects && data.topProjects.length > 0 ? `
        <div style="margin: 24px 0;">
          <h2 style="font-size: 18px; margin-bottom: 16px; color: #ffffff;">Projets les plus actifs</h2>
          <div style="background: #1a1a1a; border-radius: 8px; overflow: hidden;">
            ${data.topProjects.map((project, index) => `
              <div style="padding: 12px 16px; border-bottom: ${index < data.topProjects.length - 1 ? '1px solid #333' : 'none'}; display: flex; justify-content: space-between; align-items: center;">
                <span style="color: #ffffff; font-weight: 500;">${project.name}</span>
                <span style="color: #888; font-size: 13px;">${project.views} vues - ${project.annotations} annotations</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${data.recentActivity && data.recentActivity.length > 0 ? `
        <div style="margin: 24px 0;">
          <h2 style="font-size: 18px; margin-bottom: 16px; color: #ffffff;">Activite recente</h2>
          <div style="background: #1a1a1a; border-radius: 8px; overflow: hidden;">
            ${data.recentActivity.slice(0, 5).map((activity, index) => `
              <div style="padding: 12px 16px; border-bottom: ${index < Math.min(data.recentActivity.length, 5) - 1 ? '1px solid #333' : 'none'};">
                <div style="color: #ffffff; font-size: 14px;">${activity.description}</div>
                <div style="color: #666; font-size: 12px; margin-top: 4px;">${activity.time}</div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <a href="${APP_URL}" class="btn">Voir le dashboard</a>
    </div>
  `,
};

// Sujets des emails par type
const emailSubjects: Record<ExtendedNotificationType, (data: EmailData | WeeklyDigestData) => string> = {
  new_annotation: (data) => `Nouvelle annotation sur ${(data as EmailData).fileName || "votre fichier"} - Moqup`,
  annotation_reply: (data) => `Nouvelle reponse sur ${(data as EmailData).fileName || "votre fichier"} - Moqup`,
  file_upload: (data) => `Nouveau fichier: ${(data as EmailData).fileName || "fichier"} - Moqup`,
  file_approved: (data) => `Fichier approuve: ${(data as EmailData).fileName || "votre fichier"} - Moqup`,
  file_rejected: (data) => `Fichier rejete: ${(data as EmailData).fileName || "votre fichier"} - Moqup`,
  mention: (data) => `${(data as EmailData).authorName || "Quelqu'un"} vous a mentionne - Moqup`,
  team_invitation: (data) => `Invitation a rejoindre ${(data as EmailData).workspaceName || "un workspace"} - Moqup`,
  weekly_digest: (data) => `Resume hebdomadaire de ${(data as WeeklyDigestData).workspaceName || "votre workspace"} - Moqup`,
};

// Core email sending function (internal use)
async function sendEmailDirect(
  to: string,
  type: ExtendedNotificationType,
  data: EmailData | WeeklyDigestData
): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = getResend();
    if (!resend) {
      console.warn("RESEND_API_KEY non configuree, email non envoye");
      return { success: false, error: "RESEND_API_KEY non configuree" };
    }

    // Get the appropriate template function
    const templateFn = emailTemplates[type as keyof typeof emailTemplates];
    if (!templateFn) {
      console.error(`Template non trouve pour le type: ${type}`);
      return { success: false, error: `Template non trouve pour le type: ${type}` };
    }

    // Generate content based on type
    let content: string;
    if (type === "weekly_digest") {
      content = (templateFn as (data: WeeklyDigestData) => string)(data as WeeklyDigestData);
    } else {
      content = (templateFn as (data: EmailData) => string)(data as EmailData);
    }

    const subject = emailSubjects[type](data);
    const html = emailTemplates.base(content, subject);

    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error("Erreur Resend:", error);
      return { success: false, error: error.message };
    }

    console.log(`Email envoye avec succes a ${to} (type: ${type})`);
    return { success: true };
  } catch (error) {
    console.error("Erreur lors de l'envoi de l'email:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erreur inconnue"
    };
  }
}

// Public function for sending notification emails (supports queue)
export async function sendNotificationEmail(
  to: string,
  type: NotificationType,
  data: EmailData
): Promise<{ success: boolean; error?: string }> {
  return sendEmailDirect(to, type, data);
}

// Send extended notification email (including team_invitation and weekly_digest)
export async function sendExtendedNotificationEmail(
  to: string,
  type: ExtendedNotificationType,
  data: EmailData | WeeklyDigestData
): Promise<{ success: boolean; error?: string }> {
  return sendEmailDirect(to, type, data);
}

// Generate unique ID for queue items
function generateQueueId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

// Add email to queue
export function queueEmail(
  to: string,
  type: ExtendedNotificationType,
  data: EmailData | WeeklyDigestData,
  scheduledFor?: Date
): string {
  const id = generateQueueId();
  emailQueue.push({
    id,
    to,
    type,
    data,
    attempts: 0,
    maxAttempts: QUEUE_CONFIG.maxAttempts,
    createdAt: new Date(),
    scheduledFor,
  });

  // Start processing if not already running
  if (!isProcessingQueue) {
    processEmailQueue();
  }

  return id;
}

// Process a single email from queue with retry logic
async function processQueueItem(item: EmailQueueItem): Promise<boolean> {
  // Check if scheduled for later
  if (item.scheduledFor && item.scheduledFor > new Date()) {
    return false; // Not ready yet
  }

  item.attempts++;

  try {
    const result = await sendEmailDirect(item.to, item.type, item.data);

    if (result.success) {
      // Remove from queue on success
      const index = emailQueue.findIndex(i => i.id === item.id);
      if (index !== -1) {
        emailQueue.splice(index, 1);
      }
      return true;
    } else {
      item.lastError = result.error;

      if (item.attempts >= item.maxAttempts) {
        // Max retries reached, remove from queue
        console.error(`Email failed after ${item.attempts} attempts:`, item.lastError);
        const index = emailQueue.findIndex(i => i.id === item.id);
        if (index !== -1) {
          emailQueue.splice(index, 1);
        }
      }
      return false;
    }
  } catch (error) {
    item.lastError = error instanceof Error ? error.message : "Unknown error";

    if (item.attempts >= item.maxAttempts) {
      const index = emailQueue.findIndex(i => i.id === item.id);
      if (index !== -1) {
        emailQueue.splice(index, 1);
      }
    }
    return false;
  }
}

// Process the email queue
async function processEmailQueue(): Promise<void> {
  if (isProcessingQueue || emailQueue.length === 0) {
    return;
  }

  isProcessingQueue = true;

  try {
    // Process items in batches
    const itemsToProcess = emailQueue
      .filter(item => !item.scheduledFor || item.scheduledFor <= new Date())
      .slice(0, QUEUE_CONFIG.batchSize);

    for (const item of itemsToProcess) {
      await processQueueItem(item);
      // Small delay between emails to avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  } finally {
    isProcessingQueue = false;

    // Continue processing if there are more items
    if (emailQueue.length > 0) {
      setTimeout(() => processEmailQueue(), QUEUE_CONFIG.processingIntervalMs);
    }
  }
}

// Get queue status (for monitoring)
export function getEmailQueueStatus(): {
  queueLength: number;
  isProcessing: boolean;
  pendingItems: Array<{ id: string; type: string; attempts: number }>;
} {
  return {
    queueLength: emailQueue.length,
    isProcessing: isProcessingQueue,
    pendingItems: emailQueue.map(item => ({
      id: item.id,
      type: item.type,
      attempts: item.attempts,
    })),
  };
}

// Clear the queue (for testing/admin)
export function clearEmailQueue(): void {
  emailQueue.length = 0;
}

// Fonction pour envoyer une invitation par email
export async function sendInvitationEmail(params: {
  to: string;
  inviterName: string;
  workspaceName: string;
  role: string;
  inviteUrl: string;
  message?: string;
}): Promise<{ success: boolean; error?: string }> {
  const { to, inviterName, workspaceName, role, inviteUrl, message } = params;

  try {
    const resend = getResend();
    if (!resend) {
      console.warn("RESEND_API_KEY non configurée, email non envoyé");
      return { success: false, error: "RESEND_API_KEY non configurée" };
    }

    const roleLabels: Record<string, string> = {
      owner: "Proprietaire",
      admin: "Administrateur",
      editor: "Editeur",
      viewer: "Lecteur",
    };

    const content = `
      <div class="card">
        <h1>Invitation a rejoindre ${workspaceName}</h1>
        <p>
          <span class="highlight">${inviterName}</span> vous invite a rejoindre
          l'espace <span class="highlight">${workspaceName}</span> en tant que
          <span class="highlight">${roleLabels[role] || role}</span>.
        </p>
        ${message ? `
          <div class="comment-box">
            <div class="comment-author">Message de ${inviterName}</div>
            <div class="comment-text">${message}</div>
          </div>
        ` : ""}
        <a href="${inviteUrl}" class="btn">Accepter l'invitation</a>
        <p class="meta">Ce lien est valide pendant 7 jours.</p>
      </div>
    `;

    const subject = `${inviterName} vous invite a rejoindre ${workspaceName} - Moqup`;
    const html = emailTemplates.base(content, subject);

    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error("Erreur Resend:", error);
      return { success: false, error: error.message };
    }

    console.log(`Email d'invitation envoyé avec succès à ${to}`);
    return { success: true };
  } catch (error) {
    console.error("Erreur lors de l'envoi de l'email d'invitation:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erreur inconnue"
    };
  }
}

// Fonction utilitaire pour créer une notification et envoyer l'email
export async function createNotificationWithEmail(
  supabase: ReturnType<typeof import("@/lib/supabase/server").createClient> extends Promise<infer T> ? T : never,
  params: {
    workspaceId: string;
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    data?: Record<string, unknown>;
  }
): Promise<{ success: boolean; notification?: unknown; error?: string }> {
  const { workspaceId, userId, type, title, message, data = {} } = params;

  try {
    // Créer la notification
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
      return { success: false, error: notifError.message };
    }

    // Vérifier les préférences
    const { data: preferences } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", userId)
      .single();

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
        const emailResult = await sendNotificationEmail(userEmail, type, {
          title,
          message,
          ...data,
        } as EmailData);

        if (emailResult.success) {
          await supabase
            .from("notifications")
            .update({ email_sent: true })
            .eq("id", notification.id);
        }
      }
    }

    return { success: true, notification };
  } catch (error) {
    console.error("Erreur createNotificationWithEmail:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erreur inconnue"
    };
  }
}

// Send weekly digest email
export async function sendWeeklyDigestEmail(
  to: string,
  data: WeeklyDigestData
): Promise<{ success: boolean; error?: string }> {
  return sendExtendedNotificationEmail(to, "weekly_digest", data);
}

// Notify multiple recipients for an annotation (project owner + collaborators)
export async function notifyAnnotationRecipients(
  supabase: ReturnType<typeof import("@/lib/supabase/server").createClient> extends Promise<infer T> ? T : never,
  params: {
    workspaceId: string;
    projectId: string;
    fileId: string;
    fileName: string;
    projectName: string;
    annotationId: string;
    authorName: string;
    authorUserId?: string;
    comment: string;
    isReply?: boolean;
    parentAnnotationAuthorId?: string;
  }
): Promise<{ success: boolean; notified: number }> {
  const {
    workspaceId,
    projectId,
    fileId,
    fileName,
    projectName,
    annotationId,
    authorName,
    authorUserId,
    comment,
    isReply = false,
    parentAnnotationAuthorId,
  } = params;

  let notifiedCount = 0;
  const notificationType = isReply ? "annotation_reply" : "new_annotation";
  const actionUrl = `${APP_URL}/projects/${projectId}/files/${fileId}`;

  try {
    // Get workspace owner
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("user_id")
      .eq("id", workspaceId)
      .single();

    if (!workspace) return { success: false, notified: 0 };

    // Collect all users to notify
    const usersToNotify: Set<string> = new Set();

    // Add workspace owner (unless they are the author)
    if (workspace.user_id !== authorUserId) {
      usersToNotify.add(workspace.user_id);
    }

    // Add team members with active status
    const { data: teamMembers } = await supabase
      .from("team_members")
      .select("user_id")
      .eq("workspace_id", workspaceId)
      .eq("status", "active")
      .not("user_id", "is", null);

    if (teamMembers) {
      teamMembers.forEach(member => {
        if (member.user_id && member.user_id !== authorUserId) {
          usersToNotify.add(member.user_id);
        }
      });
    }

    // For replies, also notify the parent annotation author
    if (isReply && parentAnnotationAuthorId && parentAnnotationAuthorId !== authorUserId) {
      usersToNotify.add(parentAnnotationAuthorId);
    }

    // Notify each user based on their preferences
    for (const userId of Array.from(usersToNotify)) {
      const result = await createNotificationWithEmail(supabase, {
        workspaceId,
        userId,
        type: notificationType,
        title: isReply ? `${authorName} a repondu` : `Nouvelle annotation de ${authorName}`,
        message: isReply
          ? `Nouvelle reponse sur "${fileName}"`
          : `${authorName} a commente sur "${fileName}"`,
        data: {
          authorName,
          fileName,
          projectName,
          projectId,
          fileId,
          annotationId,
          comment,
          actionUrl,
        },
      });

      if (result.success) notifiedCount++;
    }

    return { success: true, notified: notifiedCount };
  } catch (error) {
    console.error("Error in notifyAnnotationRecipients:", error);
    return { success: false, notified: notifiedCount };
  }
}

// Notify collaborators when file status changes
export async function notifyFileStatusChange(
  supabase: ReturnType<typeof import("@/lib/supabase/server").createClient> extends Promise<infer T> ? T : never,
  params: {
    workspaceId: string;
    projectId: string;
    fileId: string;
    fileName: string;
    projectName: string;
    newStatus: "approved" | "rejected";
    changedByUserId?: string;
    reason?: string;
  }
): Promise<{ success: boolean; notified: number }> {
  const {
    workspaceId,
    projectId,
    fileId,
    fileName,
    projectName,
    newStatus,
    changedByUserId,
    reason,
  } = params;

  let notifiedCount = 0;
  const notificationType = newStatus === "approved" ? "file_approved" : "file_rejected";
  const actionUrl = `${APP_URL}/projects/${projectId}/files/${fileId}`;

  try {
    // Get workspace owner
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("user_id")
      .eq("id", workspaceId)
      .single();

    if (!workspace) return { success: false, notified: 0 };

    // Collect all users to notify
    const usersToNotify: Set<string> = new Set();

    // Add workspace owner
    if (workspace.user_id !== changedByUserId) {
      usersToNotify.add(workspace.user_id);
    }

    // Add team members
    const { data: teamMembers } = await supabase
      .from("team_members")
      .select("user_id")
      .eq("workspace_id", workspaceId)
      .eq("status", "active")
      .not("user_id", "is", null);

    if (teamMembers) {
      teamMembers.forEach(member => {
        if (member.user_id && member.user_id !== changedByUserId) {
          usersToNotify.add(member.user_id);
        }
      });
    }

    // Notify each user
    for (const userId of Array.from(usersToNotify)) {
      const result = await createNotificationWithEmail(supabase, {
        workspaceId,
        userId,
        type: notificationType,
        title: newStatus === "approved" ? "Fichier approuve" : "Fichier rejete",
        message: newStatus === "approved"
          ? `"${fileName}" a ete valide`
          : `"${fileName}" necessite des modifications`,
        data: {
          fileName,
          projectName,
          projectId,
          fileId,
          comment: reason,
          actionUrl,
        },
      });

      if (result.success) notifiedCount++;
    }

    return { success: true, notified: notifiedCount };
  } catch (error) {
    console.error("Error in notifyFileStatusChange:", error);
    return { success: false, notified: notifiedCount };
  }
}
