import { createClient } from "@/lib/supabase/server";
import type {
  AnalyticsOverview,
  DailyStat,
  TopProject,
  AnnotationStatusBreakdown,
} from "@/types/database";
import { getOverviewStats, getDailyStats, getTopProjects, getAnnotationStatusBreakdown, type Period } from "./analytics";

// Re-export Period type for server components
export type { Period };

// ============================================================================
// TYPES
// ============================================================================

export type WidgetType =
  | "stat"
  | "line_chart"
  | "bar_chart"
  | "pie_chart"
  | "table"
  | "heatmap"
  | "progress_ring"
  | "activity_feed";

export type MetricType =
  | "total_views"
  | "unique_visitors"
  | "total_annotations"
  | "annotations_per_day"
  | "resolution_rate"
  | "avg_response_time"
  | "files_approved"
  | "files_rejected"
  | "files_pending"
  | "activity_by_collaborator"
  | "top_clients"
  | "views_by_project"
  | "views_trend"
  | "annotations_trend"
  | "time_spent"
  | "activity_heatmap";

export type ReportFrequency = "daily" | "weekly" | "monthly" | "project_end";

export interface WidgetConfig {
  id: string;
  type: WidgetType;
  title: string;
  metric: MetricType;
  position: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  settings?: {
    color?: string;
    showTrend?: boolean;
    showLegend?: boolean;
    period?: Period;
    limit?: number;
    goal?: number;
    goalLabel?: string;
  };
}

export interface Dashboard {
  id: string;
  workspace_id: string;
  name: string;
  description?: string;
  widgets: WidgetConfig[];
  is_default: boolean;
  is_client_view: boolean;
  created_at: string;
  updated_at: string;
}

export interface ScheduledReport {
  id: string;
  workspace_id: string;
  dashboard_id: string;
  name: string;
  frequency: ReportFrequency;
  recipients: string[];
  next_run_at: string;
  last_run_at: string | null;
  enabled: boolean;
  include_pdf: boolean;
  include_csv: boolean;
  project_id?: string | null;
  created_at: string;
}

export interface ReportData {
  overview: AnalyticsOverview;
  dailyStats: DailyStat[];
  topProjects: TopProject[];
  annotationBreakdown: AnnotationStatusBreakdown;
  heatmapData: HeatmapData[];
  collaboratorStats: CollaboratorStat[];
  clientStats: ClientStat[];
  timeSpentData: TimeSpentData[];
  goals: Goal[];
}

export interface HeatmapData {
  day: number; // 0-6 (Sunday-Saturday)
  hour: number; // 0-23
  value: number;
}

export interface CollaboratorStat {
  userId: string;
  name: string;
  email: string;
  annotationsCount: number;
  filesUploaded: number;
  avgResponseTime: number; // in hours
}

export interface ClientStat {
  clientId: string;
  clientName: string;
  projectsCount: number;
  totalViews: number;
  lastActivity: string;
}

export interface TimeSpentData {
  fileId: string;
  fileName: string;
  projectName: string;
  totalTime: number; // in minutes
  viewsCount: number;
}

export interface Goal {
  id: string;
  workspace_id: string;
  name: string;
  metric: MetricType;
  target_value: number;
  current_value: number;
  period: Period;
  alert_threshold: number; // percentage below target to trigger alert
  alert_enabled: boolean;
  created_at: string;
}

export interface SharedReport {
  id: string;
  dashboard_id: string;
  workspace_id: string;
  token: string;
  password?: string;
  expires_at: string | null;
  created_at: string;
}

// ============================================================================
// DEFAULT WIDGETS CONFIGURATION
// ============================================================================

