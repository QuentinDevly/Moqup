import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendWeeklyDigestEmail, type WeeklyDigestData } from "@/lib/email";

// Helper to format date for display
function formatDate(date: Date): string {
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Helper to format activity time
function formatActivityTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) return `Il y a ${diffDays} jours`;
  return formatDate(date);
}

// Map activity types to descriptions
function getActivityDescription(activity: {
  type: string;
  actor_name: string;
  metadata: Record<string, unknown>;
  project?: { name: string };
}): string {
  const { type, actor_name, metadata, project } = activity;
  const projectName = project?.name || (metadata?.projectName as string) || "un projet";
  const fileName = (metadata?.fileName as string) || "un fichier";

  switch (type) {
    case "project_created":
      return `${actor_name} a cree le projet "${projectName}"`;
    case "file_uploaded":
      return `${actor_name} a uploade "${fileName}" dans "${projectName}"`;
    case "file_deleted":
      return `${actor_name} a supprime "${fileName}" de "${projectName}"`;
    case "annotation_added":
      return `${actor_name} a ajoute une annotation sur "${fileName}"`;
    case "annotation_replied":
      return `${actor_name} a repondu a une annotation sur "${fileName}"`;
    case "annotation_status_changed":
      return `Statut d'annotation modifie sur "${fileName}"`;
    case "project_shared":
      return `"${projectName}" a ete partage`;
    case "client_viewed":
      return `Un client a consulte "${projectName}"`;
    default:
      return `Activite dans "${projectName}"`;
  }
}

// Generate weekly digest data for a workspace
async function generateDigestData(
  supabase: Awaited<ReturnType<typeof createClient>>,
  workspaceId: string,
  workspaceName: string
): Promise<WeeklyDigestData> {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // Get annotations stats
  const { data: newAnnotations } = await supabase
    .from("annotations")
    .select("id, file_id, files!inner(project_id, projects!inner(workspace_id))")
    .gte("created_at", weekAgo.toISOString());

  const workspaceAnnotations = newAnnotations?.filter(
    (a) => (a.files as unknown as { projects: { workspace_id: string } })?.projects?.workspace_id === workspaceId
  ) || [];

  // Count resolved annotations
  const { data: resolvedAnnotations } = await supabase
    .from("annotations")
    .select("id, resolved, file_id, files!inner(project_id, projects!inner(workspace_id))")
    .eq("resolved", true)
    .gte("created_at", weekAgo.toISOString());

  const workspaceResolved = resolvedAnnotations?.filter(
    (a) => (a.files as unknown as { projects: { workspace_id: string } })?.projects?.workspace_id === workspaceId
  ) || [];

  // Get files stats
  const { data: uploadedFiles } = await supabase
    .from("files")
    .select("id, status, project_id, projects!inner(workspace_id)")
    .eq("projects.workspace_id", workspaceId)
    .gte("created_at", weekAgo.toISOString());

  const filesUploaded = uploadedFiles?.length || 0;
  const filesApproved = uploadedFiles?.filter((f) => f.status === "approved").length || 0;
  const filesRejected = uploadedFiles?.filter((f) => f.status === "rejected").length || 0;

  // Get page views stats
  const { data: pageViews } = await supabase
    .from("page_views")
    .select("id, viewer_ip_hash")
    .eq("workspace_id", workspaceId)
    .gte("created_at", weekAgo.toISOString());

  const totalViews = pageViews?.length || 0;
  const uniqueVisitors = new Set(pageViews?.map((v) => v.viewer_ip_hash)).size;

  // Get top projects
  const { data: projectViews } = await supabase
    .from("page_views")
    .select("project_id, projects!inner(name)")
    .eq("workspace_id", workspaceId)
    .gte("created_at", weekAgo.toISOString());

  const projectViewCounts: Record<string, { name: string; views: number; annotations: number }> = {};
  projectViews?.forEach((pv) => {
    const projectId = pv.project_id;
    const projectName = (pv.projects as unknown as { name: string })?.name || "Projet";
    if (!projectViewCounts[projectId]) {
      projectViewCounts[projectId] = { name: projectName, views: 0, annotations: 0 };
    }
    projectViewCounts[projectId].views++;
  });

  // Add annotation counts to projects
  workspaceAnnotations.forEach((a) => {
    const projectId = (a.files as unknown as { project_id: string })?.project_id;
    if (projectId && projectViewCounts[projectId]) {
      projectViewCounts[projectId].annotations++;
    }
  });

  const topProjects = Object.values(projectViewCounts)
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  // Get recent activities
  const { data: activities } = await supabase
    .from("activities")
    .select("type, actor_name, metadata, created_at, project:projects(name)")
    .eq("workspace_id", workspaceId)
    .gte("created_at", weekAgo.toISOString())
    .order("created_at", { ascending: false })
    .limit(10);

  const recentActivity = (activities || []).map((activity) => ({
    type: activity.type,
    description: getActivityDescription({
      type: activity.type,
      actor_name: activity.actor_name,
      metadata: activity.metadata as Record<string, unknown>,
      project: (Array.isArray(activity.project) ? activity.project[0] : activity.project) as { name: string } | undefined,
    }),
    time: formatActivityTime(activity.created_at),
  }));

  return {
    workspaceName,
    periodStart: formatDate(weekAgo),
    periodEnd: formatDate(now),
    stats: {
      newAnnotations: workspaceAnnotations.length,
      annotationsResolved: workspaceResolved.length,
      filesUploaded,
      filesApproved,
      filesRejected,
      totalViews,
      uniqueVisitors,
    },
    recentActivity,
    topProjects,
  };
}

