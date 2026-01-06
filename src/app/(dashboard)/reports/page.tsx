import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import DashboardHeader from "@/components/DashboardHeader";
import type { Workspace, TeamRole } from "@/types/database";
import type { Dashboard, ScheduledReport } from "@/lib/reports";

export default async function ReportsPage() {
  const supabase = await createClient();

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

  // Get dashboards (if table exists, else use empty array)
  let dashboards: Dashboard[] = [];
  let scheduledReports: ScheduledReport[] = [];

  try {
    const { data: dashboardData } = await supabase
      .from("dashboards")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false });

    dashboards = dashboardData || [];

    const { data: scheduledData } = await supabase
      .from("scheduled_reports")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false });

    scheduledReports = scheduledData || [];
  } catch (e) {
    // Tables might not exist yet
    console.log("Reports tables not yet created");
  }

  return (
    <div className="min-h-screen bg-bg">
      <DashboardHeader
        workspaceName={workspace?.name || "Mon espace"}
        workspaceInitial={workspace?.name?.charAt(0).toUpperCase() || "M"}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-headline mb-2">Rapports et dashboards</h1>
            <p className="text-body text-text-secondary">
              Creez des dashboards personnalises et planifiez des rapports automatiques
            </p>
          </div>

          <Link href="/reports/new" className="btn btn-primary flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Nouveau dashboard
          </Link>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Link
            href="/analytics"
            className="card p-5 hover:border-orange/50 transition-colors group"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 17l4-4 4 4 6-6 4 4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path d="M17 9h4v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-text group-hover:text-orange transition-colors">
                  Analytics en direct
                </h3>
                <p className="text-sm text-text-muted mt-1">
                  Voir les statistiques en temps reel
                </p>
              </div>
            </div>
          </Link>

          <Link
            href="/reports/new?template=client"
            className="card p-5 hover:border-orange/50 transition-colors group"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500 shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2" />
                  <path
                    d="M4 21v-2a4 4 0 014-4h8a4 4 0 014 4v2"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-text group-hover:text-orange transition-colors">
                  Rapport client
                </h3>
                <p className="text-sm text-text-muted mt-1">
                  Vue simplifiee pour vos clients
                </p>
              </div>
            </div>
          </Link>

          <Link
            href="/reports/schedule"
            className="card p-5 hover:border-orange/50 transition-colors group"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500 shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                  <path
                    d="M12 7v5l3 3"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-text group-hover:text-orange transition-colors">
                  Rapports planifies
                </h3>
                <p className="text-sm text-text-muted mt-1">
                  Automatisez l'envoi par email
                </p>
              </div>
            </div>
          </Link>
        </div>

        {/* Dashboards List */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-title">Mes dashboards</h2>
            <span className="text-sm text-text-muted">{dashboards.length} dashboard(s)</span>
          </div>

          {dashboards.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-orange-muted flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="text-orange">
                  <rect x="4" y="4" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
                  <rect x="18" y="4" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
                  <rect x="4" y="18" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
                  <rect x="18" y="18" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-text mb-2">Aucun dashboard</h3>
              <p className="text-text-muted mb-6 max-w-md mx-auto">
                Creez votre premier dashboard personnalise avec des widgets drag & drop
              </p>
              <Link href="/reports/new" className="btn btn-primary inline-flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                Creer mon premier dashboard
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dashboards.map((dashboard) => (
                <DashboardCard key={dashboard.id} dashboard={dashboard} />
              ))}
            </div>
          )}
        </section>

        {/* Scheduled Reports */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-title">Rapports planifies</h2>
            <Link
              href="/reports/schedule"
              className="text-sm text-orange hover:text-orange-hover font-medium"
            >
              Gerer les planifications
            </Link>
          </div>

          {scheduledReports.length === 0 ? (
            <div className="card p-8 text-center">
              <div className="w-12 h-12 rounded-xl bg-bg-subtle flex items-center justify-center mx-auto mb-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-text-muted">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                  <path
                    d="M12 7v5l3 3"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <p className="text-text-muted">
                Aucun rapport planifie. Configurez des envois automatiques par email.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {scheduledReports.map((report) => (
                <ScheduledReportCard key={report.id} report={report} />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function DashboardCard({ dashboard }: { dashboard: Dashboard }) {
  const widgetCount = dashboard.widgets?.length || 0;

  return (
    <Link
      href={`/reports/${dashboard.id}`}
      className="card p-5 hover:border-orange/50 transition-all group"
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            dashboard.is_client_view
              ? "bg-purple-500/10 text-purple-500"
              : "bg-orange-muted text-orange"
          }`}
        >
          {dashboard.is_client_view ? (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="6" r="3" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <rect x="3" y="3" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
              <rect x="11" y="3" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
              <rect x="3" y="11" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
              <rect x="11" y="11" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          )}
        </div>
        {dashboard.is_default && (
          <span className="text-xs bg-orange/10 text-orange px-2 py-1 rounded-full font-medium">
            Par defaut
          </span>
        )}
      </div>

      <h3 className="font-semibold text-text group-hover:text-orange transition-colors mb-1">
        {dashboard.name}
      </h3>
      {dashboard.description && (
        <p className="text-sm text-text-muted line-clamp-2 mb-3">{dashboard.description}</p>
      )}

      <div className="flex items-center justify-between text-xs text-text-muted">
        <span>{widgetCount} widget(s)</span>
        <span>
          {new Date(dashboard.updated_at).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
          })}
        </span>
      </div>
    </Link>
  );
}

function ScheduledReportCard({ report }: { report: ScheduledReport }) {
  const frequencyLabels: Record<string, string> = {
    daily: "Quotidien",
    weekly: "Hebdomadaire",
    monthly: "Mensuel",
    project_end: "Fin de projet",
  };

  return (
    <div className="card p-4 flex items-center gap-4">
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
          report.enabled ? "bg-green-500/10 text-green-500" : "bg-bg-subtle text-text-muted"
        }`}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M4 10V6a6 6 0 0112 0v4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <rect x="2" y="10" width="16" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-text truncate">{report.name}</h4>
        <p className="text-sm text-text-muted">
          {frequencyLabels[report.frequency]} - {report.recipients.length} destinataire(s)
        </p>
      </div>

      <div className="text-right shrink-0">
        <p className="text-sm text-text-secondary">
          Prochain envoi
        </p>
        <p className="text-sm font-medium text-text">
          {new Date(report.next_run_at).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>

      <div className={`w-2 h-2 rounded-full ${report.enabled ? "bg-green-500" : "bg-gray-400"}`} />
    </div>
  );
}
