"use client";

import { useMemo } from "react";
import type { PresenceUser } from "@/hooks/usePresence";

interface ViewersBadgeProps {
  viewers: PresenceUser[];
  maxAvatars?: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export default function ViewersBadge({
  viewers,
  maxAvatars = 3,
  size = "md",
  showLabel = true,
  className = "",
}: ViewersBadgeProps) {
  const sizeClasses = {
    sm: {
      avatar: "w-5 h-5 text-[10px]",
      spacing: "-space-x-1.5",
      badge: "text-xs px-2 py-0.5",
    },
    md: {
      avatar: "w-6 h-6 text-xs",
      spacing: "-space-x-2",
      badge: "text-sm px-2.5 py-1",
    },
    lg: {
      avatar: "w-8 h-8 text-sm",
      spacing: "-space-x-2.5",
      badge: "text-base px-3 py-1.5",
    },
  };

  const visibleViewers = useMemo(
    () => viewers.slice(0, maxAvatars),
    [viewers, maxAvatars]
  );
  const extraCount = viewers.length - maxAvatars;
  const totalCount = viewers.length + 1; // +1 for current user

  // Get initials from name
  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  if (viewers.length === 0 && !showLabel) {
    return null;
  }

  return (
    <div
      className={`flex items-center gap-2 bg-bg-elevated/80 backdrop-blur-sm border border-border rounded-full ${sizeClasses[size].badge} ${className}`}
    >
      {/* Eye icon */}
      <svg
        className="w-4 h-4 text-text-muted"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
        />
      </svg>

      {/* Avatars stack */}
      {viewers.length > 0 && (
        <div className={`flex ${sizeClasses[size].spacing}`}>
          {visibleViewers.map((viewer) => (
            <div
              key={viewer.id}
              className={`${sizeClasses[size].avatar} rounded-full flex items-center justify-center font-medium border-2 border-bg-elevated`}
              style={{
                backgroundColor: viewer.color,
                color: "#ffffff",
              }}
              title={viewer.name}
            >
              {viewer.avatarUrl ? (
                <img
                  src={viewer.avatarUrl}
                  alt={viewer.name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                getInitials(viewer.name)
              )}
            </div>
          ))}
          {extraCount > 0 && (
            <div
              className={`${sizeClasses[size].avatar} rounded-full flex items-center justify-center font-medium border-2 border-bg-elevated bg-bg-subtle text-text-muted`}
            >
              +{extraCount}
            </div>
          )}
        </div>
      )}

      {/* Label */}
      {showLabel && (
        <span className="text-text-muted whitespace-nowrap">
          {totalCount === 1
            ? "Vous seul"
            : totalCount === 2
            ? "2 personnes"
            : `${totalCount} personnes`}{" "}
          {totalCount === 1 ? "regardez" : "regardent"} ce fichier
        </span>
      )}
    </div>
  );
}

// Compact version for tight spaces
interface ViewersBadgeCompactProps {
  viewerCount: number;
  className?: string;
}

export function ViewersBadgeCompact({
  viewerCount,
  className = "",
}: ViewersBadgeCompactProps) {
  return (
    <div
      className={`flex items-center gap-1.5 bg-bg-elevated/80 backdrop-blur-sm border border-border rounded-full px-2 py-1 text-xs ${className}`}
    >
      <svg
        className="w-3.5 h-3.5 text-text-muted"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
        />
      </svg>
      <span className="text-text-muted font-medium">{viewerCount}</span>
    </div>
  );
}

// Live dot indicator showing real-time activity
interface LiveIndicatorProps {
  isLive?: boolean;
  className?: string;
}

export function LiveIndicator({ isLive = true, className = "" }: LiveIndicatorProps) {
  if (!isLive) return null;

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <span className="relative flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
      </span>
      <span className="text-xs font-medium text-green-600 uppercase tracking-wide">
        Live
      </span>
    </div>
  );
}
