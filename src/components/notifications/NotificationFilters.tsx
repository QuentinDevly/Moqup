"use client";

import { type NotificationFilter, getNotificationFilters } from "@/lib/notifications-smart";

// =============================================================================
// TYPES
// =============================================================================

interface NotificationFiltersProps {
  filter: NotificationFilter;
  onFilterChange: (filter: NotificationFilter) => void;
  unreadCount?: number;
  mentionCount?: number;
  className?: string;
}

// =============================================================================
// ICONS
// =============================================================================

function getFilterIcon(value: string) {
  switch (value) {
    case "all":
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="2" width="10" height="10" rx="1.5" />
          <path d="M2 5h10" />
        </svg>
      );
    case "unread":
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="7" cy="7" r="5" />
          <circle cx="7" cy="7" r="2" fill="currentColor" />
        </svg>
      );
    case "mentions":
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="7" cy="7" r="2.5" />
          <path d="M9.5 7a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM9.5 7v1a1.5 1.5 0 003 0V7a5 5 0 10-2 4" strokeLinecap="round" />
        </svg>
      );
    case "projects":
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12.5 6.5v5a1 1 0 01-1 1h-9a1 1 0 01-1-1v-7a1 1 0 011-1H5l1.5 2h5a1 1 0 011 1v0z" />
        </svg>
      );
    default:
      return null;
  }
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function NotificationFilters({
  filter,
  onFilterChange,
  unreadCount = 0,
  mentionCount = 0,
  className = "",
}: NotificationFiltersProps) {
  const filters = getNotificationFilters();

  const getCount = (value: string): number | undefined => {
    switch (value) {
      case "unread":
        return unreadCount > 0 ? unreadCount : undefined;
      case "mentions":
        return mentionCount > 0 ? mentionCount : undefined;
      default:
        return undefined;
    }
  };

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {filters.map((f) => {
        const isActive = filter === f.value;
        const count = getCount(f.value);

        return (
          <button
            key={f.value}
            onClick={() => onFilterChange(f.value)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
              isActive
                ? "bg-orange text-black shadow-[0_2px_10px_rgba(255,102,0,0.3)]"
                : "bg-bg-subtle text-text-muted hover:text-text hover:bg-bg-elevated"
            }`}
          >
            <span className={isActive ? "text-black" : ""}>
              {getFilterIcon(f.value)}
            </span>
            {f.label}
            {count !== undefined && (
              <span
                className={`min-w-[1.25rem] h-5 px-1.5 rounded-full text-xs font-bold flex items-center justify-center ${
                  isActive ? "bg-black/20 text-black" : "bg-orange-muted text-orange"
                }`}
              >
                {count > 99 ? "99+" : count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// =============================================================================
// COMPACT VARIANT (for header dropdown)
// =============================================================================

interface CompactFiltersProps {
  filter: NotificationFilter;
  onFilterChange: (filter: NotificationFilter) => void;
  unreadCount?: number;
}

export function CompactFilters({
  filter,
  onFilterChange,
  unreadCount = 0,
}: CompactFiltersProps) {
  const quickFilters: Array<{ value: NotificationFilter; label: string }> = [
    { value: "all", label: "Toutes" },
    { value: "unread", label: `Non lues${unreadCount > 0 ? ` (${unreadCount})` : ""}` },
    { value: "mentions", label: "Mentions" },
  ];

  return (
    <div className="flex border-b border-border">
      {quickFilters.map((f) => (
        <button
          key={f.value}
          onClick={() => onFilterChange(f.value)}
          className={`flex-1 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
            filter === f.value
              ? "text-orange border-orange"
              : "text-text-muted border-transparent hover:text-text"
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

// =============================================================================
// TYPE FILTER (for settings page)
// =============================================================================

interface TypeFilterProps {
  selectedTypes: string[];
  onTypesChange: (types: string[]) => void;
  className?: string;
}

const NOTIFICATION_TYPES = [
  { value: "new_annotation", label: "Annotations", icon: "annotation" },
  { value: "annotation_reply", label: "Reponses", icon: "reply" },
  { value: "file_upload", label: "Uploads", icon: "upload" },
  { value: "file_approved", label: "Approbations", icon: "check" },
  { value: "file_rejected", label: "Rejets", icon: "x" },
  { value: "mention", label: "Mentions", icon: "at" },
];

export function TypeFilter({
  selectedTypes,
  onTypesChange,
  className = "",
}: TypeFilterProps) {
  const toggleType = (type: string) => {
    if (selectedTypes.includes(type)) {
      onTypesChange(selectedTypes.filter((t) => t !== type));
    } else {
      onTypesChange([...selectedTypes, type]);
    }
  };

  const selectAll = () => {
    onTypesChange(NOTIFICATION_TYPES.map((t) => t.value));
  };

  const selectNone = () => {
    onTypesChange([]);
  };

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-text">Types de notifications</span>
        <div className="flex gap-2">
          <button
            onClick={selectAll}
            className="text-xs text-orange hover:text-orange-light transition-colors"
          >
            Tout selectionner
          </button>
          <span className="text-text-muted">|</span>
          <button
            onClick={selectNone}
            className="text-xs text-text-muted hover:text-text transition-colors"
          >
            Aucun
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {NOTIFICATION_TYPES.map((type) => {
          const isSelected = selectedTypes.includes(type.value);

          return (
            <button
              key={type.value}
              onClick={() => toggleType(type.value)}
              className={`flex items-center gap-2 p-3 rounded-lg border text-left text-sm transition-all ${
                isSelected
                  ? "border-orange bg-orange-subtle text-text"
                  : "border-border bg-bg-elevated text-text-muted hover:border-border-light"
              }`}
            >
              <div
                className={`w-4 h-4 rounded border flex items-center justify-center ${
                  isSelected ? "bg-orange border-orange" : "border-border"
                }`}
              >
                {isSelected && (
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="black" strokeWidth="2">
                    <path d="M2 5l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              {type.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// =============================================================================
// PRIORITY FILTER
// =============================================================================

interface PriorityFilterProps {
  selectedPriorities: string[];
  onPrioritiesChange: (priorities: string[]) => void;
  className?: string;
}

const PRIORITIES = [
  { value: "high", label: "Haute", color: "var(--error)", bgColor: "rgba(239, 68, 68, 0.1)" },
  { value: "medium", label: "Moyenne", color: "var(--orange)", bgColor: "rgba(255, 102, 0, 0.1)" },
  { value: "low", label: "Basse", color: "var(--text-muted)", bgColor: "var(--bg-subtle)" },
];

export function PriorityFilter({
  selectedPriorities,
  onPrioritiesChange,
  className = "",
}: PriorityFilterProps) {
  const togglePriority = (priority: string) => {
    if (selectedPriorities.includes(priority)) {
      onPrioritiesChange(selectedPriorities.filter((p) => p !== priority));
    } else {
      onPrioritiesChange([...selectedPriorities, priority]);
    }
  };

  return (
    <div className={className}>
      <span className="text-sm font-medium text-text block mb-3">Priorite</span>

      <div className="flex gap-2">
        {PRIORITIES.map((priority) => {
          const isSelected = selectedPriorities.includes(priority.value);

          return (
            <button
              key={priority.value}
              onClick={() => togglePriority(priority.value)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all ${
                isSelected
                  ? "border-orange bg-orange-subtle"
                  : "border-border bg-bg-elevated hover:border-border-light"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: priority.color }}
              />
              {priority.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
