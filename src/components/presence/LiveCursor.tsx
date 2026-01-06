"use client";

import { memo, useMemo } from "react";
import type { CursorWithMeta } from "@/hooks/useRealtimeCursors";
import type { PresenceUser } from "@/hooks/usePresence";

interface LiveCursorProps {
  cursor: CursorWithMeta;
  showName?: boolean;
  showAvatar?: boolean;
}

// Get initials from name
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

// Calculate opacity based on inactivity
function calculateOpacity(lastMoved: number, fadeAfterMs: number = 3000): number {
  const now = Date.now();
  const elapsed = now - lastMoved;

  if (elapsed < fadeAfterMs) {
    return 1;
  }

  // Fade out over 2 seconds after fadeAfterMs
  const fadeProgress = Math.min((elapsed - fadeAfterMs) / 2000, 1);
  return Math.max(1 - fadeProgress, 0);
}

function LiveCursorComponent({
  cursor,
  showName = true,
  showAvatar = true,
}: LiveCursorProps) {
  const opacity = useMemo(
    () => calculateOpacity(cursor.lastMoved),
    [cursor.lastMoved]
  );

  if (opacity === 0 || !cursor.isActive) {
    return null;
  }

  return (
    <div
      className="pointer-events-none absolute z-50 transition-opacity duration-300"
      style={{
        left: cursor.smoothX,
        top: cursor.smoothY,
        opacity,
        willChange: "transform",
      }}
    >
      {/* Cursor SVG */}
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        className="drop-shadow-lg"
        style={{ transform: "translate(-2px, -2px)" }}
      >
        <path
          d="M5.65376 12.4563L5.05376 3.91905C4.98476 2.96055 6.09276 2.37355 6.83676 2.95055L18.9838 12.3896C19.7608 12.9916 19.3768 14.2316 18.3998 14.3366L13.0898 14.9076C12.7788 14.9406 12.4988 15.1086 12.3258 15.3686L9.53576 19.5436C8.97776 20.3796 7.73576 20.1976 7.43476 19.2396L5.65376 12.4563Z"
          fill={cursor.color}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      </svg>

      {/* Name label */}
      {showName && (
        <div
          className="absolute left-5 top-4 flex items-center gap-1.5 px-2 py-1 rounded-full shadow-lg whitespace-nowrap"
          style={{
            backgroundColor: cursor.color,
          }}
        >
          {showAvatar && (
            cursor.avatarUrl ? (
              <img
                src={cursor.avatarUrl}
                alt={cursor.name}
                className="w-4 h-4 rounded-full object-cover"
              />
            ) : (
              <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px] text-white font-medium">
                {getInitials(cursor.name)}
              </span>
            )
          )}
          <span className="text-xs font-medium text-white pr-1">
            {cursor.name}
          </span>
        </div>
      )}

      {/* Typing indicator near cursor */}
      {cursor.isTyping && (
        <div className="absolute left-5 top-10 mt-1">
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-full text-white text-xs shadow-lg"
            style={{ backgroundColor: cursor.color }}
          >
            <span className="flex gap-0.5">
              <span
                className="w-1 h-1 bg-white rounded-full animate-bounce"
                style={{ animationDelay: "0ms" }}
              />
              <span
                className="w-1 h-1 bg-white rounded-full animate-bounce"
                style={{ animationDelay: "150ms" }}
              />
              <span
                className="w-1 h-1 bg-white rounded-full animate-bounce"
                style={{ animationDelay: "300ms" }}
              />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// Memoize to prevent unnecessary re-renders
const LiveCursor = memo(LiveCursorComponent);
export default LiveCursor;

// Component to render all live cursors
interface LiveCursorsProps {
  cursors: CursorWithMeta[];
  showNames?: boolean;
  showAvatars?: boolean;
}

export function LiveCursors({
  cursors,
  showNames = true,
  showAvatars = true,
}: LiveCursorsProps) {
  return (
    <>
      {cursors.map((cursor) => (
        <LiveCursor
          key={cursor.id}
          cursor={cursor}
          showName={showNames}
          showAvatar={showAvatars}
        />
      ))}
    </>
  );
}

// Simple cursors list for backward compatibility (uses PresenceUser[] directly)
interface SimpleCursorsProps {
  users: PresenceUser[];
  containerRef?: React.RefObject<HTMLElement | null>;
  inactivityHideDelay?: number;
}

export function SimpleCursors({
  users,
  containerRef,
  inactivityHideDelay = 5000,
}: SimpleCursorsProps) {
  return (
    <>
      {users
        .filter((user) => user.cursor && user.cursor.x >= 0 && user.cursor.y >= 0)
        .map((user) => (
          <SimpleCursor
            key={user.id}
            user={user}
            containerRef={containerRef}
            inactivityHideDelay={inactivityHideDelay}
          />
        ))}
    </>
  );
}

// Simple cursor for non-interpolated display (uses PresenceUser directly)
interface SimpleCursorProps {
  user: PresenceUser;
  containerRef?: React.RefObject<HTMLElement | null>;
  inactivityHideDelay?: number;
}

// Alias for backward compatibility
export { SimpleCursors as RemoteCursors };

export function SimpleCursor({
  user,
  containerRef,
  inactivityHideDelay = 5000,
}: SimpleCursorProps) {
  if (!user.cursor || user.cursor.x < 0 || user.cursor.y < 0) {
    return null;
  }

  // Calculate position
  let x = user.cursor.x;
  let y = user.cursor.y;

  if (containerRef?.current) {
    const rect = containerRef.current.getBoundingClientRect();
    x = (user.cursor.x / 100) * rect.width;
    y = (user.cursor.y / 100) * rect.height;
  }

  // Check if inactive
  const isInactive = Date.now() - user.lastSeen > inactivityHideDelay;
  if (isInactive) return null;

  return (
    <div
      className="pointer-events-none absolute z-50 transition-all duration-100"
      style={{
        left: x,
        top: y,
      }}
    >
      {/* Cursor SVG */}
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        className="drop-shadow-lg"
        style={{ transform: "translate(-2px, -2px)" }}
      >
        <path
          d="M5.65376 12.4563L5.05376 3.91905C4.98476 2.96055 6.09276 2.37355 6.83676 2.95055L18.9838 12.3896C19.7608 12.9916 19.3768 14.2316 18.3998 14.3366L13.0898 14.9076C12.7788 14.9406 12.4988 15.1086 12.3258 15.3686L9.53576 19.5436C8.97776 20.3796 7.73576 20.1976 7.43476 19.2396L5.65376 12.4563Z"
          fill={user.color}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      </svg>

      {/* Name label */}
      <div
        className="absolute left-5 top-4 flex items-center gap-1.5 px-2 py-1 rounded-full shadow-lg whitespace-nowrap"
        style={{ backgroundColor: user.color }}
      >
        <span className="text-xs font-medium text-white pr-1">
          {user.name}
        </span>
      </div>
    </div>
  );
}
