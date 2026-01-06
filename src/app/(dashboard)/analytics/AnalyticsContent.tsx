"use client";

import { Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { StatCard, LineChart, BarChart, PieChart } from "@/components/charts";
import type {
  AnalyticsOverview,
  AnalyticsTrend,
  DailyStat,
  TopProject,
  AnnotationStatusBreakdown,
} from "@/types/database";
import type { Period } from "@/lib/analytics";

interface AnalyticsContentProps {
  overview: AnalyticsOverview;
  trends: {
    views: AnalyticsTrend;
    visitors: AnalyticsTrend;
    annotations: AnalyticsTrend;
    files: AnalyticsTrend;
  };
  topProjects: TopProject[];
  dailyStats: DailyStat[];
  annotationBreakdown: AnnotationStatusBreakdown;
  currentPeriod: Period;
}

const periodLabels: Record<Period, string> = {
  "7d": "7 derniers jours",
  "30d": "30 derniers jours",
  "90d": "90 derniers jours",
  all: "Depuis le debut",
};

function PeriodSelector({ currentPeriod }: { currentPeriod: Period }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handlePeriodChange = useCallback((period: Period) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", period);
    router.push(`/analytics?${params.toString()}`);
  }, [router, searchParams]);

  return (
    <div className="flex items-center gap-2">
      {(["7d", "30d", "90d", "all"] as Period[]).map((period) => (
        <button
          key={period}
          onClick={() => handlePeriodChange(period)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            currentPeriod === period
              ? "bg-orange text-white shadow-[0_4px_12px_rgba(255,102,0,0.3)]"
              : "bg-bg-card text-text-secondary hover:text-text border border-border hover:border-orange/30"
          }`}
        >
          {periodLabels[period]}
        </button>
      ))}
    </div>
  );
}

export default function AnalyticsContent({
  overview,
  trends,
  topProjects,
  dailyStats,
  annotationBreakdown,
  currentPeriod,
}: AnalyticsContentProps) {

  // Prepare data for charts
  const lineChartData = dailyStats.map((stat) => ({
    date: stat.date,
    Vues: stat.views,
    Visiteurs: stat.uniqueVisitors,
    Annotations: stat.annotations,
  }));

  const topProjectsData = topProjects.map((project) => ({
    name:
      project.projectName.length > 20
        ? project.projectName.substring(0, 20) + "..."
        : project.projectName,
    fullName: project.projectName,
    views: project.totalViews,
    visitors: project.uniqueVisitors,
    projectId: project.projectId,
  }));

  const pieChartData = [
    {
      name: "En attente",
      value: annotationBreakdown.pending,
      color: "#ff6600",
    },
    {
      name: "Resolues",
      value: annotationBreakdown.resolved,
      color: "#22c55e",
    },
  ];

  return (
    <>
      {/* Header with period selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-headline mb-2">Analytics</h1>
          <p className="text-body text-text-secondary">
            Suivez les performances de vos projets
          </p>
        </div>

        <Suspense fallback={<div className="h-10 w-96 bg-bg-card rounded-lg animate-pulse" />}>
          <PeriodSelector currentPeriod={currentPeriod} />
        </Suspense>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard
          title="Total des vues"
          value={overview.totalViews}
          trend={trends.views}
          icon={
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M10 4C5.5 4 2 10 2 10s3.5 6 8 6 8-6 8-6-3.5-6-8-6z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx="10"
                cy="10"
                r="2.5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>
          }
        />
        <StatCard
          title="Visiteurs uniques"
          value={overview.uniqueVisitors}
          trend={trends.visitors}
          icon={
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle
                cx="10"
                cy="6"
                r="3"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          }
        />
        <StatCard
          title="Annotations"
          value={overview.totalAnnotations}
          trend={trends.annotations}
          icon={
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M3 14.5V17h2.5L14 8.5 11.5 6 3 14.5z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M11.5 6l2.5 2.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle cx="15" cy="5" r="2" fill="currentColor" />
            </svg>
          }
        />
        <StatCard
          title="Taux d'engagement"
          value={overview.engagementRate}
          suffix="%"
          description="Annotations / Vues"
          icon={
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M3 17l4-4 3 3 7-8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="14" cy="8" r="2" fill="currentColor" />
            </svg>
          }
        />
      </div>

      {/* Main Chart - Daily Stats */}
      <div className="card p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-title mb-1">Evolution des vues</h2>
            <p className="text-small text-text-secondary">
              Vues et visiteurs par jour
            </p>
          </div>
        </div>
        {dailyStats.length > 0 ? (
          <LineChart
            data={lineChartData}
            xAxisKey="date"
            height={350}
            lines={[
              { dataKey: "Vues", name: "Vues", color: "#ff6600" },
              { dataKey: "Visiteurs", name: "Visiteurs uniques", color: "#3b82f6" },
              { dataKey: "Annotations", name: "Annotations", color: "#22c55e" },
            ]}
          />
        ) : (
          <div className="h-[350px] flex items-center justify-center text-text-muted">
            <div className="text-center">
              <svg
                width="48"
                height="48"
                viewBox="0 0 48 48"
                fill="none"
                className="mx-auto mb-3 opacity-50"
              >
                <path
                  d="M6 38l10-14 8 10 12-16 6 8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p>Aucune donnee pour cette periode</p>
            </div>
          </div>
        )}
      </div>

      {/* Two column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Projects */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-title mb-1">Top 5 projets</h2>
              <p className="text-small text-text-secondary">Par nombre de vues</p>
            </div>
          </div>
          {topProjects.length > 0 ? (
            <>
              <BarChart
                data={topProjectsData}
                xAxisKey="name"
                height={250}
                horizontal
                bars={[
                  { dataKey: "views", name: "Vues", color: "#ff6600", radius: 6 },
                ]}
                showGrid={false}
              />
              {/* Project list with links */}
              <div className="mt-6 space-y-3">
                {topProjects.map((project, index) => (
                  <Link
                    key={project.projectId}
                    href={`/projects/${project.projectId}`}
                    className="flex items-center justify-between p-3 rounded-lg bg-bg hover:bg-orange-muted/50 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          index === 0
                            ? "bg-orange text-white"
                            : "bg-bg-card border border-border text-text-secondary"
                        }`}
                      >
                        {index + 1}
                      </span>
                      <span className="font-medium group-hover:text-orange transition-colors">
                        {project.projectName}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-text-secondary">
                      <span>{project.totalViews} vues</span>
                      <span className="text-text-muted">|</span>
                      <span>{project.uniqueVisitors} visiteurs</span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="text-text-muted group-hover:text-orange transition-colors"
                      >
                        <path
                          d="M6 4l4 4-4 4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-text-muted">
              <div className="text-center">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 48 48"
                  fill="none"
                  className="mx-auto mb-3 opacity-50"
                >
                  <rect
                    x="6"
                    y="8"
                    width="36"
                    height="32"
                    rx="4"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="M6 16h36"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
                <p>Aucun projet avec des vues</p>
              </div>
            </div>
          )}
        </div>

        {/* Annotation Status Breakdown */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-title mb-1">
                Statut des annotations
              </h2>
              <p className="text-small text-text-secondary">
                Repartition globale
              </p>
            </div>
          </div>
          <PieChart
            data={pieChartData}
            height={300}
            innerRadius={70}
            outerRadius={110}
            showLabels
          />

          {/* Stats summary */}
          <div className="grid grid-cols-2 gap-4 mt-6">
            <div className="p-4 rounded-xl bg-orange-muted/50 border border-orange/20">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-orange" />
                <span className="text-sm text-text-secondary">En attente</span>
              </div>
              <span className="text-2xl font-bold text-text">
                {annotationBreakdown.pending}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <span className="text-sm text-text-secondary">Resolues</span>
              </div>
              <span className="text-2xl font-bold text-text">
                {annotationBreakdown.resolved}
              </span>
            </div>
          </div>

          {/* Resolution rate */}
          {(annotationBreakdown.pending + annotationBreakdown.resolved) > 0 && (
            <div className="mt-6 p-4 rounded-xl bg-bg border border-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-text-secondary">
                  Taux de resolution
                </span>
                <span className="text-lg font-bold text-green-500">
                  {Math.round(
                    (annotationBreakdown.resolved /
                      (annotationBreakdown.pending +
                        annotationBreakdown.resolved)) *
                      100
                  )}
                  %
                </span>
              </div>
              <div className="w-full h-2 bg-bg-card rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.round(
                      (annotationBreakdown.resolved /
                        (annotationBreakdown.pending +
                          annotationBreakdown.resolved)) *
                        100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Export section */}
      <div className="mt-8 card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-title mb-1">Exporter les donnees</h2>
            <p className="text-small text-text-secondary">
              Telechargez un rapport CSV pour cette periode
            </p>
          </div>
          <a
            href={`/api/analytics?period=${currentPeriod}&format=csv`}
            download
            className="btn btn-secondary flex items-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M3 10v2a2 2 0 002 2h6a2 2 0 002-2v-2M8 2v8M8 10L5 7M8 10l3-3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Exporter CSV
          </a>
        </div>
      </div>
    </>
  );
}