export const defaultWidgets: WidgetConfig[] = [
  {
    id: "stat-views",
    type: "stat",
    title: "Total des vues",
    metric: "total_views",
    position: { x: 0, y: 0, w: 3, h: 2 },
    settings: { showTrend: true },
  },
  {
    id: "stat-visitors",
    type: "stat",
    title: "Visiteurs uniques",
    metric: "unique_visitors",
    position: { x: 3, y: 0, w: 3, h: 2 },
    settings: { showTrend: true },
  },
  {
    id: "stat-annotations",
    type: "stat",
    title: "Annotations",
    metric: "total_annotations",
    position: { x: 6, y: 0, w: 3, h: 2 },
    settings: { showTrend: true },
  },
  {
    id: "stat-resolution",
    type: "progress_ring",
    title: "Taux de resolution",
    metric: "resolution_rate",
    position: { x: 9, y: 0, w: 3, h: 2 },
    settings: { goal: 90, goalLabel: "Objectif: 90%" },
  },
  {
    id: "chart-views-trend",
    type: "line_chart",
    title: "Evolution des vues",
    metric: "views_trend",
    position: { x: 0, y: 2, w: 8, h: 4 },
    settings: { showLegend: true },
  },
  {
    id: "pie-status",
    type: "pie_chart",
    title: "Statut des annotations",
    metric: "resolution_rate",
    position: { x: 8, y: 2, w: 4, h: 4 },
    settings: { showLegend: true },
  },
  {
    id: "bar-projects",
    type: "bar_chart",
    title: "Top 5 projets",
    metric: "views_by_project",
    position: { x: 0, y: 6, w: 6, h: 4 },
    settings: { limit: 5 },
  },
  {
    id: "heatmap-activity",
    type: "heatmap",
    title: "Activite par jour/heure",
    metric: "activity_heatmap",
    position: { x: 6, y: 6, w: 6, h: 4 },
  },
];

export const clientViewWidgets: WidgetConfig[] = [
  {
    id: "stat-files-approved",
    type: "stat",
    title: "Fichiers approuves",
    metric: "files_approved",
    position: { x: 0, y: 0, w: 4, h: 2 },
  },
  {
    id: "stat-files-pending",
    type: "stat",
    title: "En attente",
    metric: "files_pending",
    position: { x: 4, y: 0, w: 4, h: 2 },
  },
  {
    id: "progress-completion",
    type: "progress_ring",
    title: "Progression du projet",
    metric: "resolution_rate",
    position: { x: 8, y: 0, w: 4, h: 2 },
    settings: { goal: 100 },
  },
  {
    id: "activity-timeline",
    type: "activity_feed",
    title: "Activite recente",
    metric: "annotations_trend",
    position: { x: 0, y: 2, w: 12, h: 6 },
    settings: { limit: 10 },
  },
];

// ============================================================================
// DASHBOARD MANAGEMENT
// ============================================================================

export async function getDashboards(workspaceId: string): Promise<Dashboard[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("dashboards")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching dashboards:", error);
    return [];
  }

  return data || [];
}

export async function getDashboard(dashboardId: string): Promise<Dashboard | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("dashboards")
    .select("*")
    .eq("id", dashboardId)
    .single();

  if (error) {
    console.error("Error fetching dashboard:", error);
    return null;
  }

  return data;
}

export async function createDashboard(
  workspaceId: string,
  name: string,
  description?: string,
  isClientView: boolean = false
): Promise<Dashboard | null> {
  const supabase = await createClient();

  const widgets = isClientView ? clientViewWidgets : defaultWidgets;

  const { data, error } = await supabase
    .from("dashboards")
    .insert({
      workspace_id: workspaceId,
      name,
      description,
      widgets,
      is_default: false,
      is_client_view: isClientView,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating dashboard:", error);
    return null;
  }

  return data;
}

export async function updateDashboard(
  dashboardId: string,
  updates: Partial<Pick<Dashboard, "name" | "description" | "widgets">>
): Promise<Dashboard | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("dashboards")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", dashboardId)
    .select()
    .single();

  if (error) {
    console.error("Error updating dashboard:", error);
    return null;
  }

  return data;
}

