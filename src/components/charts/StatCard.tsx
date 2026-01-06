"use client";

import type { AnalyticsTrend } from "@/types/database";

interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  trend?: AnalyticsTrend;
  suffix?: string;
  description?: string;
}

export default function StatCard({
  title,
  value,
  icon,
  trend,
  suffix = "",
  description,
}: StatCardProps) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-bg-subtle flex items-center justify-center text-text-secondary">
          {icon}
        </div>
        {trend && (
          <span
            className={`text-xs font-medium px-2 py-1 rounded-full ${
              trend.isPositive
                ? "bg-success/10 text-success"
                : "bg-error/10 text-error"
            }`}
          >
            {trend.isPositive ? "+" : ""}{trend.percentChange}%
          </span>
        )}
      </div>

      <div className="mb-1">
        <span className="text-3xl font-semibold">
          {typeof value === "number" ? value.toLocaleString("fr-FR") : value}
        </span>
        {suffix && (
          <span className="text-text-muted text-lg ml-1">{suffix}</span>
        )}
      </div>

      <p className="text-sm text-text-secondary">{title}</p>

      {description && (
        <p className="text-xs text-text-muted mt-2">{description}</p>
      )}
    </div>
  );
}
