"use client";

import type { MetricType, ReportData } from "@/lib/reports-types";
import { calculateMetricValue } from "@/lib/reports-types";

interface StatWidgetProps {
  title: string;
  metric: MetricType;
  data: ReportData;
  settings?: {
    showTrend?: boolean;
    color?: string;
  };
}

const metricIcons: Partial<Record<MetricType, React.ReactNode>> = {
  total_views: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M10 4C5.5 4 2 10 2 10s3.5 6 8 6 8-6 8-6-3.5-6-8-6z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  unique_visitors: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="6" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  ),
  total_annotations: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M3 14.5V17h2.5L14 8.5 11.5 6 3 14.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M11.5 6l2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="15" cy="5" r="2" fill="currentColor" />
    </svg>
  ),
  resolution_rate: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M10 3v14M3 10h14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  files_approved: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M4 10l4 4 8-8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  files_rejected: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M5 5l10 10M15 5L5 15"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),
  files_pending: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 6v4l2.5 2.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

const metricColors: Partial<Record<MetricType, string>> = {
  total_views: "text-orange",
  unique_visitors: "text-blue-500",
  total_annotations: "text-purple-500",
  resolution_rate: "text-green-500",
  files_approved: "text-green-500",
  files_rejected: "text-red-500",
  files_pending: "text-amber-500",
};

const metricBgColors: Partial<Record<MetricType, string>> = {
  total_views: "bg-orange-muted",
  unique_visitors: "bg-blue-500/10",
  total_annotations: "bg-purple-500/10",
  resolution_rate: "bg-green-500/10",
  files_approved: "bg-green-500/10",
  files_rejected: "bg-red-500/10",
  files_pending: "bg-amber-500/10",
};

export default function StatWidget({ title, metric, data, settings }: StatWidgetProps) {
  const value = calculateMetricValue(metric, data);
  const icon = metricIcons[metric] || metricIcons.total_views;
  const colorClass = settings?.color || metricColors[metric] || "text-orange";
  const bgClass = metricBgColors[metric] || "bg-orange-muted";

  // Format value based on metric type
  const formatValue = (val: number): string => {
    if (metric === "resolution_rate" || metric.includes("rate")) {
      return `${val}%`;
    }
    if (val >= 1000000) {
      return `${(val / 1000000).toFixed(1)}M`;
    }
    if (val >= 1000) {
      return `${(val / 1000).toFixed(1)}K`;
    }
    return val.toLocaleString("fr-FR");
  };

  // Calculate trend (mock data for now - would need real implementation)
  const trend = settings?.showTrend
    ? {
        value: Math.floor(Math.random() * 30) - 10,
        isPositive: Math.random() > 0.3,
      }
    : null;

  return (
    <div className="h-full p-4 flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl ${bgClass} flex items-center justify-center ${colorClass}`}>
          {icon}
        </div>
        {trend && (
          <div
            className={`flex items-center gap-1 text-sm font-medium ${
              trend.isPositive ? "text-green-500" : "text-red-500"
            }`}
          >
            {trend.isPositive ? (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="shrink-0">
                <path
                  d="M7 11V3M7 3L3 7M7 3L11 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="shrink-0">
                <path
                  d="M7 3V11M7 11L3 7M7 11L11 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            <span>{Math.abs(trend.value)}%</span>
          </div>
        )}
      </div>

      <div>
        <p className="text-2xl sm:text-3xl font-bold text-text">{formatValue(value)}</p>
        <p className="text-sm text-text-secondary mt-1">{title}</p>
      </div>
    </div>
  );
}