export async function deleteDashboard(dashboardId: string): Promise<boolean> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("dashboards")
    .delete()
    .eq("id", dashboardId);

  if (error) {
    console.error("Error deleting dashboard:", error);
    return false;
  }

  return true;
}

export async function setDefaultDashboard(
  workspaceId: string,
  dashboardId: string
): Promise<boolean> {
  const supabase = await createClient();

  // First, unset all defaults
  await supabase
    .from("dashboards")
    .update({ is_default: false })
    .eq("workspace_id", workspaceId);

  // Then set the new default
  const { error } = await supabase
    .from("dashboards")
    .update({ is_default: true })
    .eq("id", dashboardId);

  if (error) {
    console.error("Error setting default dashboard:", error);
    return false;
  }

  return true;
}

// ============================================================================
// REPORT DATA FETCHING
// ============================================================================

export async function getReportData(
  workspaceId: string,
  period: Period = "30d",
  projectId?: string
): Promise<ReportData> {
  const [
    { overview },
    dailyStats,
    topProjects,
    annotationBreakdown,
    heatmapData,
    collaboratorStats,
    clientStats,
    timeSpentData,
    goals,
  ] = await Promise.all([
    getOverviewStats(workspaceId, period),
    getDailyStats(workspaceId, period),
    getTopProjects(workspaceId, period, 10),
    getAnnotationStatusBreakdown(workspaceId),
    getHeatmapData(workspaceId, period),
    getCollaboratorStats(workspaceId, period),
    getClientStats(workspaceId),
    getTimeSpentData(workspaceId, period),
    getGoals(workspaceId),
  ]);

  return {
    overview,
    dailyStats,
    topProjects,
    annotationBreakdown,
    heatmapData,
    collaboratorStats,
    clientStats,
    timeSpentData,
    goals,
  };
}

export async function getHeatmapData(
  workspaceId: string,
  period: Period
): Promise<HeatmapData[]> {
  const supabase = await createClient();

  const { startDate, endDate } = getDateRange(period);

  const { data: pageViews } = await supabase
    .from("page_views")
    .select("created_at")
    .eq("workspace_id", workspaceId)
    .gte("created_at", startDate.toISOString())
    .lte("created_at", endDate.toISOString());

  // Initialize heatmap with zeros
  const heatmap: Map<string, number> = new Map();
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      heatmap.set(`${day}-${hour}`, 0);
    }
  }

  // Count views by day/hour
  pageViews?.forEach((view) => {
    const date = new Date(view.created_at);
    const day = date.getDay();
    const hour = date.getHours();
    const key = `${day}-${hour}`;
    heatmap.set(key, (heatmap.get(key) || 0) + 1);
  });

  // Convert to array
  const result: HeatmapData[] = [];
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      result.push({
        day,
        hour,
        value: heatmap.get(`${day}-${hour}`) || 0,
      });
    }
  }

  return result;
}

export async function getCollaboratorStats(
  workspaceId: string,
  period: Period
): Promise<CollaboratorStat[]> {
  const supabase = await createClient();

  const { startDate, endDate } = getDateRange(period);

  // Get team members
  const { data: members } = await supabase
    .from("team_members")
    .select("user_id, email")
    .eq("workspace_id", workspaceId)
    .eq("status", "active");

  if (!members) return [];

  const stats: CollaboratorStat[] = [];

  for (const member of members) {
    if (!member.user_id) continue;

    // Get annotations count
    const { count: annotationsCount } = await supabase
      .from("annotations")
      .select("id, files!inner(project_id, projects!inner(workspace_id))", { count: "exact" })
      .eq("files.projects.workspace_id", workspaceId)
      .eq("user_id", member.user_id)
      .gte("created_at", startDate.toISOString())
      .lte("created_at", endDate.toISOString());

    // Get files uploaded count
    const { count: filesUploaded } = await supabase
      .from("activities")
      .select("id", { count: "exact" })
      .eq("workspace_id", workspaceId)
      .eq("type", "file_uploaded")
      .eq("actor_email", member.email)
      .gte("created_at", startDate.toISOString())
      .lte("created_at", endDate.toISOString());

    stats.push({
      userId: member.user_id,
      name: member.email.split("@")[0],
      email: member.email,
      annotationsCount: annotationsCount || 0,
      filesUploaded: filesUploaded || 0,
      avgResponseTime: 0, // Would need more complex calculation
    });
  }

  return stats.sort((a, b) => b.annotationsCount - a.annotationsCount);
}

