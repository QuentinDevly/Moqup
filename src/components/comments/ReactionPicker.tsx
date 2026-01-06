"use client";

import { useState, useRef, useEffect } from "react";

// Emoji types matching database schema
export type EmojiType = "thumbs_up" | "heart" | "party" | "eyes" | "thinking" | "x";

export interface Reaction {
  emoji: EmojiType;
  label: string;
  icon: string;
}

export const QUICK_REACTIONS: Reaction[] = [
  { emoji: "thumbs_up", label: "J'aime", icon: "\u{1F44D}" },
  { emoji: "heart", label: "Coeur", icon: "\u{2764}\u{FE0F}" },
  { emoji: "party", label: "Celebration", icon: "\u{1F389}" },
  { emoji: "eyes", label: "Vu", icon: "\u{1F440}" },
  { emoji: "thinking", label: "Reflexion", icon: "\u{1F914}" },
  { emoji: "x", label: "Desaccord", icon: "\u{274C}" },
];

// Extended emoji picker with more options
export const EXTENDED_EMOJIS = [
  { category: "Positif", emojis: ["\u{1F44D}", "\u{2764}\u{FE0F}", "\u{1F389}", "\u{1F44F}", "\u{1F60D}", "\u{2705}"] },
  { category: "Neutre", emojis: ["\u{1F440}", "\u{1F914}", "\u{1F4AD}", "\u{1F4A1}", "\u{1F50D}", "\u{23F0}"] },
  { category: "Negatif", emojis: ["\u{274C}", "\u{26A0}\u{FE0F}", "\u{1F6AB}", "\u{1F4A2}", "\u{1F44E}", "\u{2753}"] },
];

interface ReactionPickerProps {
  onSelect: (emoji: EmojiType) => void;
  onClose: () => void;
  currentReactions?: EmojiType[];
  brandColor?: string;
  position?: "top" | "bottom";
}

export default function ReactionPicker({
  onSelect,
  onClose,
  currentReactions = [],
  brandColor = "#ff6600",
  position = "bottom",
}: ReactionPickerProps) {
  const [showExtended, setShowExtended] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  // Close on escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const handleQuickReaction = (reaction: Reaction) => {
    onSelect(reaction.emoji);
    onClose();
  };

  const mapExtendedToEmoji = (emojiIcon: string): EmojiType | null => {
    const mapping: Record<string, EmojiType> = {
      "\u{1F44D}": "thumbs_up",
      "\u{2764}\u{FE0F}": "heart",
      "\u{1F389}": "party",
      "\u{1F440}": "eyes",
      "\u{1F914}": "thinking",
      "\u{274C}": "x",
    };
    return mapping[emojiIcon] || null;
  };

  return (
    <div
      ref={pickerRef}
      className={`absolute z-50 ${
        position === "top" ? "bottom-full mb-2" : "top-full mt-2"
      } left-0 animate-in fade-in slide-in-from-bottom-2 duration-200`}
    >
      <div className="bg-bg-card border border-border rounded-2xl shadow-xl overflow-hidden">
        {/* Quick reactions */}
        <div className="p-2 flex gap-1">
          {QUICK_REACTIONS.map((reaction) => {
            const isSelected = currentReactions.includes(reaction.emoji);
            return (
              <button
                key={reaction.emoji}
                onClick={() => handleQuickReaction(reaction)}
                className={`w-9 h-9 rounded-xl flex items-center justify-center text-xl transition-all hover:scale-110 ${
                  isSelected
                    ? "bg-orange-muted ring-2"
                    : "hover:bg-bg-subtle"
                }`}
                style={{
                  "--tw-ring-color": isSelected ? brandColor : undefined,
                } as React.CSSProperties}
                title={reaction.label}
              >
                {reaction.icon}
              </button>
            );
          })}

          {/* Expand button */}
          <button
            onClick={() => setShowExtended(!showExtended)}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-text-muted hover:bg-bg-subtle transition-all"
            title="Plus d'emojis"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              className={`transition-transform ${showExtended ? "rotate-180" : ""}`}
            >
              <path
                d="M4 6l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Extended emoji picker */}
        {showExtended && (
          <div className="border-t border-border p-3 max-h-48 overflow-y-auto">
            {EXTENDED_EMOJIS.map((category) => (
              <div key={category.category} className="mb-3 last:mb-0">
                <p className="text-xs text-text-muted font-medium mb-2">
                  {category.category}
                </p>
                <div className="flex flex-wrap gap-1">
                  {category.emojis.map((emoji, idx) => {
                    const mappedEmoji = mapExtendedToEmoji(emoji);
                    const isQuickReaction = mappedEmoji !== null;
                    const isSelected = mappedEmoji && currentReactions.includes(mappedEmoji);

                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          if (mappedEmoji) {
                            onSelect(mappedEmoji);
                            onClose();
                          }
                        }}
                        disabled={!isQuickReaction}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg transition-all ${
                          isSelected
                            ? "bg-orange-muted ring-2"
                            : isQuickReaction
                            ? "hover:bg-bg-subtle hover:scale-110"
                            : "opacity-40 cursor-not-allowed"
                        }`}
                        style={{
                          "--tw-ring-color": isSelected ? brandColor : undefined,
                        } as React.CSSProperties}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
