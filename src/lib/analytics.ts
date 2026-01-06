import { createClient } from "@/lib/supabase/server";
import type {
  AnalyticsOverview,
  AnalyticsTrend,
  DailyStat,
  TopProject,
  AnnotationStatusBreakdown,
} from "@/types/database";

export type Period = "7d" | "30d" | "90d" | "all";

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

function getPreviousDateRange(period: Period): { startDate: Date; endDate: Date } {
  const { startDate: currentStart, endDate: currentEnd } = getDateRange(period);
  const duration = currentEnd.getTime() - currentStart.getTime();

  const previousEnd = new Date(currentStart.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - duration);

  return { startDate: previousStart, endDate: previousEnd };
}

function formatDateForDB(date: Date): string {
  return date.toISOString().split("T")[0];
}

function calculateTrend(current: number, previous: number): AnalyticsTrend {
  const percentChange =
    previous === 0
      ? current > 0
        ? 100
        : 0
      : ((current - previous) / previous) * 100;

  return {
    current,
    previous,
    percentChange: Math.round(percentChange * 10) / 10,
    isPositive: percentChange >= 0,
  };
}

export async function getOverviewStats(
  workspaceId: string,
  period: Period
): Promise<{
  overview: AnalyticsOverview;
  trends: {
    views: AnalyticsTrend;
    visitors: AnalyticsTrend;
    annotations: AnalyticsTrend;
    files: AnalyticsTrend;
  };
}> {
  const supabase = await createClient();
  const { startDate, endDate } = getDateRange(period);
  const { startDate: prevStart, endDate: prevEnd } = getPreviousDateRange(period);

  // Current period stats from page_views (real-time)
  const { data: currentViews, count: currentViewCount } = await supabase
    .from("page_views")
    .select("viewer_ip_hash", { count: "exact" })
    .eq("workspace_id", workspaceId)
    .gte("created_at", startDate.toISOString())
    .lte("created_at", endDate.toISOString());

  const uniqueVisitors = new Set(currentViews?.map((v) => v.viewer_ip_hash)).size;

  // Previous period views
  const { count: previousViewCount } = await supabase
    .from("page_views")
    .select("viewer_ip_hash", { count: "exact" })
    .eq("workspace_id", workspaceId)
    .gte("created_at", prevStart.toISOString())
    .lte("created_at", prevEnd.toISOString());

  const { data: prevVisitors } = await supabase
    .from("page_views")
    .select("viewer_ip_hash")
    .eq("workspace_id", workspaceId)
    .gte("created_at", prevStart.toISOString())
    .lte("created_at", prevEnd.toISOString());

  const prevUniqueVisitors = new Set(prevVisitors?.map((v) => v.viewer_ip_hash)).size;

  // Annotations count (current)
  const { count: currentAnnotations } = await supabase
    .from("annotations")
    .select("id, files!inner(project_id, projects!inner(workspace_id))", {
      count: "exact",
    })
    .eq("files.projects.workspace_id", workspaceId)
    .gte("created_at", startDate.toISOString())
    .lte("created_at", endDate.toISOString());

  // Annotations count (previous)
  const { count: prevAnnotations } = await supabase
    .from("annotations")
    .select("id, files!inner(project_id, projects!inner(workspace_id))", {
      count: "exact",
    })
    .eq("files.projects.workspace_id", workspaceId)
    .gte("created_at", prevStart.toISOString())
    .lte("created_at", prevEnd.toISOString());

  // Files uploaded (current)
  const { count: currentFiles } = await supabase
    .from("files")
    .select("id, projects!inner(workspace_id)", { count: "exact" })
    .eq("projects.workspace_id", workspaceId)
    .gte("created_at", startDate.toISOString())
    .lte("created_at", endDate.toISOString());

  // Files uploaded (previous)
  const { count: prevFiles } = await supabase
    .from("files")
    .select("id, projects!inner(workspace_id)", { count: "exact" })
    .eq("projects.workspace_id", workspaceId)
    .gte("created_at", prevStart.toISOString())
    .lte("created_at", prevEnd.toISOString());

  const totalViews = currentViewCount || 0;
  const totalAnnotations = currentAnnotations || 0;
  const filesUploaded = currentFiles || 0;

  // Engagement rate = annotations / views * 100
  const engagementRate =
    totalViews > 0 ? Math.round((totalAnnotations / totalViews) * 100 * 10) / 10 : 0;

  return {
    overview: {
      totalViews,
      uniqueVisitors,
      totalAnnotations,
      filesUploaded,
      engagementRate,
    },
    trends: {
      views: calculateTrend(totalViews, previousViewCount || 0),
      visitors: calculateTrend(uniqueVisitors, prevUniqueVisitors),
      annotations: calculateTrend(totalAnnotations, prevAnnotations || 0),
      files: calculateTrend(filesUploaded, prevFiles || 0),
    },
  };
}