export async function getClientStats(workspaceId: string): Promise<ClientStat[]> {
  const supabase = await createClient();

  const { data: clients } = await supabase
    .from("clients")
    .select(`
      id,
      name,
      projects(id, created_at)
    `)
    .eq("workspace_id", workspaceId);

  if (!clients) return [];

  const stats: ClientStat[] = [];

  for (const client of clients) {
    const projects = client.projects as unknown as { id: string; created_at: string }[];
    const projectIds = projects?.map((p) => p.id) || [];

    // Get total views for client's projects
    let totalViews = 0;
    let lastActivity = "";

    if (projectIds.length > 0) {
      const { count } = await supabase
        .from("page_views")
        .select("id", { count: "exact" })
        .in("project_id", projectIds);

      totalViews = count || 0;

      // Get last activity
      const { data: lastView } = await supabase
        .from("page_views")
        .select("created_at")
        .in("project_id", projectIds)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      lastActivity = lastView?.created_at || "";
    }

    stats.push({
      clientId: client.id,
      clientName: client.name,
      projectsCount: projectIds.length,
      totalViews,
      lastActivity,
    });
  }

  return stats.sort((a, b) => b.totalViews - a.totalViews);
}

export async function getTimeSpentData(
  workspaceId: string,
  period: Period
): Promise<TimeSpentData[]> {
  const supabase = await createClient();

  const { startDate, endDate } = getDateRange(period);

  // Get page views grouped by file
  const { data: views } = await supabase
    .from("page_views")
    .select(`
      file_id,
      created_at,
      files!inner(
        id,
        title,
        project_id,
        projects!inner(name, workspace_id)
      )
    `)
    .eq("files.projects.workspace_id", workspaceId)
    .gte("created_at", startDate.toISOString())
    .lte("created_at", endDate.toISOString())
    .not("file_id", "is", null);

  if (!views) return [];

  // Group by file and estimate time spent (rough approximation based on view count)
  const fileStats: Map<string, TimeSpentData> = new Map();

  views.forEach((view) => {
    if (!view.file_id || !view.files) return;

    const file = view.files as unknown as {
      id: string;
      title: string;
      project_id: string;
      projects: { name: string };
    };

    const existing = fileStats.get(view.file_id);
    if (existing) {
      existing.viewsCount++;
      existing.totalTime += 2; // Assume 2 minutes per view
    } else {
      fileStats.set(view.file_id, {
        fileId: view.file_id,
        fileName: file.title,
        projectName: file.projects?.name || "Unknown",
        viewsCount: 1,
        totalTime: 2,
      });
    }
  });

  return Array.from(fileStats.values())
    .sort((a, b) => b.totalTime - a.totalTime)
    .slice(0, 20);
}

// ============================================================================
// GOALS & KPIs
// ============================================================================

export async function getGoals(workspaceId: string): Promise<Goal[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("report_goals")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching goals:", error);
    return [];
  }

  return data || [];
}

export async function createGoal(
  workspaceId: string,
  goal: Omit<Goal, "id" | "workspace_id" | "current_value" | "created_at">
): Promise<Goal | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("report_goals")
    .insert({
      workspace_id: workspaceId,
      ...goal,
      current_value: 0,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating goal:", error);
    return null;
  }

  return data;
}

