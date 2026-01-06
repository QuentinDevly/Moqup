"use client";

import { useState, useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from "react";
import MentionDropdown from "./MentionDropdown";
import type { MentionUser, TextSegment } from "@/lib/mentions";
import {
  getMentionTrigger,
  getMentionTriggerPosition,
  insertMention,
  filterMentionUsers,
  createEveryoneMention,
  parseTextWithMentions,
} from "@/lib/mentions";

export interface MentionInputRef {
  focus: () => void;
  clear: () => void;
  getValue: () => string;
  setValue: (value: string) => void;
}

interface MentionInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  disabled?: boolean;
  workspaceMembers: MentionUser[];
  currentUserId?: string;
  brandColor?: string;
  className?: string;
  rows?: number;
  includeEveryone?: boolean;
  loading?: boolean;
  showEmojiPicker?: boolean;
}

const MentionInput = forwardRef<MentionInputRef, MentionInputProps>(
  (
    {
      value,
      onChange,
      onSubmit,
      placeholder = "Ecris ton message...",
      disabled = false,
      workspaceMembers,
      currentUserId,
      brandColor = "#ff6600",
      className = "",
      rows = 2,
      includeEveryone = true,
      loading = false,
      showEmojiPicker = false,
    },
    ref
  ) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const dropdownContainerRef = useRef<HTMLDivElement>(null);

    // Mention dropdown state
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [filteredUsers, setFilteredUsers] = useState<MentionUser[]>([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number }>({
      top: 0,
      left: 0,
    });
    const [mentionQuery, setMentionQuery] = useState("");

    // Recent mentions tracking
    const recentMentionsRef = useRef<string[]>([]);

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      focus: () => textareaRef.current?.focus(),
      clear: () => onChange(""),
      getValue: () => value,
      setValue: (newValue: string) => onChange(newValue),
    }));

    // Get all users including "everyone" option
    const getAllUsers = useCallback(() => {
      const users = [...workspaceMembers];
      if (includeEveryone) {
        users.unshift(createEveryoneMention());
      }
      return users.map((u) => ({
        ...u,
        recentlyMentioned: recentMentionsRef.current.includes(u.id),
      }));
    }, [workspaceMembers, includeEveryone]);

    // Handle text input change
    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newValue = e.target.value;
        const cursorPosition = e.target.selectionStart || 0;

        onChange(newValue);

        // Check for mention trigger
        const query = getMentionTrigger(newValue, cursorPosition);

        if (query !== null) {
          const allUsers = getAllUsers();
          const filtered = filterMentionUsers(allUsers, query, currentUserId);
          setFilteredUsers(filtered);
          setMentionQuery(query);
          setSelectedIndex(0);
          setIsDropdownOpen(true);

          // Calculate dropdown position
          if (textareaRef.current) {
            const rect = textareaRef.current.getBoundingClientRect();
            setDropdownPosition({
              top: rect.height + 4,
              left: 0,
            });
          }
        } else {
          setIsDropdownOpen(false);
          setMentionQuery("");
        }
      },
      [onChange, getAllUsers, currentUserId]
    );

    // Handle keyboard navigation
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        // Handle dropdown navigation
        if (isDropdownOpen && filteredUsers.length > 0) {
          switch (e.key) {
            case "ArrowDown":
              e.preventDefault();
              setSelectedIndex((prev) => (prev + 1) % filteredUsers.length);
              return;

            case "ArrowUp":
              e.preventDefault();
              setSelectedIndex((prev) => (prev - 1 + filteredUsers.length) % filteredUsers.length);
              return;

            case "Enter":
              e.preventDefault();
              handleSelectUser(filteredUsers[selectedIndex]);
              return;

            case "Tab":
              e.preventDefault();
              handleSelectUser(filteredUsers[selectedIndex]);
              return;

            case "Escape":
              e.preventDefault();
              setIsDropdownOpen(false);
              return;
          }
        }

        // Handle submit on Enter (when not in dropdown and not shift+enter)
        if (e.key === "Enter" && !e.shiftKey && !isDropdownOpen) {
          e.preventDefault();
          onSubmit?.();
        }
      },
      [isDropdownOpen, filteredUsers, selectedIndex, onSubmit]
    );

    // Handle user selection from dropdown
    const handleSelectUser = useCallback(
      (user: MentionUser) => {
        if (!textareaRef.current) return;

        const cursorPosition = textareaRef.current.selectionStart || 0;
        const { text: newText, newCursorPosition } = insertMention(value, cursorPosition, user);

        onChange(newText);
        setIsDropdownOpen(false);
        setMentionQuery("");
        setSelectedIndex(0);

        // Track as recently mentioned
        if (!recentMentionsRef.current.includes(user.id)) {
          recentMentionsRef.current = [user.id, ...recentMentionsRef.current].slice(0, 5);
        }

        // Restore focus and cursor position
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.focus();
            textareaRef.current.setSelectionRange(newCursorPosition, newCursorPosition);
          }
        }, 0);
      },
      [value, onChange]
    );

    // Auto-resize textarea
    useEffect(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
        textareaRef.current.style.height = `${Math.max(
          textareaRef.current.scrollHeight,
          rows * 24
        )}px`;
      }
    }, [value, rows]);

    return (
      <div className={`relative ${className}`} ref={dropdownContainerRef}>
        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled || loading}
          rows={rows}
          className="input text-sm resize-none w-full min-h-[80px]"
          style={{
            paddingRight: showEmojiPicker ? "48px" : "16px",
          }}
        />

        {/* Mention Dropdown */}
        <MentionDropdown
          users={filteredUsers}
          isOpen={isDropdownOpen}
          selectedIndex={selectedIndex}
          onSelect={handleSelectUser}
          onClose={() => setIsDropdownOpen(false)}
          position={dropdownPosition}
          brandColor={brandColor}
          loading={loading}
        />

        {/* Optional emoji picker button */}
        {showEmojiPicker && (
          <button
            type="button"
            className="absolute right-3 top-3 p-1.5 rounded-lg hover:bg-bg-subtle transition-colors text-text-muted hover:text-text"
            title="Emoji"
            disabled={disabled}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="6.5" cy="7.5" r="1" fill="currentColor" />
              <circle cx="11.5" cy="7.5" r="1" fill="currentColor" />
              <path
                d="M6 11c.8 1.2 2 2 3 2s2.2-.8 3-2"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </div>
    );
  }
);

MentionInput.displayName = "MentionInput";

export default MentionInput;

/**
 * Component to render text with styled mentions
 */
interface MentionTextProps {
  text: string;
  brandColor?: string;
  onMentionClick?: (userId: string, displayName: string) => void;
  className?: string;
}

export function MentionText({
  text,
  brandColor = "#ff6600",
  onMentionClick,
  className = "",
}: MentionTextProps) {
  const segments = parseTextWithMentions(text);

  return (
    <span className={className}>
      {segments.map((segment, index) => {
        if (segment.type === "mention") {
          return (
            <span
              key={index}
              className="font-medium cursor-pointer hover:underline"
              style={{ color: brandColor }}
              onClick={() => onMentionClick?.(segment.userId!, segment.displayName!)}
              title={`Mentionné: ${segment.displayName}`}
            >
              {segment.content}
            </span>
          );
        }
        return <span key={index}>{segment.content}</span>;
      })}
    </span>
  );
}
