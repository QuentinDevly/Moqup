import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/DashboardHeader";
import type { Workspace, TeamRole } from "@/types/database";
import {
  getOverviewStats,
  getTopProjects,
  getDailyStats,
  getAnnotationStatusBreakdown,
  type Period,
} from "@/lib/analytics";
import AnalyticsContent from "./AnalyticsContent";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const supabase = await createClient();
  const { period: periodParam } = await searchParams;

  const {
    data: { user },
  } = await supabase.auth.getUser();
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
      .select(
        `
        role,
        workspace:workspaces(*)
      `
      )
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

  // Only owner and admin can see analytics
  if (userRole !== "owner" && userRole !== "admin") {
    redirect("/dashboard");
  }

  const period: Period =
    periodParam === "30d" || periodParam === "90d" || periodParam === "all"
      ? periodParam
      : "7d";

  // Fetch all analytics data in parallel
  const [
    { overview, trends },
    topProjects,
    dailyStats,
    annotationBreakdown,
  ] = await Promise.all([
    getOverviewStats(workspace.id, period),
    getTopProjects(workspace.id, period, 5),
    getDailyStats(workspace.id, period),
    getAnnotationStatusBreakdown(workspace.id),
  ]);

  return (
    <main className="max-w-7xl mx-auto px-6 py-10">
        <AnalyticsContent
          overview={overview}
          trends={trends}
          topProjects={topProjects}
          dailyStats={dailyStats}
          annotationBreakdown={annotationBreakdown}
          currentPeriod={period}
        />
    </main>
  );
}