export async function updateGoal(
  goalId: string,
  updates: Partial<Pick<Goal, "name" | "target_value" | "alert_threshold" | "alert_enabled">>
): Promise<Goal | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("report_goals")
    .update(updates)
    .eq("id", goalId)
    .select()
    .single();

  if (error) {
    console.error("Error updating goal:", error);
    return null;
  }

  return data;
}

export async function deleteGoal(goalId: string): Promise<boolean> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("report_goals")
    .delete()
    .eq("id", goalId);

  if (error) {
    console.error("Error deleting goal:", error);
    return false;
  }

  return true;
}

// ============================================================================
// SCHEDULED REPORTS
// ============================================================================

export async function getScheduledReports(workspaceId: string): Promise<ScheduledReport[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("scheduled_reports")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching scheduled reports:", error);
    return [];
  }

  return data || [];
}

export async function createScheduledReport(
  workspaceId: string,
  dashboardId: string,
  config: {
    name: string;
    frequency: ReportFrequency;
    recipients: string[];
    includePdf: boolean;
    includeCsv: boolean;
    projectId?: string;
  }
): Promise<ScheduledReport | null> {
  const supabase = await createClient();

  const nextRunAt = calculateNextRunDate(config.frequency);

  const { data, error } = await supabase
    .from("scheduled_reports")
    .insert({
      workspace_id: workspaceId,
      dashboard_id: dashboardId,
      name: config.name,
      frequency: config.frequency,
      recipients: config.recipients,
      next_run_at: nextRunAt.toISOString(),
      enabled: true,
      include_pdf: config.includePdf,
      include_csv: config.includeCsv,
      project_id: config.projectId || null,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating scheduled report:", error);
    return null;
  }

  return data;
}

export async function toggleScheduledReport(
  reportId: string,
  enabled: boolean
): Promise<boolean> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("scheduled_reports")
    .update({ enabled })
    .eq("id", reportId);

  if (error) {
    console.error("Error toggling scheduled report:", error);
    return false;
  }

  return true;
}

export async function deleteScheduledReport(reportId: string): Promise<boolean> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("scheduled_reports")
    .delete()
    .eq("id", reportId);

  if (error) {
    console.error("Error deleting scheduled report:", error);
    return false;
  }

  return true;
}

// ============================================================================
// SHARED REPORTS
// ============================================================================

