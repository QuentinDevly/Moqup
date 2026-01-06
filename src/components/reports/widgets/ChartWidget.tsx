"use client";

import { LineChart, BarChart, PieChart } from "@/components/charts";
import type { MetricType, ReportData } from "@/lib/reports-types";

interface ChartWidgetProps {
  title: string;
  type: "line_chart" | "bar_chart" | "pie_chart";
  metric: MetricType;
  data: ReportData;
  settings?: {
    showLegend?: boolean;
    limit?: number;
    color?: string;
  };
}

export default function ChartWidget({ title, type, metric, data, settings }: ChartWidgetProps) {
  // Prepare chart data based on metric
  const prepareLineChartData = () => {
    return data.dailyStats.map((stat) => ({
      date: stat.date,
      Vues: stat.views,
      Visiteurs: stat.uniqueVisitors,
      Annotations: stat.annotations,
    }));
  };

  const prepareBarChartData = () => {
    const limit = settings?.limit || 5;
    return data.topProjects.slice(0, limit).map((project) => ({
      name:
        project.projectName.length > 15
          ? project.projectName.substring(0, 15) + "..."
          : project.projectName,
      fullName: project.projectName,
      vues: project.totalViews,
      visiteurs: project.uniqueVisitors,
    }));
  };

  const preparePieChartData = () => {
    if (metric === "resolution_rate") {
      return [
        {
          name: "En attente",
          value: data.annotationBreakdown.pending,
          color: "#ff6600",
        },
        {
          name: "Resolues",
          value: data.annotationBreakdown.resolved,
          color: "#22c55e",
        },
      ];
    }

    // File status breakdown (mock data)
    return [
      { name: "Approuves", value: 45, color: "#22c55e" },
      { name: "En attente", value: 30, color: "#ff6600" },
      { name: "Rejetes", value: 10, color: "#ef4444" },
      { name: "Brouillons", value: 15, color: "#6b7280" },
    ];
  };

  const renderChart = () => {
    const height = "100%";

    switch (type) {
      case "line_chart":
        const lineData = prepareLineChartData();
        if (lineData.length === 0) {
          return <EmptyState message="Aucune donnee disponible" />;
        }
        return (
          <div className="h-[calc(100%-60px)]">
            <LineChart
              data={lineData}
              xAxisKey="date"
              height={250}
              showLegend={settings?.showLegend ?? true}
              lines={[
                { dataKey: "Vues", name: "Vues", color: "#ff6600" },
                { dataKey: "Visiteurs", name: "Visiteurs", color: "#3b82f6" },
                { dataKey: "Annotations", name: "Annotations", color: "#22c55e" },
              ]}
            />
          </div>
        );

      case "bar_chart":
        const barData = prepareBarChartData();
        if (barData.length === 0) {
          return <EmptyState message="Aucun projet" />;
        }
        return (
          <div className="h-[calc(100%-60px)]">
            <BarChart
              data={barData}
              xAxisKey="name"
              height={250}
              horizontal={barData.length > 3}
              showLegend={settings?.showLegend ?? false}
              bars={[{ dataKey: "vues", name: "Vues", color: "#ff6600", radius: 6 }]}
            />
          </div>
        );

      case "pie_chart":
        const pieData = preparePieChartData();
        const total = pieData.reduce((sum, item) => sum + item.value, 0);
        if (total === 0) {
          return <EmptyState message="Aucune donnee" />;
        }
        return (
          <div className="h-[calc(100%-60px)]">
            <PieChart
              data={pieData}
              height={250}
              showLegend={settings?.showLegend ?? true}
              showLabels
              innerRadius={60}
              outerRadius={90}
            />
          </div>
        );

      default:
        return <EmptyState message="Type de graphique non supporte" />;
    }
  };

  return (
    <div className="h-full p-4 flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-text">{title}</h3>
        <p className="text-xs text-text-muted mt-0.5">
          {type === "line_chart" && "Evolution sur la periode"}
          {type === "bar_chart" && "Classement par vues"}
          {type === "pie_chart" && "Repartition actuelle"}
        </p>
      </div>
      <div className="flex-1 min-h-0">{renderChart()}</div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="h-full flex items-center justify-center text-text-muted">
      <div className="text-center">
        <svg
          width="40"
          height="40"
          viewBox="0 0 48 48"
          fill="none"
          className="mx-auto mb-2 opacity-50"
        >
          <path
            d="M6 38l10-14 8 10 12-16 6 8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p className="text-sm">{message}</p>
      </div>
    </div>
  );
}