export async function getProjectStats(
  projectId: string,
  period: Period
): Promise<{
  totalViews: number;
  uniqueVisitors: number;
  pendingAnnotations: number;
  resolvedAnnotations: number;
  lastVisit: string | null;
}> {
  const supabase = await createClient();
  const { startDate, endDate } = getDateRange(period);

  // Views for this project
  const { data: views } = await supabase
    .from("page_views")
    .select("viewer_ip_hash, created_at")
    .eq("project_id", projectId)
    .gte("created_at", startDate.toISOString())
    .lte("created_at", endDate.toISOString())
    .order("created_at", { ascending: false });

  const uniqueVisitors = new Set(views?.map((v) => v.viewer_ip_hash)).size;
  const lastVisit = views && views.length > 0 ? views[0].created_at : null;

  // Annotations status for this project
  const { data: annotations } = await supabase
    .from("annotations")
    .select("resolved, files!inner(project_id)")
    .eq("files.project_id", projectId);

  const pendingAnnotations =
    annotations?.filter((a) => !a.resolved).length || 0;
  const resolvedAnnotations =
    annotations?.filter((a) => a.resolved).length || 0;

  return {
    totalViews: views?.length || 0,
    uniqueVisitors,
    pendingAnnotations,
    resolvedAnnotations,
    lastVisit,
  };
}

export async function getTopProjects(
  workspaceId: string,
  period: Period,
  limit: number = 5
): Promise<TopProject[]> {
  const supabase = await createClient();
  const { startDate, endDate } = getDateRange(period);

  // Get projects with their view counts
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name")
    .eq("workspace_id", workspaceId);

  if (!projects) return [];

  const projectsWithViews = await Promise.all(
    projects.map(async (project) => {
      const { data: views } = await supabase
        .from("page_views")
        .select("viewer_ip_hash")
        .eq("project_id", project.id)
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString());

      const uniqueVisitors = new Set(views?.map((v) => v.viewer_ip_hash)).size;

      return {
        projectId: project.id,
        projectName: project.name,
        totalViews: views?.length || 0,
        uniqueVisitors,
      };
    })
  );

  return projectsWithViews
    .sort((a, b) => b.totalViews - a.totalViews)
    .slice(0, limit);
}

export async function getDailyStats(
  workspaceId: string,
  period: Period
): Promise<DailyStat[]> {
  const supabase = await createClient();
  const { startDate, endDate } = getDateRange(period);

  // Generate date range
  const dates: string[] = [];
  const current = new Date(startDate);
  while (current <= endDate) {
    dates.push(formatDateForDB(current));
    current.setDate(current.getDate() + 1);
  }

  // Get all page views in the period
  const { data: pageViews } = await supabase
    .from("page_views")
    .select("viewer_ip_hash, created_at")
    .eq("workspace_id", workspaceId)
    .gte("created_at", startDate.toISOString())
    .lte("created_at", endDate.toISOString());

  // Get all annotations in the period
  const { data: annotations } = await supabase
    .from("annotations")
    .select("created_at, files!inner(project_id, projects!inner(workspace_id))")
    .eq("files.projects.workspace_id", workspaceId)
    .gte("created_at", startDate.toISOString())
    .lte("created_at", endDate.toISOString());

  // Group by date
  const viewsByDate = new Map<string, { views: number; visitors: Set<string> }>();
  const annotationsByDate = new Map<string, number>();

  pageViews?.forEach((view) => {
    const date = formatDateForDB(new Date(view.created_at));
    if (!viewsByDate.has(date)) {
      viewsByDate.set(date, { views: 0, visitors: new Set() });
    }
    const dayData = viewsByDate.get(date)!;
    dayData.views++;
    dayData.visitors.add(view.viewer_ip_hash);
  });

  annotations?.forEach((annotation) => {
    const date = formatDateForDB(new Date(annotation.created_at));
    annotationsByDate.set(date, (annotationsByDate.get(date) || 0) + 1);
  });

  return dates.map((date) => {
    const viewData = viewsByDate.get(date);
    return {
      date,
      views: viewData?.views || 0,
      uniqueVisitors: viewData?.visitors.size || 0,
      annotations: annotationsByDate.get(date) || 0,
    };
  });
}

