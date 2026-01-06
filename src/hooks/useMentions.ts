"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { MentionUser } from "@/lib/mentions";
import {
  getMentionTrigger,
  getMentionTriggerPosition,
  insertMention,
  filterMentionUsers,
  createEveryoneMention,
} from "@/lib/mentions";

interface UseMentionsOptions {
  workspaceId: string;
  currentUserId?: string;
  includeEveryone?: boolean;
  brandColor?: string;
}

interface UseMentionsResult {
  // State
  isOpen: boolean;
  users: MentionUser[];
  filteredUsers: MentionUser[];
  selectedIndex: number;
  loading: boolean;
  triggerPosition: { top: number; left: number } | null;
  query: string;

  // Actions
  handleTextChange: (text: string, cursorPosition: number, textareaRect?: DOMRect) => void;
  handleKeyDown: (e: React.KeyboardEvent, text: string, cursorPosition: number) => {
    handled: boolean;
    newText?: string;
    newCursorPosition?: number;
  };
  selectUser: (user: MentionUser, text: string, cursorPosition: number) => {
    newText: string;
    newCursorPosition: number;
  };
  closeDropdown: () => void;
  refreshUsers: () => Promise<void>;
}

export function useMentions({
  workspaceId,
  currentUserId,
  includeEveryone = true,
  brandColor = "#ff6600",
}: UseMentionsOptions): UseMentionsResult {
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState<MentionUser[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<MentionUser[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [triggerPosition, setTriggerPosition] = useState<{ top: number; left: number } | null>(null);
  const [query, setQuery] = useState("");

  const recentMentionsRef = useRef<string[]>([]);
  const supabase = createClient();

  // Load workspace members
  const loadUsers = useCallback(async () => {
    if (!workspaceId) return;

    setLoading(true);
    try {
      // Get workspace owner
      const { data: workspace } = await supabase
        .from("workspaces")
        .select("user_id, name")
        .eq("id", workspaceId)
        .single();

      // Get team members
      const { data: teamMembers } = await supabase
        .from("team_members")
        .select("user_id, email, role, status")
        .eq("workspace_id", workspaceId)
        .eq("status", "active");

      const mentionUsers: MentionUser[] = [];

      // Add workspace owner
      if (workspace?.user_id) {
        const { data: ownerData } = await supabase.auth.admin.getUserById(workspace.user_id).catch(() => ({ data: null }));

        // Fallback: get owner email from workspace or use a default
        const { data: ownerProfile } = await supabase
          .from("workspaces")
          .select("user_id")
          .eq("id", workspaceId)
          .single();

        // Get auth user info
        const { data: { users: authUsers } } = await supabase.auth.admin.listUsers().catch(() => ({ data: { users: [] } }));
        const ownerUser = authUsers?.find(u => u.id === workspace.user_id);

        mentionUsers.push({
          id: workspace.user_id,
          email: ownerUser?.email || "owner@workspace.com",
          displayName: ownerUser?.user_metadata?.full_name || workspace.name || "Owner",
          avatarUrl: ownerUser?.user_metadata?.avatar_url,
          role: "owner",
          isOwner: true,
          recentlyMentioned: recentMentionsRef.current.includes(workspace.user_id),
        });
      }

      // Add team members
      if (teamMembers) {
        for (const member of teamMembers) {
          if (!member.user_id) continue;

          const displayName = member.email.split("@")[0];

          mentionUsers.push({
            id: member.user_id,
            email: member.email,
            displayName: displayName.charAt(0).toUpperCase() + displayName.slice(1),
            role: member.role,
            isOwner: false,
            recentlyMentioned: recentMentionsRef.current.includes(member.user_id),
          });
        }
      }

      // Add "everyone" option if enabled
      if (includeEveryone) {
        mentionUsers.unshift(createEveryoneMention());
      }

      setUsers(mentionUsers);
    } catch (error) {
      console.error("Error loading mention users:", error);
    } finally {
      setLoading(false);
    }
  }, [workspaceId, supabase, includeEveryone]);

  // Load users on mount
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Handle text change to detect @ trigger
  const handleTextChange = useCallback(
    (text: string, cursorPosition: number, textareaRect?: DOMRect) => {
      const mentionQuery = getMentionTrigger(text, cursorPosition);

      if (mentionQuery !== null) {
        setIsOpen(true);
        setQuery(mentionQuery);
        setSelectedIndex(0);

        // Filter users based on query
        const filtered = filterMentionUsers(users, mentionQuery, currentUserId);
        setFilteredUsers(filtered);

        // Calculate dropdown position if textarea rect is provided
        if (textareaRect) {
          // Simple positioning below the textarea
          setTriggerPosition({
            top: textareaRect.height + 8,
            left: 0,
          });
        }
      } else {
        setIsOpen(false);
        setQuery("");
      }
    },
    [users, currentUserId]
  );

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (
      e: React.KeyboardEvent,
      text: string,
      cursorPosition: number
    ): { handled: boolean; newText?: string; newCursorPosition?: number } => {
      if (!isOpen || filteredUsers.length === 0) {
        return { handled: false };
      }

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % filteredUsers.length);
          return { handled: true };

        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + filteredUsers.length) % filteredUsers.length);
          return { handled: true };

        case "Enter":
        case "Tab":
          e.preventDefault();
          const selectedUser = filteredUsers[selectedIndex];
          if (selectedUser) {
            const result = selectUser(selectedUser, text, cursorPosition);
            return { handled: true, ...result };
          }
          return { handled: true };

        case "Escape":
          e.preventDefault();
          setIsOpen(false);
          return { handled: true };

        default:
          return { handled: false };
      }
    },
    [isOpen, filteredUsers, selectedIndex]
  );

  // Select a user and insert mention
  const selectUser = useCallback(
    (
      user: MentionUser,
      text: string,
      cursorPosition: number
    ): { newText: string; newCursorPosition: number } => {
      const result = insertMention(text, cursorPosition, user);

      // Track as recently mentioned
      if (!recentMentionsRef.current.includes(user.id)) {
        recentMentionsRef.current = [user.id, ...recentMentionsRef.current].slice(0, 5);
      }

      // Update users with recent mentions flag
      setUsers((prev) =>
        prev.map((u) => ({
          ...u,
          recentlyMentioned: recentMentionsRef.current.includes(u.id),
        }))
      );

      setIsOpen(false);
      setQuery("");
      setSelectedIndex(0);

      return { newText: result.text, newCursorPosition: result.newCursorPosition };
    },
    []
  );

  // Close dropdown
  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    setQuery("");
    setSelectedIndex(0);
  }, []);

  // Refresh users
  const refreshUsers = useCallback(async () => {
    await loadUsers();
  }, [loadUsers]);

  return {
    isOpen,
    users,
    filteredUsers,
    selectedIndex,
    loading,
    triggerPosition,
    query,
    handleTextChange,
    handleKeyDown,
    selectUser,
    closeDropdown,
    refreshUsers,
  };
}
