// =====================================================
// REPORTS LIBRARY - CLIENT SAFE TYPES & UTILITIES
// Types, constants, and pure functions (no server imports)
// =====================================================

import type {
  AnalyticsOverview,
  DailyStat,
  TopProject,
  AnnotationStatusBreakdown,
} from "@/types/database";

// Period type (re-exported from analytics for convenience)
export type Period = "7d" | "30d" | "90d" | "all";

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
// PURE UTILITY FUNCTIONS (no server calls)
// ============================================================================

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

// Metric labels for display
export const METRIC_LABELS: Record<MetricType, string> = {
  total_views: "Total des vues",
  unique_visitors: "Visiteurs uniques",
  total_annotations: "Annotations",
  annotations_per_day: "Annotations/jour",
  resolution_rate: "Taux de resolution",
  avg_response_time: "Temps de reponse moyen",
  files_approved: "Fichiers approuves",
  files_rejected: "Fichiers rejetes",
  files_pending: "Fichiers en attente",
  activity_by_collaborator: "Activite par collaborateur",
  top_clients: "Top clients",
  views_by_project: "Vues par projet",
  views_trend: "Tendance des vues",
  annotations_trend: "Tendance des annotations",
  time_spent: "Temps passe",
  activity_heatmap: "Heatmap d'activite",
};

// Widget type labels for display
export const WIDGET_TYPE_LABELS: Record<WidgetType, string> = {
  stat: "Statistique",
  line_chart: "Graphique en ligne",
  bar_chart: "Graphique en barres",
  pie_chart: "Camembert",
  table: "Tableau",
  heatmap: "Heatmap",
  progress_ring: "Anneau de progression",
  activity_feed: "Fil d'activite",
};

// Frequency labels
export const FREQUENCY_LABELS: Record<ReportFrequency, string> = {
  daily: "Quotidien",
  weekly: "Hebdomadaire",
  monthly: "Mensuel",
  project_end: "Fin de projet",
};

// Period labels
export const PERIOD_LABELS: Record<Period, string> = {
  "7d": "7 derniers jours",
  "30d": "30 derniers jours",
  "90d": "90 derniers jours",
  all: "Tout l'historique",
};
