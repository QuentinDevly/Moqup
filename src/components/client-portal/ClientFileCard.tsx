"use client";

import { useState } from "react";

interface FileData {
  id: string;
  title: string;
  type: "image" | "video" | "pdf";
  url: string;
  thumbnail_url?: string | null;
  status: string;
  version: number;
  duration?: number | null;
  page_count?: number | null;
  annotations?: { id: string; resolved: boolean }[];
}

interface ClientFileCardProps {
  file: FileData;
  onSelect: () => void;
  isSelected?: boolean;
  brandColor?: string;
}

export default function ClientFileCard({
  file,
  onSelect,
  isSelected = false,
  brandColor = "#ff6600",
}: ClientFileCardProps) {
  const [imageError, setImageError] = useState(false);

  const statusConfig = {
    draft: { label: "Brouillon", bg: "rgba(102, 102, 102, 0.15)", text: "#666666" },
    review: { label: "A reviewer", bg: "rgba(255, 204, 0, 0.15)", text: "#ffcc00" },
    approved: { label: "Approuve", bg: "rgba(0, 210, 106, 0.15)", text: "#00d26a" },
    rejected: { label: "Modifications", bg: "rgba(255, 59, 48, 0.15)", text: "#ff3b30" },
  };

  const status = statusConfig[file.status as keyof typeof statusConfig] || statusConfig.review;
  const unresolvedCount = file.annotations?.filter((a) => !a.resolved).length || 0;

  const formatDuration = (seconds: number | null | undefined): string => {
    if (!seconds || isNaN(seconds)) return "";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const getTypeIcon = () => {
    switch (file.type) {
      case "video":
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="2" />
            <path d="M10 9l5 3-5 3V9z" fill="currentColor" />
          </svg>
        );
      case "pdf":
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"
              stroke="currentColor"
              strokeWidth="2"
            />
            <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="2" />
          </svg>
        );
      default:
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
            <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
            <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
    }
  };

  // Get thumbnail URL
  const thumbnailUrl = file.thumbnail_url || (file.type === "image" ? file.url : null);

  return (
    <button
      onClick={onSelect}
      className={`w-full text-left group relative rounded-2xl overflow-hidden transition-all duration-300 ${
        isSelected
          ? "ring-2 shadow-xl scale-[1.02]"
          : "hover:shadow-lg hover:scale-[1.01]"
      }`}
      style={{
        "--tw-ring-color": isSelected ? brandColor : undefined,
        boxShadow: isSelected ? `0 8px 30px ${brandColor}30` : undefined,
      } as React.CSSProperties}
    >
      {/* Thumbnail */}
      <div className="aspect-[4/3] bg-bg-elevated relative overflow-hidden">
        {thumbnailUrl && !imageError ? (
          <img
            src={thumbnailUrl}
            alt={file.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-bg-subtle">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: `${brandColor}20`, color: brandColor }}
            >
              {getTypeIcon()}
            </div>
          </div>
        )}

        {/* Status badge */}
        <div
          className="absolute top-3 left-3 px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-sm"
          style={{ backgroundColor: status.bg, color: status.text }}
        >
          {status.label}
        </div>

        {/* Type badge */}
        <div className="absolute top-3 right-3 px-2.5 py-1.5 rounded-lg bg-black/60 backdrop-blur-sm text-white text-xs font-medium flex items-center gap-1.5">
          {getTypeIcon()}
          {file.type === "video" && file.duration && (
            <span>{formatDuration(file.duration)}</span>
          )}
          {file.type === "pdf" && file.page_count && (
            <span>{file.page_count} p.</span>
          )}
        </div>

        {/* Unresolved annotations badge */}
        {unresolvedCount > 0 && (
          <div
            className="absolute bottom-3 right-3 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-black"
            style={{
              backgroundColor: brandColor,
              boxShadow: `0 4px 10px ${brandColor}50`,
            }}
          >
            {unresolvedCount}
          </div>
        )}

        {/* Hover overlay */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center"
          style={{ backgroundColor: `${brandColor}20` }}
        >
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center text-black"
            style={{
              backgroundColor: brandColor,
              boxShadow: `0 4px 20px ${brandColor}60`,
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="p-4 bg-bg-card border-t border-border">
        <h3 className="font-semibold text-text truncate mb-1">{file.title}</h3>
        <div className="flex items-center gap-3 text-xs text-text-muted">
          <span className="flex items-center gap-1">
            <span style={{ color: brandColor }}>v</span>
            {file.version}
          </span>
          {file.annotations && file.annotations.length > 0 && (
            <span className="flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <path
                  d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
              {file.annotations.length}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
