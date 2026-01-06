"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimeChannel, RealtimePresenceState } from "@supabase/supabase-js";

// Generate a unique color from a string (user name or id)
function stringToColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }

  // Generate a vibrant color
  const hue = hash % 360;
  return `hsl(${hue}, 70%, 50%)`;
}

export interface PresenceUser {
  id: string;
  name: string;
  email?: string;
  color: string;
  cursor?: {
    x: number;
    y: number;
  };
  isTyping?: boolean;
  typingIn?: string; // annotation id if typing in a reply
  lastSeen: number;
  avatarUrl?: string;
}

interface PresencePayload {
  id: string;
  name: string;
  email?: string;
  cursor?: { x: number; y: number };
  isTyping?: boolean;
  typingIn?: string;
  avatarUrl?: string;
}

interface UsePresenceOptions {
  channelName: string; // e.g., "file:123" or "project:456"
  userName: string;
  userEmail?: string;
  userId?: string;
  avatarUrl?: string;
  cursorThrottle?: number; // ms between cursor updates
  inactivityTimeout?: number; // ms before user is considered inactive
}

interface UsePresenceReturn {
  onlineUsers: PresenceUser[];
  updateCursor: (x: number, y: number) => void;
  setTyping: (isTyping: boolean, annotationId?: string) => void;
  isConnected: boolean;
}

export function usePresence({
  channelName,
  userName,
  userEmail,
  userId,
  avatarUrl,
  cursorThrottle = 50,
  inactivityTimeout = 30000,
}: UsePresenceOptions): UsePresenceReturn {
  const [onlineUsers, setOnlineUsers] = useState<PresenceUser[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  const supabase = createClient();
  const channelRef = useRef<RealtimeChannel | null>(null);
  const myId = useRef(userId || `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
  const lastCursorUpdate = useRef(0);
  const cursorTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const inactivityTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Convert presence state to user list
  const presenceStateToUsers = useCallback(
    (state: RealtimePresenceState<PresencePayload>): PresenceUser[] => {
      const users: PresenceUser[] = [];
      const now = Date.now();

      Object.values(state).forEach((presences) => {
        presences.forEach((presence) => {
          // Skip our own presence
          if (presence.id === myId.current) return;

          users.push({
            id: presence.id,
            name: presence.name,
            email: presence.email,
            color: stringToColor(presence.id),
            cursor: presence.cursor,
            isTyping: presence.isTyping,
            typingIn: presence.typingIn,
            lastSeen: now,
            avatarUrl: presence.avatarUrl,
          });
        });
      });

      return users;
    },
    []
  );

  // Track own presence data
  const myPresence = useRef<PresencePayload>({
    id: myId.current,
    name: userName,
    email: userEmail,
    avatarUrl,
  });

  // Update and broadcast presence
  const broadcastPresence = useCallback(() => {
    if (channelRef.current) {
      channelRef.current.track(myPresence.current);
    }
  }, []);

  // Update cursor position with throttling
  const updateCursor = useCallback(
    (x: number, y: number) => {
      const now = Date.now();

      // Throttle cursor updates
      if (now - lastCursorUpdate.current < cursorThrottle) {
        // Queue the update for later
        if (cursorTimeoutRef.current) {
          clearTimeout(cursorTimeoutRef.current);
        }
        cursorTimeoutRef.current = setTimeout(() => {
          myPresence.current = { ...myPresence.current, cursor: { x, y } };
          broadcastPresence();
          lastCursorUpdate.current = Date.now();
        }, cursorThrottle - (now - lastCursorUpdate.current));
        return;
      }

      myPresence.current = { ...myPresence.current, cursor: { x, y } };
      broadcastPresence();
      lastCursorUpdate.current = now;
    },
    [cursorThrottle, broadcastPresence]
  );

  // Set typing status
  const setTyping = useCallback(
    (isTyping: boolean, annotationId?: string) => {
      myPresence.current = {
        ...myPresence.current,
        isTyping,
        typingIn: annotationId,
      };
      broadcastPresence();
    },
    [broadcastPresence]
  );

  // Setup presence channel
  useEffect(() => {
    const channel = supabase.channel(`presence:${channelName}`, {
      config: {
        presence: {
          key: myId.current,
        },
      },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<PresencePayload>();
        const users = presenceStateToUsers(state);
        setOnlineUsers(users);
      })
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        console.log(`User joined: ${key}`, newPresences);
      })
      .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
        console.log(`User left: ${key}`, leftPresences);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setIsConnected(true);
          // Track our presence
          await channel.track(myPresence.current);
        }
      });

    channelRef.current = channel;

    // Cleanup inactive users periodically
    inactivityTimeoutRef.current = setInterval(() => {
      const now = Date.now();
      setOnlineUsers((prev) =>
        prev.filter((user) => now - user.lastSeen < inactivityTimeout)
      );
    }, inactivityTimeout / 2);

    // Cleanup on unmount
    return () => {
      if (cursorTimeoutRef.current) {
        clearTimeout(cursorTimeoutRef.current);
      }
      if (inactivityTimeoutRef.current) {
        clearInterval(inactivityTimeoutRef.current);
      }
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      setIsConnected(false);
    };
  }, [channelName, supabase, presenceStateToUsers, inactivityTimeout]);

  // Update presence when user info changes
  useEffect(() => {
    myPresence.current = {
      ...myPresence.current,
      name: userName,
      email: userEmail,
      avatarUrl,
    };
    broadcastPresence();
  }, [userName, userEmail, avatarUrl, broadcastPresence]);

  return {
    onlineUsers,
    updateCursor,
    setTyping,
    isConnected,
  };
}
