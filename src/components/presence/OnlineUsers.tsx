"use client";

import { useState, useMemo } from "react";
import type { PresenceUser } from "@/hooks/usePresence";

interface OnlineUsersProps {
  users: PresenceUser[];
  maxVisible?: number;
  size?: "sm" | "md" | "lg";
  brandColor?: string;
  showActivityTime?: boolean;
}

// Format relative time (e.g., "il y a 2 min")
function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (seconds < 30) {
    return "a l'instant";
  } else if (seconds < 60) {
    return `il y a ${seconds}s`;
  } else if (minutes < 60) {
    return `il y a ${minutes} min`;
  } else if (hours < 24) {
    return `il y a ${hours}h`;
  } else {
    return `il y a ${Math.floor(hours / 24)}j`;
  }
}

export default function OnlineUsers({
  users,
  maxVisible = 5,
  size = "md",
  brandColor = "#ff6600",
  showActivityTime = true,
}: OnlineUsersProps) {
  const [showTooltip, setShowTooltip] = useState<string | null>(null);
  const [showOverflowList, setShowOverflowList] = useState(false);

  const sizeClasses = {
    sm: "w-6 h-6 text-xs",
    md: "w-8 h-8 text-sm",
    lg: "w-10 h-10 text-base",
  };

  const visibleUsers = useMemo(() => users.slice(0, maxVisible), [users, maxVisible]);
  const overflowUsers = useMemo(() => users.slice(maxVisible), [users, maxVisible]);
  const overflowCount = overflowUsers.length;

  // Get initials from name
  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  if (users.length === 0) {
    return null;
  }

  return (
    <div className="relative flex items-center">
      {/* User avatars */}
      <div className="flex -space-x-2">
        {visibleUsers.map((user) => (
          <div
            key={user.id}
            className="relative"
            onMouseEnter={() => setShowTooltip(user.id)}
            onMouseLeave={() => setShowTooltip(null)}
          >
            {/* Avatar */}
            <div
              className={`${sizeClasses[size]} rounded-full flex items-center justify-center font-medium border-2 border-bg transition-transform hover:scale-110 hover:z-10 cursor-pointer`}
              style={{
                backgroundColor: user.color,
                color: "#ffffff",
              }}
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                getInitials(user.name)
              )}
            </div>

            {/* Online indicator (green dot) */}
            <span
              className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-bg"
              style={{ backgroundColor: "#00d26a" }}
            />

            {/* Typing indicator */}
            {user.isTyping && (
              <span
                className="absolute -top-1 -right-1 w-3 h-3 rounded-full flex items-center justify-center animate-pulse"
                style={{ backgroundColor: brandColor }}
              >
                <span className="text-[8px] text-white font-bold">...</span>
              </span>
            )}

            {/* Tooltip with last activity */}
            {showTooltip === user.id && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50">
                <div className="bg-bg-elevated border border-border rounded-lg shadow-xl px-3 py-2 whitespace-nowrap">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium text-text text-sm">{user.name}</p>
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: "#00d26a" }}
                    />
                  </div>
                  {user.email && (
                    <p className="text-text-muted text-xs">{user.email}</p>
                  )}
                  {showActivityTime && (
                    <p className="text-text-muted text-xs mt-1 flex items-center gap-1">
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12,6 12,12 16,14" />
                      </svg>
                      Derniere activite: {formatRelativeTime(user.lastSeen)}
                    </p>
                  )}
                  {user.isTyping && (
                    <p className="text-xs mt-1 flex items-center gap-1" style={{ color: brandColor }}>
                      <span className="flex gap-0.5">
                        <span
                          className="w-1 h-1 rounded-full animate-bounce"
                          style={{ backgroundColor: brandColor, animationDelay: "0ms" }}
                        />
                        <span
                          className="w-1 h-1 rounded-full animate-bounce"
                          style={{ backgroundColor: brandColor, animationDelay: "150ms" }}
                        />
                        <span
                          className="w-1 h-1 rounded-full animate-bounce"
                          style={{ backgroundColor: brandColor, animationDelay: "300ms" }}
                        />
                      </span>
                      En train d'ecrire...
                    </p>
                  )}
                </div>
                {/* Arrow */}
                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1">
                  <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-border" />
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Overflow indicator */}
        {overflowCount > 0 && (
          <div
            className="relative"
            onMouseEnter={() => setShowOverflowList(true)}
            onMouseLeave={() => setShowOverflowList(false)}
          >
            <button
              className={`${sizeClasses[size]} rounded-full flex items-center justify-center font-medium border-2 border-bg bg-bg-elevated text-text-muted hover:bg-bg-subtle transition-all hover:scale-110 hover:z-10`}
            >
              +{overflowCount}
            </button>

            {/* Overflow tooltip */}
            {showOverflowList && (
              <div className="absolute top-full right-0 mt-2 z-50">
                <div className="bg-bg-elevated border border-border rounded-lg shadow-xl py-2 min-w-[200px]">
                  <p className="px-3 py-1 text-xs text-text-muted font-medium border-b border-border mb-1">
                    +{overflowCount} autres personnes
                  </p>
                  <div className="max-h-48 overflow-y-auto">
                    {overflowUsers.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center gap-2 px-3 py-1.5 hover:bg-bg-subtle"
                      >
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium"
                          style={{
                            backgroundColor: user.color,
                            color: "#ffffff",
                          }}
                        >
                          {user.avatarUrl ? (
                            <img
                              src={user.avatarUrl}
                              alt={user.name}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            getInitials(user.name)
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-text truncate">{user.name}</p>
                          {showActivityTime && (
                            <p className="text-xs text-text-muted">
                              {formatRelativeTime(user.lastSeen)}
                            </p>
                          )}
                          {user.isTyping && (
                            <p className="text-xs" style={{ color: brandColor }}>
                              En train d'ecrire...
                            </p>
                          )}
                        </div>
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: "#00d26a" }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Online count label */}
      <span className="ml-3 text-sm text-text-muted">
        {users.length} en ligne
      </span>
    </div>
  );
}

// Header variant with smaller avatars and integrated online indicator
interface OnlineUsersHeaderProps {
  users: PresenceUser[];
  maxVisible?: number;
  brandColor?: string;
}

export function OnlineUsersHeader({
  users,
  maxVisible = 4,
  brandColor = "#ff6600",
}: OnlineUsersHeaderProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const visibleUsers = useMemo(() => users.slice(0, maxVisible), [users, maxVisible]);
  const hasMore = users.length > maxVisible;

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  if (users.length === 0) {
    return null;
  }

  return (
    <div
      className="relative flex items-center"
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      <div className="flex -space-x-1.5">
        {visibleUsers.map((user) => (
          <div
            key={user.id}
            className="relative w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-medium border-2 border-bg-elevated transition-transform hover:scale-110 hover:z-10"
            style={{
              backgroundColor: user.color,
              color: "#ffffff",
            }}
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              getInitials(user.name)
            )}
            {/* Online dot */}
            <span
              className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-bg-elevated"
              style={{ backgroundColor: "#00d26a" }}
            />
          </div>
        ))}
        {hasMore && (
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-medium border-2 border-bg-elevated bg-bg-subtle text-text-muted">
            +{users.length - maxVisible}
          </div>
        )}
      </div>

      {/* Expanded list */}
      {isExpanded && (
        <div className="absolute top-full right-0 mt-2 z-50">
          <div className="bg-bg-elevated border border-border rounded-lg shadow-xl py-2 min-w-[220px]">
            <p className="px-3 py-1 text-xs text-text-muted font-medium border-b border-border mb-1">
              {users.length} {users.length === 1 ? "personne" : "personnes"} en ligne
            </p>
            <div className="max-h-64 overflow-y-auto">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-bg-subtle"
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium relative"
                    style={{
                      backgroundColor: user.color,
                      color: "#ffffff",
                    }}
                  >
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      getInitials(user.name)
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text truncate">{user.name}</p>
                    <p className="text-xs text-text-muted">
                      {formatRelativeTime(user.lastSeen)}
                    </p>
                  </div>
                  {user.isTyping ? (
                    <span className="flex gap-0.5">
                      <span
                        className="w-1 h-1 rounded-full animate-bounce"
                        style={{ backgroundColor: brandColor, animationDelay: "0ms" }}
                      />
                      <span
                        className="w-1 h-1 rounded-full animate-bounce"
                        style={{ backgroundColor: brandColor, animationDelay: "150ms" }}
                      />
                      <span
                        className="w-1 h-1 rounded-full animate-bounce"
                        style={{ backgroundColor: brandColor, animationDelay: "300ms" }}
                      />
                    </span>
                  ) : (
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: "#00d26a" }}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