export async function createSharedReport(
  dashboardId: string,
  workspaceId: string,
  expiresInDays?: number,
  password?: string
): Promise<SharedReport | null> {
  const supabase = await createClient();

  const token = generateToken();
  const expiresAt = expiresInDays
    ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
    : null;

  const { data, error } = await supabase
    .from("shared_reports")
    .insert({
      dashboard_id: dashboardId,
      workspace_id: workspaceId,
      token,
      password,
      expires_at: expiresAt,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating shared report:", error);
    return null;
  }

  return data;
}

export async function getSharedReport(token: string): Promise<{
  dashboard: Dashboard;
  workspace: { name: string; logo_url: string | null };
} | null> {
  const supabase = await createClient();

  const { data: shared, error } = await supabase
    .from("shared_reports")
    .select(`
      *,
      dashboards(*),
      workspaces(name, logo_url)
    `)
    .eq("token", token)
    .single();

  if (error || !shared) {
    console.error("Error fetching shared report:", error);
    return null;
  }

  // Check expiration
  if (shared.expires_at && new Date(shared.expires_at) < new Date()) {
    return null;
  }

  return {
    dashboard: shared.dashboards as Dashboard,
    workspace: shared.workspaces as { name: string; logo_url: string | null },
  };
}

export async function validateSharedReportPassword(
  token: string,
  password: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("shared_reports")
    .select("password")
    .eq("token", token)
    .single();

  return data?.password === password;
}

// ============================================================================
// EXPORT FUNCTIONS
// ============================================================================

export async function exportReportCSV(
  workspaceId: string,
  period: Period
): Promise<string> {
  const reportData = await getReportData(workspaceId, period);

  const lines: string[] = [];

  // Overview section
  lines.push("=== VUE D'ENSEMBLE ===");
  lines.push("Metrique,Valeur");
  lines.push(`Total des vues,${reportData.overview.totalViews}`);
  lines.push(`Visiteurs uniques,${reportData.overview.uniqueVisitors}`);
  lines.push(`Annotations,${reportData.overview.totalAnnotations}`);
  lines.push(`Taux d'engagement,${reportData.overview.engagementRate}%`);
  lines.push("");

  // Daily stats section
  lines.push("=== STATISTIQUES QUOTIDIENNES ===");
  lines.push("Date,Vues,Visiteurs uniques,Annotations");
  reportData.dailyStats.forEach((stat) => {
    lines.push(`${stat.date},${stat.views},${stat.uniqueVisitors},${stat.annotations}`);
  });
  lines.push("");

  // Top projects section
  lines.push("=== TOP PROJETS ===");
  lines.push("Projet,Vues,Visiteurs uniques");
  reportData.topProjects.forEach((project) => {
    lines.push(`"${project.projectName}",${project.totalViews},${project.uniqueVisitors}`);
  });
  lines.push("");

  // Collaborator stats
  if (reportData.collaboratorStats.length > 0) {
    lines.push("=== ACTIVITE PAR COLLABORATEUR ===");
    lines.push("Nom,Email,Annotations,Fichiers uploades");
    reportData.collaboratorStats.forEach((stat) => {
      lines.push(`"${stat.name}","${stat.email}",${stat.annotationsCount},${stat.filesUploaded}`);
    });
    lines.push("");
  }

  // Client stats
  if (reportData.clientStats.length > 0) {
    lines.push("=== CLIENTS LES PLUS ACTIFS ===");
    lines.push("Client,Projets,Vues totales,Derniere activite");
    reportData.clientStats.forEach((stat) => {
      lines.push(`"${stat.clientName}",${stat.projectsCount},${stat.totalViews},"${stat.lastActivity}"`);
    });
  }

  return lines.join("\n");
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function getDateRange(period: Period): { startDate: Date; endDate: Date } {
  const endDate = new Date();
  endDate.setHours(23, 59, 59, 999);

  let startDate: Date;

  switch (period) {
    case "7d":
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      break;
    case "30d":
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      break;
    case "90d":
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 90);
      break;
    case "all":
    default:
      startDate = new Date("2020-01-01");
      break;
  }

  startDate.setHours(0, 0, 0, 0);
  return { startDate, endDate };
}

function calculateNextRunDate(frequency: ReportFrequency): Date {
  const now = new Date();

  switch (frequency) {
    case "daily":
      now.setDate(now.getDate() + 1);
      now.setHours(8, 0, 0, 0);
      break;
    case "weekly":
      now.setDate(now.getDate() + (7 - now.getDay() + 1) % 7 + 1); // Next Monday
      now.setHours(8, 0, 0, 0);
      break;
    case "monthly":
      now.setMonth(now.getMonth() + 1);
      now.setDate(1);
      now.setHours(8, 0, 0, 0);
      break;
    case "project_end":
      // Will be triggered manually
      now.setFullYear(now.getFullYear() + 1);
      break;
  }

  return now;
}

function generateToken(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// Widget metric value calculation
export function calculateMetricValue(
  metric: MetricType,
  data: ReportData
): number {
  switch (metric) {
    case "total_views":
      return data.overview.totalViews;
    case "unique_visitors":
      return data.overview.uniqueVisitors;
    case "total_annotations":
      return data.overview.totalAnnotations;
    case "resolution_rate":
      const total = data.annotationBreakdown.pending + data.annotationBreakdown.resolved;
      return total > 0 ? Math.round((data.annotationBreakdown.resolved / total) * 100) : 0;
    case "files_approved":
      // Would need additional data
      return 0;
    case "files_rejected":
      return 0;
    case "files_pending":
      return 0;
    default:
      return 0;
  }
}
