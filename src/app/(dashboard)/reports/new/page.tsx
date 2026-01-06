import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/DashboardHeader";
import type { Workspace, TeamRole } from "@/types/database";
import NewDashboardForm from "./NewDashboardForm";

export default async function NewReportPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const supabase = await createClient();
  const { template } = await searchParams;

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

  if (userRole !== "owner" && userRole !== "admin") {
    redirect("/dashboard");
  }

  const isClientView = template === "client";

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <NewDashboardForm isClientView={isClientView} />
      </main>
    </div>
  );
}
