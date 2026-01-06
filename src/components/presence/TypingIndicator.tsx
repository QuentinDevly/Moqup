"use client";

import { useMemo } from "react";
import type { PresenceUser } from "@/hooks/usePresence";

interface TypingIndicatorProps {
  users: PresenceUser[];
  annotationId?: string; // If provided, only show users typing in this annotation
  brandColor?: string;
  className?: string;
}

export default function TypingIndicator({
  users,
  annotationId,
  brandColor = "#ff6600",
  className = "",
}: TypingIndicatorProps) {
  // Filter users who are typing (optionally in a specific annotation)
  const typingUsers = useMemo(() => {
    return users.filter((user) => {
      if (!user.isTyping) return false;
      if (annotationId && user.typingIn !== annotationId) return false;
      return true;
    });
  }, [users, annotationId]);

  if (typingUsers.length === 0) {
    return null;
  }

  // Format the typing message
  const getMessage = () => {
    if (typingUsers.length === 1) {
      return `${typingUsers[0].name} est en train d'ecrire`;
    }
    if (typingUsers.length === 2) {
      return `${typingUsers[0].name} et ${typingUsers[1].name} sont en train d'ecrire`;
    }
    return `${typingUsers[0].name} et ${typingUsers.length - 1} autres sont en train d'ecrire`;
  };

  // Get initials from name
  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div
      className={`flex items-center gap-2 text-sm animate-fadeIn ${className}`}
      style={{ color: brandColor }}
    >
      {/* User avatars (max 3) */}
      <div className="flex -space-x-1.5">
        {typingUsers.slice(0, 3).map((user) => (
          <div
            key={user.id}
            className="w-5 h-5 rounded-full border border-bg-card flex items-center justify-center text-[10px] font-medium text-white"
            style={{ backgroundColor: user.color }}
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
        ))}
      </div>

      {/* Message */}
      <span className="text-text-muted">{getMessage()}</span>

      {/* Animated dots */}
      <TypingDots color={brandColor} />
    </div>
  );
}

// Animated typing dots component
interface TypingDotsProps {
  color?: string;
  size?: "sm" | "md" | "lg";
}

export function TypingDots({ color = "#ff6600", size = "md" }: TypingDotsProps) {
  const sizeClasses = {
    sm: "w-1 h-1",
    md: "w-1.5 h-1.5",
    lg: "w-2 h-2",
  };

  return (
    <span className="flex gap-0.5">
      <span
        className={`${sizeClasses[size]} rounded-full animate-bounce`}
        style={{ backgroundColor: color, animationDelay: "0ms" }}
      />
      <span
        className={`${sizeClasses[size]} rounded-full animate-bounce`}
        style={{ backgroundColor: color, animationDelay: "150ms" }}
      />
      <span
        className={`${sizeClasses[size]} rounded-full animate-bounce`}
        style={{ backgroundColor: color, animationDelay: "300ms" }}
      />
    </span>
  );
}

// Compact version for use in annotation threads
interface TypingIndicatorCompactProps {
  users: PresenceUser[];
  brandColor?: string;
  className?: string;
}

export function TypingIndicatorCompact({
  users,
  brandColor = "#ff6600",
  className = "",
}: TypingIndicatorCompactProps) {
  const typingUsers = users.filter((user) => user.isTyping);

  if (typingUsers.length === 0) {
    return null;
  }

  const name =
    typingUsers.length === 1
      ? typingUsers[0].name
      : `${typingUsers.length} personnes`;

  return (
    <div
      className={`flex items-center gap-1.5 text-xs text-text-muted py-2 px-3 animate-fadeIn ${className}`}
    >
      <div
        className="w-4 h-4 rounded-full flex items-center justify-center"
        style={{ backgroundColor: `${brandColor}20` }}
      >
        <TypingDots color={brandColor} size="sm" />
      </div>
      <span>
        {name} {typingUsers.length === 1 ? "ecrit" : "ecrivent"}...
      </span>
    </div>
  );
}

// Inline version for text input fields
interface TypingIndicatorInlineProps {
  users: PresenceUser[];
  annotationId?: string;
  brandColor?: string;
}

export function TypingIndicatorInline({
  users,
  annotationId,
  brandColor = "#ff6600",
}: TypingIndicatorInlineProps) {
  const typingUsers = useMemo(() => {
    return users.filter((user) => {
      if (!user.isTyping) return false;
      if (annotationId && user.typingIn !== annotationId) return false;
      return true;
    });
  }, [users, annotationId]);

  if (typingUsers.length === 0) {
    return null;
  }

  const firstName = typingUsers[0].name.split(" ")[0];
  const message =
    typingUsers.length === 1
      ? `${firstName} ecrit...`
      : `${firstName} et ${typingUsers.length - 1} autre${typingUsers.length > 2 ? "s" : ""} ecrivent...`;

  return (
    <span
      className="inline-flex items-center gap-1 text-xs animate-fadeIn"
      style={{ color: brandColor }}
    >
      <span>{message}</span>
      <TypingDots color={brandColor} size="sm" />
    </span>
  );
}

// Banner version for top of annotation sidebar
interface TypingBannerProps {
  users: PresenceUser[];
  brandColor?: string;
  className?: string;
}

export function TypingBanner({
  users,
  brandColor = "#ff6600",
  className = "",
}: TypingBannerProps) {
  const typingUsers = users.filter((user) => user.isTyping);

  if (typingUsers.length === 0) {
    return null;
  }

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div
      className={`flex items-center gap-3 px-4 py-2 border-b border-border bg-bg-subtle/50 animate-fadeIn ${className}`}
    >
      {/* Avatars */}
      <div className="flex -space-x-1">
        {typingUsers.slice(0, 2).map((user) => (
          <div
            key={user.id}
            className="w-6 h-6 rounded-full border-2 border-bg-subtle flex items-center justify-center text-[10px] font-medium text-white"
            style={{ backgroundColor: user.color }}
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
        ))}
      </div>

      {/* Message */}
      <div className="flex-1 text-sm text-text-muted">
        {typingUsers.length === 1 ? (
          <span>
            <span className="font-medium text-text">{typingUsers[0].name}</span>{" "}
            est en train d'ecrire...
          </span>
        ) : (
          <span>
            <span className="font-medium text-text">{typingUsers.length} personnes</span>{" "}
            sont en train d'ecrire...
          </span>
        )}
      </div>

      {/* Dots */}
      <TypingDots color={brandColor} />
    </div>
  );
}
