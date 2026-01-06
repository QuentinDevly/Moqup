"use client";

import { useRef, createContext, useContext, type ReactNode } from "react";
import { useRealtimeCursors, type CursorWithMeta } from "@/hooks/useRealtimeCursors";
import { usePresence, type PresenceUser } from "@/hooks/usePresence";
import { LiveCursors } from "./LiveCursor";
import ViewersBadge, { LiveIndicator } from "./ViewersBadge";
import { OnlineUsersHeader } from "./OnlineUsers";
import { TypingBanner } from "./TypingIndicator";

// Context for presence data
interface PresenceContextValue {
  onlineUsers: PresenceUser[];
  cursors: CursorWithMeta[];
  viewerCount: number;
  isConnected: boolean;
  setTyping: (isTyping: boolean, annotationId?: string) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const PresenceContext = createContext<PresenceContextValue | null>(null);

export function useFilePresence() {
  const context = useContext(PresenceContext);
  if (!context) {
    throw new Error("useFilePresence must be used within FilePresenceProvider");
  }
  return context;
}

// Provider props
interface FilePresenceProviderProps {
  fileId: string;
  userName: string;
  userEmail?: string;
  userId?: string;
  avatarUrl?: string;
  children: ReactNode;
  showCursors?: boolean;
  showViewersBadge?: boolean;
  showOnlineUsers?: boolean;
  showTypingBanner?: boolean;
  brandColor?: string;
}

export function FilePresenceProvider({
  fileId,
  userName,
  userEmail,
  userId,
  avatarUrl,
  children,
  showCursors = true,
  showViewersBadge = true,
  showOnlineUsers = true,
  showTypingBanner = true,
  brandColor = "#ff6600",
}: FilePresenceProviderProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    cursors,
    onlineUsers,
    isConnected,
    viewerCount,
  } = useRealtimeCursors({
    channelName: `file:${fileId}`,
    userName,
    userEmail,
    userId,
    avatarUrl,
    containerRef,
    enabled: showCursors,
  });

  const { setTyping } = usePresence({
    channelName: `file:${fileId}`,
    userName,
    userEmail,
    userId,
    avatarUrl,
  });

  const contextValue: PresenceContextValue = {
    onlineUsers,
    cursors,
    viewerCount,
    isConnected,
    setTyping,
    containerRef,
  };

  return (
    <PresenceContext.Provider value={contextValue}>
      <div className="relative h-full w-full" ref={containerRef}>
        {/* Top bar with presence info */}
        <div className="absolute top-4 right-4 z-40 flex items-center gap-3">
          {isConnected && <LiveIndicator />}
          {showViewersBadge && (
            <ViewersBadge
              viewers={onlineUsers}
              size="sm"
              showLabel={false}
            />
          )}
          {showOnlineUsers && (
            <OnlineUsersHeader
              users={onlineUsers}
              maxVisible={3}
              brandColor={brandColor}
            />
          )}
        </div>

        {/* Typing banner */}
        {showTypingBanner && onlineUsers.some((u) => u.isTyping) && (
          <div className="absolute top-0 left-0 right-0 z-30">
            <TypingBanner users={onlineUsers} brandColor={brandColor} />
          </div>
        )}

        {/* Main content */}
        {children}

        {/* Live cursors overlay */}
        {showCursors && <LiveCursors cursors={cursors} />}
      </div>
    </PresenceContext.Provider>
  );
}

// Simplified viewer that just tracks presence without cursors
interface FileViewerPresenceProps {
  fileId: string;
  userName: string;
  userEmail?: string;
  userId?: string;
  avatarUrl?: string;
  children: ReactNode;
  brandColor?: string;
}

export function FileViewerPresence({
  fileId,
  userName,
  userEmail,
  userId,
  avatarUrl,
  children,
  brandColor = "#ff6600",
}: FileViewerPresenceProps) {
  const { onlineUsers, isConnected, setTyping } = usePresence({
    channelName: `file:${fileId}`,
    userName,
    userEmail,
    userId,
    avatarUrl,
  });

  return (
    <div className="relative h-full w-full">
      {/* Presence header */}
      <div className="absolute top-4 right-4 z-40 flex items-center gap-3">
        {isConnected && <LiveIndicator />}
        <ViewersBadge
          viewers={onlineUsers}
          size="sm"
          showLabel={true}
        />
      </div>

      {/* Typing banner */}
      {onlineUsers.some((u) => u.isTyping) && (
        <div className="absolute top-0 left-0 right-0 z-30">
          <TypingBanner users={onlineUsers} brandColor={brandColor} />
        </div>
      )}

      {/* Main content */}
      {children}
    </div>
  );
}
