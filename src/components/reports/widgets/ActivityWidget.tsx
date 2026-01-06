"use client";

import { useMemo } from "react";
import type { ReportData } from "@/lib/reports-types";

interface ActivityWidgetProps {
  title: string;
  data: ReportData;
  settings?: {
    limit?: number;
  };
}

interface ActivityItem {
  id: string;
  type: "view" | "annotation" | "file" | "approval";
  title: string;
  subtitle: string;
  timestamp: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
}

export default function ActivityWidget({ title, data, settings }: ActivityWidgetProps) {
  const limit = settings?.limit || 10;

  // Generate activity items from various data sources
  const activities = useMemo<ActivityItem[]>(() => {
    const items: ActivityItem[] = [];

    // Add activities from daily stats (last few days with activity)
    data.dailyStats
      .filter((stat) => stat.views > 0 || stat.annotations > 0)
      .slice(-5)
      .reverse()
      .forEach((stat, index) => {
        if (stat.views > 0) {
          items.push({
            id: `view-${stat.date}`,
            type: "view",
            title: `${stat.views} vue${stat.views > 1 ? "s" : ""} enregistree${stat.views > 1 ? "s" : ""}`,
            subtitle: formatDate(stat.date),
            timestamp: stat.date,
            icon: (
              <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
                <path
                  d="M10 4C5.5 4 2 10 2 10s3.5 6 8 6 8-6 8-6-3.5-6-8-6z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="10" cy="10" r="2" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            ),
            iconBg: "bg-blue-500/10",
            iconColor: "text-blue-500",
          });
        }

        if (stat.annotations > 0) {
          items.push({
            id: `annotation-${stat.date}`,
            type: "annotation",
            title: `${stat.annotations} annotation${stat.annotations > 1 ? "s" : ""} ajoutee${stat.annotations > 1 ? "s" : ""}`,
            subtitle: formatDate(stat.date),
            timestamp: stat.date,
            icon: (
              <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
                <path
                  d="M17 10c0-3.87-3.13-7-7-7s-7 3.13-7 7c0 1.5.47 2.89 1.27 4.03L3 17l2.97-1.27A6.94 6.94 0 0010 17c3.87 0 7-3.13 7-7z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ),
            iconBg: "bg-orange-muted",
            iconColor: "text-orange",
          });
        }
      });

    // Add top projects as "file" activity
    data.topProjects.slice(0, 3).forEach((project, index) => {
      items.push({
        id: `project-${project.projectId}`,
        type: "file",
        title: `Projet "${project.projectName}" actif`,
        subtitle: `${project.totalViews} vues, ${project.uniqueVisitors} visiteurs`,
        timestamp: new Date(Date.now() - index * 24 * 60 * 60 * 1000).toISOString(),
        icon: (
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
            <path
              d="M18 16V6a2 2 0 00-2-2H8L6 2H4a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ),
        iconBg: "bg-purple-500/10",
        iconColor: "text-purple-500",
      });
    });

    // Add collaborator activities
    data.collaboratorStats.slice(0, 2).forEach((collab) => {
      if (collab.annotationsCount > 0) {
        items.push({
          id: `collab-${collab.userId}`,
          type: "annotation",
          title: `${collab.name} a ajoute ${collab.annotationsCount} annotation${collab.annotationsCount > 1 ? "s" : ""}`,
          subtitle: collab.email,
          timestamp: new Date().toISOString(),
          icon: (
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="6" r="3" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          ),
          iconBg: "bg-green-500/10",
          iconColor: "text-green-500",
        });
      }
    });

    return items.slice(0, limit);
  }, [data, limit]);

  if (activities.length === 0) {
    return (
      <div className="h-full p-4 flex flex-col">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-text">{title}</h3>
        </div>
        <div className="flex-1 flex items-center justify-center text-text-muted">
          <div className="text-center">
            <svg
              width="40"
              height="40"
              viewBox="0 0 48 48"
              fill="none"
              className="mx-auto mb-2 opacity-50"
            >
              <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="2" />
              <path
                d="M24 14v10l6 4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="text-sm">Aucune activite recente</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full p-4 flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-text">{title}</h3>
        <p className="text-xs text-text-muted mt-0.5">Dernieres activites</p>
      </div>

      <div className="flex-1 overflow-auto space-y-3">
        {activities.map((activity, index) => (
          <div key={activity.id} className="relative flex gap-3">
            {/* Timeline line */}
            {index < activities.length - 1 && (
              <div className="absolute left-[14px] top-8 w-[2px] h-[calc(100%-16px)] bg-border" />
            )}

            {/* Icon */}
            <div
              className={`w-7 h-7 rounded-lg ${activity.iconBg} flex items-center justify-center shrink-0 ${activity.iconColor}`}
            >
              {activity.icon}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-sm text-text line-clamp-1">{activity.title}</p>
              <p className="text-xs text-text-muted mt-0.5">{activity.subtitle}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffTime = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) return `Il y a ${diffDays} jours`;

  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
