import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import DashboardHeader from "@/components/DashboardHeader";
import type { Workspace, TeamRole } from "@/types/database";
import { getReportData, type Period } from "@/lib/reports";
import ReportDashboardView from "./ReportDashboardView";

export default async function ReportDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ period?: string; edit?: string }>;
}) {
  const supabase = await createClient();
  const { id } = await params;
  const { period: periodParam, edit } = await searchParams;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get user's workspace
  let workspace: Workspace | null = null;
  let userRole: TeamRole = "viewer";

  const { data: ownWorkspace } = await supabase
    .from("workspaces")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (ownWorkspace) {
    workspace = ownWorkspace;
    userRole = "owner";
  } else {
    const { data: membership } = await supabase
      .from("team_members")
      .select(`role, workspace:workspaces(*)`)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (membership?.workspace) {
      workspace = membership.workspace as unknown as Workspace;
      userRole = membership.role as TeamRole;
    }
  }

  if (!workspace) {
    redirect("/login");
  }

  // Only owner and admin can see reports
  if (userRole !== "owner" && userRole !== "admin") {
    redirect("/dashboard");
  }

  // Get dashboard
  const { data: dashboard, error } = await supabase
    .from("dashboards")
    .select("*")
    .eq("id", id)
    .eq("workspace_id", workspace.id)
    .single();

  if (error || !dashboard) {
    notFound();
  }

  // Parse period
  const period: Period =
    periodParam === "7d" || periodParam === "30d" || periodParam === "90d" || periodParam === "all"
      ? periodParam
      : "30d";

  // Get report data
  const reportData = await getReportData(workspace.id, period);

  const isEditing = edit === "true";

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <ReportDashboardView
          dashboard={dashboard}
          data={reportData}
          workspace={workspace}
          period={period}
          isEditing={isEditing}
          userRole={userRole}
        />
      </main>
    </div>
  );
}