// POST - Send weekly digest emails (called by cron job)
export async function POST(request: NextRequest) {
  try {
    // Verify internal token for cron jobs
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    const supabase = await createClient();

    // Get all users who have weekly digest enabled
    const { data: weeklyUsers, error: prefsError } = await supabase
      .from("notification_preferences")
      .select("user_id")
      .eq("email_digest", "weekly");

    if (prefsError) {
      console.error("Error fetching weekly digest users:", prefsError);
      return NextResponse.json({ error: prefsError.message }, { status: 500 });
    }

    if (!weeklyUsers || weeklyUsers.length === 0) {
      return NextResponse.json({ success: true, sent: 0, message: "No users with weekly digest enabled" });
    }

    let sentCount = 0;
    const errors: string[] = [];

    for (const { user_id } of weeklyUsers) {
      try {
        // Get user's email
        const { data: userData, error: userError } = await supabase.auth.admin.getUserById(user_id);

        if (userError || !userData.user?.email) {
          console.error(`Could not get email for user ${user_id}:`, userError);
          continue;
        }

        // Get user's workspace (owner)
        const { data: ownWorkspace } = await supabase
          .from("workspaces")
          .select("id, name")
          .eq("user_id", user_id)
          .single();

        // Or workspace they're a member of
        let workspaceId: string | null = null;
        let workspaceName: string | null = null;

        if (ownWorkspace) {
          workspaceId = ownWorkspace.id;
          workspaceName = ownWorkspace.name;
        } else {
          const { data: membership } = await supabase
            .from("team_members")
            .select("workspace_id, workspaces!inner(name)")
            .eq("user_id", user_id)
            .eq("status", "active")
            .single();

          if (membership) {
            workspaceId = membership.workspace_id;
            workspaceName = (membership.workspaces as unknown as { name: string })?.name || "Workspace";
          }
        }

        if (!workspaceId || !workspaceName) {
          console.log(`No workspace found for user ${user_id}`);
          continue;
        }

        // Generate digest data
        const digestData = await generateDigestData(supabase, workspaceId, workspaceName);

        // Only send if there was activity
        const hasActivity =
          digestData.stats.newAnnotations > 0 ||
          digestData.stats.filesUploaded > 0 ||
          digestData.stats.totalViews > 0;

        if (!hasActivity) {
          console.log(`No activity for workspace ${workspaceId}, skipping digest`);
          continue;
        }

        // Send the digest email
        const result = await sendWeeklyDigestEmail(userData.user.email, digestData);

        if (result.success) {
          sentCount++;
          console.log(`Weekly digest sent to ${userData.user.email}`);
        } else {
          errors.push(`Failed to send to ${userData.user.email}: ${result.error}`);
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : "Unknown error";
        errors.push(`Error processing user ${user_id}: ${errorMsg}`);
      }
    }

    return NextResponse.json({
      success: true,
      sent: sentCount,
      total: weeklyUsers.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Error in weekly digest:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// GET - Preview digest for current user (for testing)
export async function GET() {
  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorise" }, { status: 401 });
    }

    // Get user's workspace
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id, name")
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      return NextResponse.json({ error: "Workspace non trouve" }, { status: 404 });
    }

    // Generate digest data
    const digestData = await generateDigestData(supabase, workspace.id, workspace.name);

    return NextResponse.json({
      success: true,
      preview: digestData,
    });
  } catch (error) {
    console.error("Error in digest preview:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
