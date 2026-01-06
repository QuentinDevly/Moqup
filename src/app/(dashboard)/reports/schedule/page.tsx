import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import type { Workspace, TeamRole } from "@/types/database";
import type { Dashboard, ScheduledReport } from "@/lib/reports";
import ScheduleReportForm from "./ScheduleReportForm";

export default async function ScheduleReportPage({
  searchParams,
}: {
  searchParams: Promise<{ dashboard?: string }>;
}) {
  const supabase = await createClient();
  const { dashboard: dashboardId } = await searchParams;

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

  // Get dashboards for the dropdown
  let dashboards: Dashboard[] = [];
  let scheduledReports: ScheduledReport[] = [];

  try {
    const { data: dashboardData } = await supabase
      .from("dashboards")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("name", { ascending: true });

    dashboards = dashboardData || [];

    const { data: scheduledData } = await supabase
      .from("scheduled_reports")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false });

    scheduledReports = scheduledData || [];
  } catch (e) {
    console.log("Tables not yet created");
  }

  const selectedDashboard = dashboardId
    ? dashboards.find((d) => d.id === dashboardId)
    : null;

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link
            href="/reports"
            className="p-2 rounded-lg hover:bg-bg-subtle text-text-muted hover:text-text transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M12 4l-6 6 6 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <div>
            <h1 className="text-headline">Planifier un rapport</h1>
            <p className="text-body text-text-secondary mt-1">
              Configurez l'envoi automatique de rapports par email
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form */}
          <div className="card p-6">
            <h2 className="text-title mb-6">Nouvelle planification</h2>
            <ScheduleReportForm
              dashboards={dashboards}
              selectedDashboardId={selectedDashboard?.id}
              workspaceId={workspace.id}
            />
          </div>

          {/* Existing schedules */}
          <div>
            <h2 className="text-title mb-4">Planifications actives</h2>
            {scheduledReports.length === 0 ? (
              <div className="card p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-bg-subtle flex items-center justify-center mx-auto mb-3">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="text-text-muted"
                  >
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                    <path
                      d="M12 7v5l3 3"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <p className="text-text-muted">Aucune planification active</p>
              </div>
            ) : (
              <div className="space-y-3">
                {scheduledReports.map((report) => (
                  <ScheduledReportItem
                    key={report.id}
                    report={report}
                    dashboards={dashboards}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function ScheduledReportItem({
  report,
  dashboards,
}: {
  report: ScheduledReport;
  dashboards: Dashboard[];
}) {
  const dashboard = dashboards.find((d) => d.id === report.dashboard_id);

  const frequencyLabels: Record<string, string> = {
    daily: "Quotidien",
    weekly: "Hebdomadaire",
    monthly: "Mensuel",
    project_end: "Fin de projet",
  };

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-text">{report.name}</h3>
          <p className="text-sm text-text-muted">
            {dashboard?.name || "Dashboard supprime"}
          </p>
        </div>
        <div
          className={`w-2 h-2 rounded-full mt-2 ${
            report.enabled ? "bg-green-500" : "bg-gray-400"
          }`}
        />
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-text-muted">Frequence:</span>
          <span className="ml-2 text-text">{frequencyLabels[report.frequency]}</span>
        </div>
        <div>
          <span className="text-text-muted">Destinataires:</span>
          <span className="ml-2 text-text">{report.recipients.length}</span>
        </div>
        <div>
          <span className="text-text-muted">Prochain envoi:</span>
          <span className="ml-2 text-text">
            {new Date(report.next_run_at).toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
        <div>
          <span className="text-text-muted">Format:</span>
          <span className="ml-2 text-text">
            {report.include_pdf && "PDF"}
            {report.include_pdf && report.include_csv && ", "}
            {report.include_csv && "CSV"}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
        <button className="text-sm text-text-muted hover:text-text transition-colors">
          Modifier
        </button>
        <span className="text-border">|</span>
        <button className="text-sm text-text-muted hover:text-orange transition-colors">
          {report.enabled ? "Desactiver" : "Activer"}
        </button>
        <span className="text-border">|</span>
        <button className="text-sm text-text-muted hover:text-red-500 transition-colors">
          Supprimer
        </button>
      </div>
    </div>
  );
}
