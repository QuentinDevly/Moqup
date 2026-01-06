"use client";

import { useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import ReactionPicker, { QUICK_REACTIONS, type EmojiType } from "./ReactionPicker";

export interface ReactionCount {
  emoji: EmojiType;
  count: number;
  users: { name: string; email?: string }[];
  hasReacted: boolean;
}

interface ReactionButtonProps {
  targetType: "annotation" | "reply";
  targetId: string;
  reactions: ReactionCount[];
  currentUserName: string;
  currentUserEmail?: string;
  currentUserId?: string;
  onReactionChange?: () => void;
  brandColor?: string;
  compact?: boolean;
}

export default function ReactionButton({
  targetType,
  targetId,
  reactions,
  currentUserName,
  currentUserEmail,
  currentUserId,
  onReactionChange,
  brandColor = "#ff6600",
  compact = false,
}: ReactionButtonProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hoveredEmoji, setHoveredEmoji] = useState<EmojiType | null>(null);
  const supabase = createClient();

  const currentReactions = reactions
    .filter((r) => r.hasReacted)
    .map((r) => r.emoji);

  const handleToggleReaction = useCallback(
    async (emoji: EmojiType) => {
      setIsLoading(true);

      try {
        const reactionData = reactions.find((r) => r.emoji === emoji);
        const hasReacted = reactionData?.hasReacted || false;

        if (hasReacted) {
          // Remove reaction
          let query = supabase
            .from("annotation_reactions")
            .delete()
            .eq("emoji", emoji);

          if (targetType === "annotation") {
            query = query.eq("annotation_id", targetId);
          } else {
            query = query.eq("reply_id", targetId);
          }

          if (currentUserId) {
            query = query.eq("user_id", currentUserId);
          } else {
            query = query.eq("user_name", currentUserName);
          }

          await query;
        } else {
          // Add reaction
          const insertData: Record<string, unknown> = {
            emoji,
            user_name: currentUserName,
            user_email: currentUserEmail || null,
            user_id: currentUserId || null,
          };

          if (targetType === "annotation") {
            insertData.annotation_id = targetId;
          } else {
            insertData.reply_id = targetId;
          }

          await supabase.from("annotation_reactions").insert(insertData);
        }

        onReactionChange?.();
      } catch (error) {
        console.error("Failed to toggle reaction:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [
      supabase,
      targetType,
      targetId,
      currentUserName,
      currentUserEmail,
      currentUserId,
      reactions,
      onReactionChange,
    ]
  );

  const getEmojiIcon = (emoji: EmojiType): string => {
    const reaction = QUICK_REACTIONS.find((r) => r.emoji === emoji);
    return reaction?.icon || "";
  };

  const getTooltipText = (reaction: ReactionCount): string => {
    if (reaction.users.length === 0) return "";
    if (reaction.users.length === 1) {
      return reaction.users[0].name;
    }
    if (reaction.users.length <= 3) {
      return reaction.users.map((u) => u.name).join(", ");
    }
    const firstTwo = reaction.users.slice(0, 2).map((u) => u.name).join(", ");
    const remaining = reaction.users.length - 2;
    return `${firstTwo} et ${remaining} autre${remaining > 1 ? "s" : ""}`;
  };

  // Filter reactions with count > 0
  const visibleReactions = reactions.filter((r) => r.count > 0);

  return (
    <div className="relative flex items-center gap-1.5 flex-wrap">
      {/* Existing reactions */}
      {visibleReactions.map((reaction) => (
        <div
          key={reaction.emoji}
          className="relative"
          onMouseEnter={() => setHoveredEmoji(reaction.emoji)}
          onMouseLeave={() => setHoveredEmoji(null)}
        >
          <button
            onClick={() => handleToggleReaction(reaction.emoji)}
            disabled={isLoading}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm transition-all ${
              reaction.hasReacted
                ? "bg-orange-muted text-orange"
                : "bg-bg-subtle text-text-muted hover:bg-bg-elevated"
            } ${compact ? "text-xs px-1.5 py-0.5" : ""}`}
            style={{
              backgroundColor: reaction.hasReacted ? `${brandColor}20` : undefined,
              color: reaction.hasReacted ? brandColor : undefined,
            }}
          >
            <span>{getEmojiIcon(reaction.emoji)}</span>
            <span className="font-medium">{reaction.count}</span>
          </button>

          {/* Tooltip showing who reacted */}
          {hoveredEmoji === reaction.emoji && reaction.users.length > 0 && (
            <div
              className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 bg-bg-elevated border border-border rounded-lg shadow-lg text-xs whitespace-nowrap z-50 animate-in fade-in slide-in-from-bottom-1 duration-150"
            >
              <p className="text-text">{getTooltipText(reaction)}</p>
              <div
                className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-bg-elevated border-r border-b border-border rotate-45 -mt-1"
              />
            </div>
          )}
        </div>
      ))}

      {/* Add reaction button */}
      <button
        onClick={() => setShowPicker(!showPicker)}
        disabled={isLoading}
        className={`inline-flex items-center justify-center rounded-full transition-all ${
          compact
            ? "w-6 h-6 text-xs"
            : "w-8 h-8 text-sm"
        } ${
          showPicker
            ? "bg-orange-muted text-orange"
            : "bg-bg-subtle text-text-muted hover:bg-bg-elevated hover:text-text"
        }`}
        style={{
          backgroundColor: showPicker ? `${brandColor}20` : undefined,
          color: showPicker ? brandColor : undefined,
        }}
        title="Ajouter une reaction"
      >
        <svg
          width={compact ? "12" : "14"}
          height={compact ? "12" : "14"}
          viewBox="0 0 14 14"
          fill="none"
        >
          <circle
            cx="7"
            cy="7"
            r="5.5"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="5" cy="6" r="0.75" fill="currentColor" />
          <circle cx="9" cy="6" r="0.75" fill="currentColor" />
          <path
            d="M5 9c.5.5 1.5 1 2 1s1.5-.5 2-1"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Reaction picker */}
      {showPicker && (
        <ReactionPicker
          onSelect={handleToggleReaction}
          onClose={() => setShowPicker(false)}
          currentReactions={currentReactions}
          brandColor={brandColor}
          position="bottom"
        />
      )}
    </div>
  );
}

// Helper hook to load reactions from database
export function useReactions(
  targetType: "annotation" | "reply",
  targetId: string,
  currentUserName: string,
  currentUserId?: string
) {
  const [reactions, setReactions] = useState<ReactionCount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const supabase = createClient();

  const loadReactions = useCallback(async () => {
    setIsLoading(true);

    try {
      let query = supabase.from("annotation_reactions").select("*");

      if (targetType === "annotation") {
        query = query.eq("annotation_id", targetId);
      } else {
        query = query.eq("reply_id", targetId);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Group by emoji
      const grouped = (data || []).reduce((acc, reaction) => {
        const emoji = reaction.emoji as EmojiType;
        if (!acc[emoji]) {
          acc[emoji] = {
            emoji,
            count: 0,
            users: [],
            hasReacted: false,
          };
        }
        acc[emoji].count++;
        acc[emoji].users.push({
          name: reaction.user_name,
          email: reaction.user_email,
        });
        if (
          (currentUserId && reaction.user_id === currentUserId) ||
          (!currentUserId && reaction.user_name === currentUserName)
        ) {
          acc[emoji].hasReacted = true;
        }
        return acc;
      }, {} as Record<EmojiType, ReactionCount>);

      // Convert to array with all possible emojis
      const allReactions: ReactionCount[] = QUICK_REACTIONS.map((r) => ({
        emoji: r.emoji,
        count: grouped[r.emoji]?.count || 0,
        users: grouped[r.emoji]?.users || [],
        hasReacted: grouped[r.emoji]?.hasReacted || false,
      }));

      setReactions(allReactions);
    } catch (error) {
      console.error("Failed to load reactions:", error);
    } finally {
      setIsLoading(false);
    }
  }, [supabase, targetType, targetId, currentUserName, currentUserId]);

  return { reactions, isLoading, loadReactions };
}
