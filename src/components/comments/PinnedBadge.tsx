"use client";

import { useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

interface PinnedBadgeProps {
  annotationId: string;
  isPinned: boolean;
  pinnedAt?: string;
  canPin: boolean;
  onPinChange?: () => void;
  brandColor?: string;
  size?: "sm" | "md";
}

export default function PinnedBadge({
  annotationId,
  isPinned,
  pinnedAt,
  canPin,
  onPinChange,
  brandColor = "#ff6600",
  size = "md",
}: PinnedBadgeProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const supabase = createClient();

  const togglePin = useCallback(async () => {
    if (!canPin) return;
    setIsLoading(true);

    try {
      if (isPinned) {
        // Remove pin
        await supabase
          .from("annotation_pins")
          .delete()
          .eq("annotation_id", annotationId);
      } else {
        // Add pin
        const { data: { user } } = await supabase.auth.getUser();
        await supabase.from("annotation_pins").insert({
          annotation_id: annotationId,
          pinned_by: user?.id || null,
        });
      }

      onPinChange?.();
    } catch (error) {
      console.error("Failed to toggle pin:", error);
    } finally {
      setIsLoading(false);
    }
  }, [supabase, annotationId, isPinned, canPin, onPinChange]);

  const formatPinnedDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const iconSize = size === "sm" ? 12 : 14;
  const badgeClasses = size === "sm"
    ? "px-1.5 py-0.5 text-[10px] gap-1"
    : "px-2 py-1 text-xs gap-1.5";

  // Just show badge if pinned and can't edit
  if (isPinned && !canPin) {
    return (
      <div
        className={`relative inline-flex items-center ${badgeClasses} rounded-full font-medium`}
        style={{
          backgroundColor: `${brandColor}20`,
          color: brandColor,
        }}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 14 14"
          fill="none"
        >
          <path
            d="M8.5 1.5L12.5 5.5L7.5 10.5L5 13L4.5 9.5L1 9L4 6L8.5 1.5Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>Epingle</span>

        {/* Tooltip */}
        {showTooltip && pinnedAt && (
          <div
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 bg-bg-elevated border border-border rounded-lg shadow-lg text-xs whitespace-nowrap z-50 animate-in fade-in slide-in-from-bottom-1 duration-150"
          >
            <p className="text-text">Epingle le {formatPinnedDate(pinnedAt)}</p>
            <div
              className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-bg-elevated border-r border-b border-border rotate-45 -mt-1"
            />
          </div>
        )}
      </div>
    );
  }

  // Show toggle button if can pin
  if (canPin) {
    return (
      <button
        onClick={togglePin}
        disabled={isLoading}
        className={`relative inline-flex items-center ${badgeClasses} rounded-full font-medium transition-all ${
          isPinned
            ? "bg-orange-muted text-orange hover:bg-orange hover:text-black"
            : "bg-bg-subtle text-text-muted hover:bg-bg-elevated hover:text-text"
        }`}
        style={{
          backgroundColor: isPinned ? `${brandColor}20` : undefined,
          color: isPinned ? brandColor : undefined,
        }}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        title={isPinned ? "Desepingler" : "Epingler"}
      >
        {isLoading ? (
          <svg
            className="animate-spin"
            width={iconSize}
            height={iconSize}
            viewBox="0 0 14 14"
            fill="none"
          >
            <circle
              cx="7"
              cy="7"
              r="5"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="20"
              strokeDashoffset="8"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg
            width={iconSize}
            height={iconSize}
            viewBox="0 0 14 14"
            fill="none"
          >
            <path
              d="M8.5 1.5L12.5 5.5L7.5 10.5L5 13L4.5 9.5L1 9L4 6L8.5 1.5Z"
              fill={isPinned ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        <span>{isPinned ? "Epingle" : "Epingler"}</span>

        {/* Tooltip */}
        {showTooltip && isPinned && pinnedAt && (
          <div
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 bg-bg-elevated border border-border rounded-lg shadow-lg text-xs whitespace-nowrap z-50 animate-in fade-in slide-in-from-bottom-1 duration-150"
          >
            <p className="text-text">Epingle le {formatPinnedDate(pinnedAt)}</p>
            <div
              className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-bg-elevated border-r border-b border-border rotate-45 -mt-1"
            />
          </div>
        )}
      </button>
    );
  }

  return null;
}

// Component to display pinned annotations at the top
interface PinnedAnnotationsListProps {
  annotations: Array<{
    id: string;
    isPinned: boolean;
    pinnedAt?: string;
  }>;
  renderAnnotation: (id: string) => React.ReactNode;
  brandColor?: string;
}

export function PinnedAnnotationsList({
  annotations,
  renderAnnotation,
  brandColor = "#ff6600",
}: PinnedAnnotationsListProps) {
  const pinnedAnnotations = annotations.filter((a) => a.isPinned);

  if (pinnedAnnotations.length === 0) {
    return null;
  }

  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-3 px-2">
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          style={{ color: brandColor }}
        >
          <path
            d="M8.5 1.5L12.5 5.5L7.5 10.5L5 13L4.5 9.5L1 9L4 6L8.5 1.5Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-xs font-medium text-text-muted">
          {pinnedAnnotations.length} annotation{pinnedAnnotations.length > 1 ? "s" : ""} epinglee{pinnedAnnotations.length > 1 ? "s" : ""}
        </span>
      </div>
      <div className="space-y-3">
        {pinnedAnnotations.map((annotation) => (
          <div
            key={annotation.id}
            className="relative"
          >
            <div
              className="absolute left-0 top-0 bottom-0 w-1 rounded-full"
              style={{ backgroundColor: brandColor }}
            />
            {renderAnnotation(annotation.id)}
          </div>
        ))}
      </div>
    </div>
  );
}
