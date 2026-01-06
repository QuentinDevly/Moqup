"use client";

import { useEffect, useRef } from "react";
import type { MentionUser } from "@/lib/mentions";

interface MentionDropdownProps {
  users: MentionUser[];
  isOpen: boolean;
  selectedIndex: number;
  onSelect: (user: MentionUser) => void;
  onClose: () => void;
  position?: { top: number; left: number };
  brandColor?: string;
  loading?: boolean;
}

export default function MentionDropdown({
  users,
  isOpen,
  selectedIndex,
  onSelect,
  onClose,
  position,
  brandColor = "#ff6600",
  loading = false,
}: MentionDropdownProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Scroll selected item into view
  useEffect(() => {
    if (isOpen && itemRefs.current[selectedIndex]) {
      itemRefs.current[selectedIndex]?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [selectedIndex, isOpen]);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleBadge = (role?: string, isOwner?: boolean) => {
    if (isOwner) {
      return (
        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange/20 text-orange font-medium">
          Owner
        </span>
      );
    }
    if (role) {
      const roleColors: Record<string, string> = {
        admin: "bg-purple-500/20 text-purple-400",
        editor: "bg-blue-500/20 text-blue-400",
        viewer: "bg-gray-500/20 text-gray-400",
      };
      return (
        <span
          className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
            roleColors[role] || "bg-gray-500/20 text-gray-400"
          }`}
        >
          {role === "admin" ? "Admin" : role === "editor" ? "Editeur" : role === "viewer" ? "Lecteur" : role}
        </span>
      );
    }
    return null;
  };

  return (
    <div
      ref={dropdownRef}
      className="absolute z-50 w-64 max-h-64 overflow-hidden bg-bg-card border border-border rounded-xl shadow-lg animate-in fade-in-0 zoom-in-95 duration-150"
      style={
        position
          ? {
              top: position.top,
              left: position.left,
            }
          : undefined
      }
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-border bg-bg-elevated/50">
        <p className="text-xs text-text-muted font-medium">Mentionner quelqu&apos;un</p>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="p-4 flex items-center justify-center">
          <div
            className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin"
            style={{ borderColor: `${brandColor}40`, borderTopColor: "transparent" }}
          />
          <span className="ml-2 text-sm text-text-muted">Chargement...</span>
        </div>
      )}

      {/* Empty state */}
      {!loading && users.length === 0 && (
        <div className="p-4 text-center">
          <p className="text-sm text-text-muted">Aucun membre trouve</p>
        </div>
      )}

      {/* User list */}
      {!loading && users.length > 0 && (
        <div className="overflow-y-auto max-h-48">
          {users.map((user, index) => {
            const isSelected = index === selectedIndex;
            const isEveryone = user.id === "everyone";

            return (
              <button
                key={user.id}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                onClick={() => onSelect(user)}
                className={`w-full px-3 py-2.5 flex items-center gap-3 transition-colors text-left ${
                  isSelected
                    ? "bg-orange/10"
                    : "hover:bg-bg-subtle"
                }`}
                style={isSelected ? { backgroundColor: `${brandColor}15` } : undefined}
              >
                {/* Avatar */}
                {isEveryone ? (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${brandColor}20` }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke={brandColor}
                      strokeWidth="1.5"
                    >
                      <circle cx="8" cy="5" r="3" />
                      <circle cx="4" cy="6" r="2" />
                      <circle cx="12" cy="6" r="2" />
                      <path d="M8 10c-3 0-5 2-5 4h10c0-2-2-4-5-4z" />
                    </svg>
                  </div>
                ) : user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold"
                    style={{
                      backgroundColor: isSelected ? brandColor : `${brandColor}20`,
                      color: isSelected ? "#000" : brandColor,
                    }}
                  >
                    {getInitials(user.displayName)}
                  </div>
                )}

                {/* Name and info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-medium text-sm truncate"
                      style={isSelected ? { color: brandColor } : undefined}
                    >
                      {isEveryone ? "@tout le monde" : user.displayName}
                    </span>
                    {user.recentlyMentioned && !isEveryone && (
                      <span className="text-[10px] text-text-muted">Recent</span>
                    )}
                    {getRoleBadge(user.role, user.isOwner)}
                  </div>
                  {!isEveryone && (
                    <p className="text-xs text-text-muted truncate">{user.email}</p>
                  )}
                  {isEveryone && (
                    <p className="text-xs text-text-muted">Notifier tous les membres</p>
                  )}
                </div>

                {/* Selected indicator */}
                {isSelected && (
                  <div className="flex-shrink-0">
                    <kbd className="text-[10px] text-text-muted bg-bg-subtle px-1.5 py-0.5 rounded font-mono">
                      Entree
                    </kbd>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Footer hint */}
      <div className="px-3 py-2 border-t border-border bg-bg-elevated/50">
        <div className="flex items-center gap-3 text-[10px] text-text-muted">
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-bg-subtle rounded font-mono">↑</kbd>
            <kbd className="px-1 py-0.5 bg-bg-subtle rounded font-mono">↓</kbd>
            naviguer
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-bg-subtle rounded font-mono">Entree</kbd>
            selectionner
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-bg-subtle rounded font-mono">Echap</kbd>
            fermer
          </span>
        </div>
      </div>
    </div>
  );
}
