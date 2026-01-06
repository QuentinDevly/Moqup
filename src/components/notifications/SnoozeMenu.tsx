"use client";

import { useState, useEffect, useRef } from "react";
import { getSnoozeOptions, formatSnoozeTime, type SnoozeOption } from "@/lib/notifications-smart";

// =============================================================================
// TYPES
// =============================================================================

interface SnoozeMenuProps {
  onSelect: (until: Date) => void;
  onClose: () => void;
  position?: "left" | "right";
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function SnoozeMenu({
  onSelect,
  onClose,
  position = "right",
}: SnoozeMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [showCustom, setShowCustom] = useState(false);
  const [customDate, setCustomDate] = useState("");
  const [customTime, setCustomTime] = useState("09:00");

  const snoozeOptions = getSnoozeOptions();

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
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

  const handleOptionClick = (option: SnoozeOption) => {
    onSelect(option.getTime());
  };

  const handleCustomSubmit = () => {
    if (customDate && customTime) {
      const [hours, minutes] = customTime.split(":").map(Number);
      const date = new Date(customDate);
      date.setHours(hours, minutes, 0, 0);

      if (date > new Date()) {
        onSelect(date);
      }
    }
  };

  // Set default custom date to tomorrow
  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setCustomDate(tomorrow.toISOString().split("T")[0]);
  }, []);

  return (
    <div
      ref={menuRef}
      onClick={(e) => e.stopPropagation()}
      className={`absolute ${position === "right" ? "right-0" : "left-0"} top-full mt-1 z-50 w-64 bg-bg-card border border-border rounded-xl shadow-lg animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden`}
    >
      {!showCustom ? (
        <>
          {/* Header */}
          <div className="px-3 py-2 border-b border-border">
            <h4 className="text-sm font-medium text-text">Reporter</h4>
            <p className="text-xs text-text-muted mt-0.5">
              Un rappel sera envoye
            </p>
          </div>

          {/* Quick options */}
          <div className="py-1">
            {snoozeOptions.map((option) => {
              const previewTime = option.getTime();
              return (
                <button
                  key={option.value}
                  onClick={() => handleOptionClick(option)}
                  className="w-full flex items-center justify-between px-3 py-2 text-sm text-text-secondary hover:text-text hover:bg-bg-subtle transition-colors"
                >
                  <span>{option.label}</span>
                  <span className="text-xs text-text-muted">
                    {previewTime.toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Custom option */}
          <div className="border-t border-border">
            <button
              onClick={() => setShowCustom(true)}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-text hover:bg-bg-subtle transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="1.5" y="2.5" width="11" height="10" rx="1" />
                <path d="M1.5 5.5h11" />
                <path d="M4.5 1v2M9.5 1v2" strokeLinecap="round" />
              </svg>
              Choisir une date personnalisee
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Custom date picker */}
          <div className="px-3 py-2 border-b border-border flex items-center gap-2">
            <button
              onClick={() => setShowCustom(false)}
              className="p-1 rounded text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8.5 3.5L4.5 7l4 3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <h4 className="text-sm font-medium text-text">Date personnalisee</h4>
          </div>

          <div className="p-3 space-y-3">
            {/* Date input */}
            <div>
              <label className="text-xs text-text-muted block mb-1">Date</label>
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 bg-bg-elevated border border-border rounded-lg text-sm text-text focus:outline-none focus:border-orange"
              />
            </div>

            {/* Time input */}
            <div>
              <label className="text-xs text-text-muted block mb-1">Heure</label>
              <input
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                className="w-full px-3 py-2 bg-bg-elevated border border-border rounded-lg text-sm text-text focus:outline-none focus:border-orange"
              />
            </div>

            {/* Preview */}
            {customDate && customTime && (
              <div className="p-2 bg-bg-subtle rounded-lg">
                <p className="text-xs text-text-muted">Rappel prevu</p>
                <p className="text-sm text-text font-medium">
                  {new Date(`${customDate}T${customTime}`).toLocaleString("fr-FR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            )}

            {/* Submit */}
            <button
              onClick={handleCustomSubmit}
              disabled={!customDate || !customTime}
              className="w-full py-2 bg-orange text-black rounded-lg text-sm font-medium hover:bg-orange-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirmer
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// =============================================================================
// SNOOZE INDICATOR
// =============================================================================

interface SnoozeIndicatorProps {
  snoozeUntil: string;
  onUnsnooze?: () => void;
  compact?: boolean;
}

export function SnoozeIndicator({
  snoozeUntil,
  onUnsnooze,
  compact = false,
}: SnoozeIndicatorProps) {
  return (
    <div
      className={`flex items-center gap-2 ${
        compact
          ? "text-xs text-text-muted"
          : "px-3 py-2 bg-bg-subtle rounded-lg text-sm"
      }`}
    >
      <svg
        width={compact ? "12" : "14"}
        height={compact ? "12" : "14"}
        viewBox="0 0 14 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-orange"
      >
        <circle cx="7" cy="7" r="5.5" />
        <path d="M7 4v3l2 1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <span>
        Rappel {formatSnoozeTime(snoozeUntil)}
      </span>

      {onUnsnooze && !compact && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onUnsnooze();
          }}
          className="ml-auto text-text-muted hover:text-text transition-colors"
          title="Annuler le rappel"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10.5 3.5l-7 7M3.5 3.5l7 7" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

// =============================================================================
// SNOOZED NOTIFICATIONS LIST
// =============================================================================

interface SnoozedNotification {
  id: string;
  snooze_until: string;
  notification?: {
    title: string;
    message: string;
  };
}

interface SnoozedListProps {
  snoozed: SnoozedNotification[];
  onUnsnooze: (id: string) => void;
  className?: string;
}

export function SnoozedList({ snoozed, onUnsnooze, className = "" }: SnoozedListProps) {
  if (snoozed.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      <div className="flex items-center gap-2 mb-3">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--orange)" strokeWidth="1.5">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 5v3l2 1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h3 className="text-sm font-medium text-text">
          Notifications reportees ({snoozed.length})
        </h3>
      </div>

      <div className="space-y-2">
        {snoozed.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between p-3 bg-bg-elevated border border-border rounded-lg"
          >
            <div className="flex-1 min-w-0">
              {item.notification && (
                <>
                  <p className="text-sm text-text truncate">{item.notification.title}</p>
                  <p className="text-xs text-text-muted truncate">{item.notification.message}</p>
                </>
              )}
              <p className="text-xs text-orange mt-1">
                {formatSnoozeTime(item.snooze_until)}
              </p>
            </div>

            <button
              onClick={() => onUnsnooze(item.id)}
              className="ml-3 p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-bg-subtle transition-colors"
              title="Annuler"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M10.5 3.5l-7 7M3.5 3.5l7 7" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
