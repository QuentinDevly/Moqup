import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import { ActivityFeedCompact } from "@/components/ActivityFeed";
import { StatCard } from "@/components/charts";
import type { ActivityWithProject, TeamRole, Workspace } from "@/types/database";
import { canEditProject } from "@/lib/permissions";
import { getOverviewStats } from "@/lib/analytics";

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get user's workspace (owned or member)
  let workspace: Workspace | null = null;
  let userRole: TeamRole = "viewer";

  // First check if user owns a workspace
  const { data: ownWorkspace } = await supabase
    .from("workspaces")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (ownWorkspace) {
    workspace = ownWorkspace;
    userRole = "owner";
  } else {
    // Check if user is a team member
    const { data: membership } = await supabase
      .from("team_members")
      .select(`
        role,
        workspace:workspaces(*)
      `)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (membership?.workspace) {
      workspace = membership.workspace as unknown as Workspace;
      userRole = membership.role as TeamRole;
    }
  }

  // Create default workspace if user doesn't have one
  if (!workspace) {
    const userName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Mon';
    const { data: newWorkspace, error } = await supabase
      .from("workspaces")
      .insert({
        user_id: user.id,
        name: `Espace de ${userName}`,
      })
      .select()
      .single();

    if (error || !newWorkspace) {
      console.error("Failed to create workspace:", error);
      // Show error page instead of redirect loop
      throw new Error(`Impossible de créer un workspace. Veuillez réessayer.`);
    }

    workspace = newWorkspace;
    userRole = "owner";
  }

  const canEdit = canEditProject(userRole);

  // At this point workspace is guaranteed to exist due to the redirect above
  const workspaceId = workspace!.id;

  const { data: projects } = await supabase
    .from("projects")
    .select("*, files(count)")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  // Get recent activities across all projects
  const { data: recentActivities } = await supabase
    .from("activities")
    .select(`
      *,
      project:projects(name)
    `)
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(10);

  // Transform activities for the feed component
  const activitiesWithProject: ActivityWithProject[] = (recentActivities || []).map(activity => ({
    ...activity,
    project: activity.project ? { name: (activity.project as { name: string }).name } : undefined
  }));

  // Get analytics overview for owners/admins
  let analyticsOverview = null;
  let analyticsTrends = null;
  if (userRole === "owner" || userRole === "admin") {
    const stats = await getOverviewStats(workspaceId, "7d");
    analyticsOverview = stats.overview;
    analyticsTrends = stats.trends;
  }

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Analytics Stats Widget */}
        {analyticsOverview && analyticsTrends && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">
                Statistiques
              </h2>
              <Link
                href="/analytics"
                className="text-sm text-text-muted hover:text-text transition-colors"
              >
                Voir tout &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Vues"
                value={analyticsOverview.totalViews}
                trend={analyticsTrends.views}
                icon={
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M9 3.5C5 3.5 2 9 2 9s3 5.5 7 5.5 7-5.5 7-5.5-3-5.5-7-5.5z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="9" cy="9" r="2" stroke="currentColor" strokeWidth="1.5"/>
                  </svg>
                }
              />
              <StatCard
                title="Visiteurs"
                value={analyticsOverview.uniqueVisitors}
                trend={analyticsTrends.visitors}
                icon={
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <circle cx="9" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M4 15.5c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                }
              />
              <StatCard
                title="Annotations"
                value={analyticsOverview.totalAnnotations}
                trend={analyticsTrends.annotations}
                icon={
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M3 12.5V15h2.5L13 7.5 10.5 5 3 12.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
                    <circle cx="13" cy="5" r="1.5" fill="currentColor"/>
                  </svg>
                }
              />
              <StatCard
                title="Engagement"
                value={analyticsOverview.engagementRate}
                suffix="%"
                icon={
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M3 15l3.5-3.5 2.5 2.5 6-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                }
              />
            </div>
          </div>
        )}

        {/* Page header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-semibold">Projets</h1>
          {canEdit && (
            <Link href="/projects/new" className="btn btn-primary">
              Nouveau projet
            </Link>
          )}
        </div>

        {/* Projects Grid */}
        {projects && projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="card card-interactive p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <h3 className="font-semibold text-lg leading-tight">
                    {project.name}
                  </h3>
                  {project.status === 'archived' && (
                    <span className="text-xs text-text-muted bg-bg-subtle px-2 py-1 rounded-full">Archivé</span>
                  )}
                </div>

                {project.client_name && (
                  <p className="text-text-secondary text-sm mb-4">
                    {project.client_name}
                  </p>
                )}

                <div className="flex items-center gap-3 text-sm text-text-muted pt-4 border-t border-border">
                  <span>{project.files?.[0]?.count || 0} fichiers</span>
                  <span>·</span>
                  <span>{new Date(project.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card p-16 text-center">
            <div className="max-w-sm mx-auto">
              <h3 className="text-xl font-semibold mb-2">Aucun projet</h3>
              <p className="text-text-secondary mb-6">
                Cree ton premier projet pour commencer a recevoir des retours clients
              </p>
              {canEdit && (
                <Link href="/projects/new" className="btn btn-primary">
                  Creer un projet
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Recent Activity Section */}
        {activitiesWithProject.length > 0 && (
          <div className="mt-12">
            <h2 className="text-lg font-semibold mb-6">
              Activite recente
            </h2>
            <div className="card p-6">
              <ActivityFeedCompact activities={activitiesWithProject} />
            </div>
          </div>
        )}
    </main>
  );
}
