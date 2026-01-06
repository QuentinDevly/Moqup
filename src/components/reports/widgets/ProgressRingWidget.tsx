"use client";

import { useMemo } from "react";
import type { MetricType, ReportData } from "@/lib/reports-types";
import { calculateMetricValue } from "@/lib/reports-types";

interface ProgressRingWidgetProps {
  title: string;
  metric: MetricType;
  data: ReportData;
  settings?: {
    goal?: number;
    goalLabel?: string;
    color?: string;
  };
}

export default function ProgressRingWidget({
  title,
  metric,
  data,
  settings,
}: ProgressRingWidgetProps) {
  const value = calculateMetricValue(metric, data);
  const goal = settings?.goal || 100;
  const progress = Math.min(100, Math.round((value / goal) * 100));

  // Calculate stroke dash offset for the progress ring
  const { circumference, offset, status } = useMemo(() => {
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (progress / 100) * circumference;

    let status: "success" | "warning" | "danger" = "success";
    if (progress < 50) status = "danger";
    else if (progress < 75) status = "warning";

    return { circumference, offset, status };
  }, [progress]);

  const statusColors = {
    success: {
      ring: "#22c55e",
      bg: "bg-green-500/10",
      text: "text-green-500",
    },
    warning: {
      ring: "#f59e0b",
      bg: "bg-amber-500/10",
      text: "text-amber-500",
    },
    danger: {
      ring: "#ef4444",
      bg: "bg-red-500/10",
      text: "text-red-500",
    },
  };

  const colors = statusColors[status];

  return (
    <div className="h-full p-4 flex flex-col">
      <div className="mb-2">
        <h3 className="text-base font-semibold text-text">{title}</h3>
        {settings?.goalLabel && (
          <p className="text-xs text-text-muted mt-0.5">{settings.goalLabel}</p>
        )}
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="relative">
          {/* Background ring */}
          <svg width="100" height="100" className="transform -rotate-90">
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="var(--border)"
              strokeWidth="8"
            />
            {/* Progress ring */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke={colors.ring}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-1000 ease-out"
            />
          </svg>

          {/* Center text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-2xl font-bold ${colors.text}`}>{value}%</span>
          </div>
        </div>
      </div>

      {/* Goal indicator */}
      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="text-text-muted">Objectif</span>
        <span className={`font-medium ${progress >= 100 ? "text-green-500" : "text-text-secondary"}`}>
          {goal}%
          {progress >= 100 && (
            <svg
              className="inline-block ml-1 w-3 h-3 text-green-500"
              viewBox="0 0 12 12"
              fill="none"
            >
              <path
                d="M2 6l3 3 5-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
      </div>

      {/* Progress bar */}
      <div className="mt-2 w-full h-1.5 bg-bg-subtle rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${progress}%`,
            backgroundColor: colors.ring,
          }}
        />
      </div>
    </div>
  );
}
