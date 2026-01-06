"use client";

import { useState } from "react";
import Link from "next/link";
import type { Activity, ActivityType, ActivityWithProject } from "@/types/database";
import {
  formatRelativeTime,
  getActivityDescription,
  getActivityIcon,
  getActivityLabel,
} from "@/lib/activity";

interface ActivityFeedProps {
  activities: ActivityWithProject[];
  loading?: boolean;
  showProject?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

// SVG Icons for activity types
function ActivityIcon({ type }: { type: ActivityType }) {
  const { bgColor, color } = getActivityIcon(type);

  const icons: Record<ActivityType, React.ReactNode> = {
    project_created: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        <line x1="12" y1="11" x2="12" y2="17" />
        <line x1="9" y1="14" x2="15" y2="14" />
      </svg>
    ),
    file_uploaded: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
    file_deleted: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <line x1="10" y1="11" x2="10" y2="17" />
        <line x1="14" y1="11" x2="14" y2="17" />
      </svg>
    ),
    annotation_added: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
    annotation_replied: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 17 4 12 9 7" />
        <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
      </svg>
    ),
    annotation_status_changed: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    ),
    project_shared: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
      </svg>
    ),
    client_viewed: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  };

  return (
    <div className={`w-9 h-9 rounded-xl ${bgColor} flex items-center justify-center shrink-0 ${color}`}>
      {icons[type]}
    </div>
  );
}

// Actor avatar with initial
function ActorAvatar({ name, email }: { name: string; email?: string | null }) {
  const initial = name.charAt(0).toUpperCase();

  // Generate consistent color from name
  const colors = [
    "bg-orange/20 text-orange",
    "bg-blue-500/20 text-blue-500",
    "bg-purple-500/20 text-purple-500",
    "bg-emerald-500/20 text-emerald-500",
    "bg-pink-500/20 text-pink-500",
    "bg-amber-500/20 text-amber-500",
  ];
  const colorIndex = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;

  return (
    <div
      className={`w-8 h-8 rounded-full ${colors[colorIndex]} flex items-center justify-center text-xs font-bold`}
      title={email || name}
    >
      {initial}
    </div>
  );
}

// Single activity item
function ActivityItem({
  activity,
  showProject,
  isLast,
}: {
  activity: ActivityWithProject;
  showProject: boolean;
  isLast: boolean;
}) {
  const metadata = activity.metadata as Record<string, unknown> | null;

  return (
    <div className="relative flex gap-4 pb-6 group">
      {/* Timeline line */}
      {!isLast && (
        <div className="absolute left-[18px] top-10 w-[2px] h-[calc(100%-28px)] bg-border group-hover:bg-orange/30 transition-colors" />
      )}

      {/* Icon */}
      <ActivityIcon type={activity.type} />

      {/* Content */}
      <div className="flex-1 min-w-0 pt-0.5">
        <div className="flex items-start justify-between gap-3 mb-1">
          <div className="flex items-center gap-2 min-w-0">
            <ActorAvatar name={activity.actor_name} email={activity.actor_email} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-text truncate">
                {getActivityDescription(activity.type, activity.actor_name, metadata || undefined)}
              </p>
              {showProject && activity.project && (
                <Link
                  href={`/projects/${activity.project_id}`}
                  className="text-xs text-orange hover:underline"
                >
                  {activity.project.name}
                </Link>
              )}
            </div>
          </div>
          <span className="text-xs text-text-muted whitespace-nowrap shrink-0">
            {formatRelativeTime(activity.created_at)}
          </span>
        </div>

        {/* Additional metadata preview */}
        {metadata && typeof metadata.annotationComment === "string" && metadata.annotationComment && (
          <div className="mt-2 ml-10 p-3 bg-bg-subtle rounded-lg border border-border/50">
            <p className="text-xs text-text-secondary line-clamp-2">
              &ldquo;{metadata.annotationComment}&rdquo;
            </p>
          </div>
        )}

        {metadata && typeof metadata.fileName === "string" && metadata.fileName && activity.type !== "annotation_added" && (
          <div className="mt-1 ml-10">
            <span className="text-xs text-text-muted bg-bg-subtle px-2 py-1 rounded-md inline-flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                <polyline points="13 2 13 9 20 9" />
              </svg>
              {metadata.fileName}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// Loading skeleton
function ActivitySkeleton() {
  return (
    <div className="flex gap-4 pb-6 animate-pulse">
      <div className="w-9 h-9 rounded-xl bg-bg-subtle" />
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-bg-subtle" />
          <div className="h-4 w-48 bg-bg-subtle rounded" />
        </div>
        <div className="h-3 w-32 bg-bg-subtle rounded ml-10" />
      </div>
      <div className="h-3 w-16 bg-bg-subtle rounded" />
    </div>
  );
}

// Empty state
function EmptyState() {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-orange-muted rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-[0_4px_20px_rgba(255,102,0,0.15)]">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      </div>
      <h3 className="font-semibold text-lg mb-1">Aucune activite</h3>
      <p className="text-text-muted text-sm">
        L&apos;historique des actions apparaitra ici
      </p>
    </div>
  );
}

export default function ActivityFeed({
  activities,
  loading = false,
  showProject = false,
  onLoadMore,
  hasMore = false,
}: ActivityFeedProps) {
  if (loading && activities.length === 0) {
    return (
      <div className="space-y-0">
        {[...Array(5)].map((_, i) => (
          <ActivitySkeleton key={i} />
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return <EmptyState />;
  }

  return (
    <div>
      {/* Activity List */}
      <div>
        {activities.map((activity, index) => (
          <ActivityItem
            key={activity.id}
            activity={activity}
            showProject={showProject}
            isLast={index === activities.length - 1}
          />
        ))}
      </div>

      {/* Load More */}
      {hasMore && onLoadMore && (
        <div className="text-center pt-4">
          <button
            onClick={onLoadMore}
            disabled={loading}
            className="text-sm text-orange hover:text-orange-hover font-medium transition-colors disabled:opacity-50"
          >
            {loading ? "Chargement..." : "Voir plus d'activites"}
          </button>
        </div>
      )}

      {/* Loading indicator when fetching more */}
      {loading && activities.length > 0 && (
        <div className="pt-4">
          <ActivitySkeleton />
        </div>
      )}
    </div>
  );
}

// Compact version for dashboard widget
export function ActivityFeedCompact({
  activities,
  loading = false,
}: {
  activities: ActivityWithProject[];
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center gap-3 animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-bg-subtle" />
            <div className="flex-1">
              <div className="h-3 w-full bg-bg-subtle rounded mb-1.5" />
              <div className="h-2 w-24 bg-bg-subtle rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-text-muted text-sm">Aucune activite recente</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.map((activity) => {
        const metadata = activity.metadata as Record<string, unknown> | null;
        const { bgColor, color } = getActivityIcon(activity.type);

        return (
          <Link
            key={activity.id}
            href={`/projects/${activity.project_id}`}
            className="flex items-center gap-3 p-2 -mx-2 rounded-lg hover:bg-bg-subtle transition-colors group"
          >
            <div className={`w-8 h-8 rounded-lg ${bgColor} flex items-center justify-center shrink-0 ${color}`}>
              <ActivityIcon type={activity.type} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-text truncate group-hover:text-orange transition-colors">
                {getActivityDescription(activity.type, activity.actor_name, metadata || undefined)}
              </p>
              <div className="flex items-center gap-2 text-xs text-text-muted">
                {activity.project && (
                  <>
                    <span className="truncate">{activity.project.name}</span>
                    <span>-</span>
                  </>
                )}
                <span>{formatRelativeTime(activity.created_at)}</span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