export async function getAnnotationStatusBreakdown(
  workspaceId: string
): Promise<AnnotationStatusBreakdown> {
  const supabase = await createClient();

  const { data: annotations } = await supabase
    .from("annotations")
    .select("resolved, files!inner(project_id, projects!inner(workspace_id))")
    .eq("files.projects.workspace_id", workspaceId);

  const pending = annotations?.filter((a) => !a.resolved).length || 0;
  const resolved = annotations?.filter((a) => a.resolved).length || 0;

  return { pending, resolved };
}

export async function getRecentActivity(
  workspaceId: string,
  limit: number = 10
): Promise<
  Array<{
    type: "view" | "annotation" | "file";
    projectName: string;
    fileName?: string;
    timestamp: string;
    details?: string;
  }>
> {
  const supabase = await createClient();

  // Get recent page views
  const { data: recentViews } = await supabase
    .from("page_views")
    .select(
      "created_at, country, projects!inner(name, workspace_id)"
    )
    .eq("projects.workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);

  // Get recent annotations
  const { data: recentAnnotations } = await supabase
    .from("annotations")
    .select(
      "created_at, author_name, comment, files!inner(title, project_id, projects!inner(name, workspace_id))"
    )
    .eq("files.projects.workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);

  // Get recent files
  const { data: recentFiles } = await supabase
    .from("files")
    .select("created_at, title, projects!inner(name, workspace_id)")
    .eq("projects.workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);

  const activities: Array<{
    type: "view" | "annotation" | "file";
    projectName: string;
    fileName?: string;
    timestamp: string;
    details?: string;
  }> = [];

  recentViews?.forEach((view) => {
    const projectData = view.projects as unknown as { name: string } | null;
    activities.push({
      type: "view",
      projectName: projectData?.name || "Projet inconnu",
      timestamp: view.created_at,
      details: view.country ? `depuis ${view.country}` : undefined,
    });
  });

  recentAnnotations?.forEach((annotation) => {
    const fileData = annotation.files as unknown as { title: string; projects: { name: string } } | null;
    activities.push({
      type: "annotation",
      projectName: fileData?.projects?.name || "Projet inconnu",
      fileName: fileData?.title || "Fichier inconnu",
      timestamp: annotation.created_at,
      details: `par ${annotation.author_name}`,
    });
  });

  recentFiles?.forEach((file) => {
    const projectData = file.projects as unknown as { name: string } | null;
    activities.push({
      type: "file",
      projectName: projectData?.name || "Projet inconnu",
      fileName: file.title,
      timestamp: file.created_at,
    });
  });

  return activities
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

// Hash IP for privacy
export function hashIP(ip: string): string {
  // Simple hash function for anonymization
  let hash = 0;
  for (let i = 0; i < ip.length; i++) {
    const char = ip.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
}

export async function trackPageView(
  workspaceId: string,
  projectId: string,
  fileId: string | null,
  ipHash: string,
  userAgent: string | null,
  country: string | null,
  referrer: string | null
): Promise<void> {
  const supabase = await createClient();

  await supabase.from("page_views").insert({
    workspace_id: workspaceId,
    project_id: projectId,
    file_id: fileId,
    viewer_ip_hash: ipHash,
    user_agent: userAgent,
    country: country,
    referrer: referrer,
  });
}

// Export analytics data to CSV format
export async function exportAnalyticsCSV(
  workspaceId: string,
  period: Period
): Promise<string> {
  const dailyStats = await getDailyStats(workspaceId, period);

  const headers = ["Date", "Vues", "Visiteurs uniques", "Annotations"];
  const rows = dailyStats.map((stat) => [
    stat.date,
    stat.views.toString(),
    stat.uniqueVisitors.toString(),
    stat.annotations.toString(),
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");

  return csvContent;
}
