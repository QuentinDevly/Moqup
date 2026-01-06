"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import { usePresence, type PresenceUser } from "./usePresence";

interface CursorPosition {
  x: number;
  y: number;
  timestamp: number;
}

interface UseRealtimeCursorsOptions {
  channelName: string;
  userName: string;
  userEmail?: string;
  userId?: string;
  avatarUrl?: string;
  containerRef: React.RefObject<HTMLElement | null>;
  enabled?: boolean;
  cursorThrottleMs?: number;
  inactivityHideMs?: number;
}

interface UseRealtimeCursorsReturn {
  cursors: CursorWithMeta[];
  onlineUsers: PresenceUser[];
  isConnected: boolean;
  viewerCount: number;
}

export interface CursorWithMeta extends PresenceUser {
  smoothX: number;
  smoothY: number;
  isActive: boolean;
  lastMoved: number;
}

export function useRealtimeCursors({
  channelName,
  userName,
  userEmail,
  userId,
  avatarUrl,
  containerRef,
  enabled = true,
  cursorThrottleMs = 50,
  inactivityHideMs = 5000,
}: UseRealtimeCursorsOptions): UseRealtimeCursorsReturn {
  const [cursors, setCursors] = useState<CursorWithMeta[]>([]);

  const lastPositions = useRef<Map<string, CursorPosition>>(new Map());
  const animationFrameRef = useRef<number | null>(null);
  const isTrackingRef = useRef(false);

  const {
    onlineUsers,
    updateCursor,
    isConnected,
  } = usePresence({
    channelName,
    userName,
    userEmail,
    userId,
    avatarUrl,
    cursorThrottle: cursorThrottleMs,
  });

  // Convert percentage to pixel position
  const percentToPixel = useCallback((
    percentX: number,
    percentY: number
  ): { x: number; y: number } | null => {
    if (!containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: (percentX / 100) * rect.width,
      y: (percentY / 100) * rect.height,
    };
  }, [containerRef]);

  // Convert pixel to percentage position
  const pixelToPercent = useCallback((
    pixelX: number,
    pixelY: number
  ): { x: number; y: number } | null => {
    if (!containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: (pixelX / rect.width) * 100,
      y: (pixelY / rect.height) * 100,
    };
  }, [containerRef]);

  // Handle mouse move within container
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!enabled || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Only track if cursor is inside container
    if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
      const percent = pixelToPercent(x, y);
      if (percent) {
        updateCursor(percent.x, percent.y);
      }
    }
  }, [enabled, containerRef, pixelToPercent, updateCursor]);

  // Handle mouse enter/leave
  const handleMouseEnter = useCallback(() => {
    isTrackingRef.current = true;
  }, []);

  const handleMouseLeave = useCallback(() => {
    isTrackingRef.current = false;
    // Clear our cursor when leaving
    updateCursor(-1, -1);
  }, [updateCursor]);

  // Setup mouse tracking
  useEffect(() => {
    if (!enabled || !containerRef.current) return;

    const container = containerRef.current;
    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseenter", handleMouseEnter);
    container.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseenter", handleMouseEnter);
      container.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [enabled, containerRef, handleMouseMove, handleMouseEnter, handleMouseLeave]);

  // Smooth cursor animation loop
  useEffect(() => {
    const now = Date.now();

    const animateCursors = () => {
      const currentTime = Date.now();

      setCursors((prevCursors) => {
        const newCursors: CursorWithMeta[] = [];

        for (const user of onlineUsers) {
          // Skip users without cursor or with invalid cursor position
          if (!user.cursor || user.cursor.x < 0 || user.cursor.y < 0) continue;

          const pixelPos = percentToPixel(user.cursor.x, user.cursor.y);
          if (!pixelPos) continue;

          // Get previous cursor data
          const prevCursor = prevCursors.find((c) => c.id === user.id);
          const lastPos = lastPositions.current.get(user.id);

          // Calculate if cursor moved
          const hasMoved = !lastPos ||
            lastPos.x !== user.cursor.x ||
            lastPos.y !== user.cursor.y;

          if (hasMoved) {
            lastPositions.current.set(user.id, {
              x: user.cursor.x,
              y: user.cursor.y,
              timestamp: currentTime,
            });
          }

          // Get last moved time
          const lastMoved = hasMoved
            ? currentTime
            : (lastPos?.timestamp || currentTime);

          // Check if cursor is still active
          const isActive = currentTime - lastMoved < inactivityHideMs;

          if (!isActive) continue; // Skip inactive cursors

          // Smooth interpolation
          let smoothX = pixelPos.x;
          let smoothY = pixelPos.y;

          if (prevCursor) {
            const dx = pixelPos.x - prevCursor.smoothX;
            const dy = pixelPos.y - prevCursor.smoothY;

            // Lerp factor (0.3 = smooth, 1.0 = instant)
            const lerp = 0.25;

            // Snap if very close
            if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
              smoothX = pixelPos.x;
              smoothY = pixelPos.y;
            } else {
              smoothX = prevCursor.smoothX + dx * lerp;
              smoothY = prevCursor.smoothY + dy * lerp;
            }
          }

          newCursors.push({
            ...user,
            smoothX,
            smoothY,
            isActive,
            lastMoved,
          });
        }

        return newCursors;
      });

      animationFrameRef.current = requestAnimationFrame(animateCursors);
    };

    animationFrameRef.current = requestAnimationFrame(animateCursors);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [onlineUsers, percentToPixel, inactivityHideMs]);

  // Cleanup old positions
  useEffect(() => {
    const cleanup = setInterval(() => {
      const now = Date.now();
      for (const [id, pos] of lastPositions.current.entries()) {
        if (now - pos.timestamp > inactivityHideMs * 2) {
          lastPositions.current.delete(id);
        }
      }
    }, inactivityHideMs);

    return () => clearInterval(cleanup);
  }, [inactivityHideMs]);

  return {
    cursors,
    onlineUsers,
    isConnected,
    viewerCount: onlineUsers.length + 1, // +1 for self
  };
}

// Helper hook to just track viewers without cursor tracking
export function useFileViewers({
  fileId,
  userName,
  userEmail,
  userId,
  avatarUrl,
}: {
  fileId: string;
  userName: string;
  userEmail?: string;
  userId?: string;
  avatarUrl?: string;
}) {
  const { onlineUsers, isConnected } = usePresence({
    channelName: `file:${fileId}`,
    userName,
    userEmail,
    userId,
    avatarUrl,
  });

  return {
    viewers: onlineUsers,
    viewerCount: onlineUsers.length + 1, // +1 for self
    isConnected,
  };
}
