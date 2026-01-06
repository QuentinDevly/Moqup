"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";

interface OpenGraphData {
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  url: string;
}

interface LinkPreviewProps {
  url: string;
  brandColor?: string;
  compact?: boolean;
  onRemove?: () => void;
}

export default function LinkPreview({
  url,
  brandColor = "#ff6600",
  compact = false,
  onRemove,
}: LinkPreviewProps) {
  const [ogData, setOgData] = useState<OpenGraphData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const fetchOgData = async () => {
      setIsLoading(true);
      setError(false);

      try {
        // Call API to fetch OG data
        const response = await fetch(`/api/og-preview?url=${encodeURIComponent(url)}`);

        if (!response.ok) {
          throw new Error("Failed to fetch OG data");
        }

        const data = await response.json();
        setOgData(data);
      } catch (err) {
        console.error("Failed to fetch OG data:", err);
        setError(true);
        // Fallback to basic URL display
        setOgData({
          url,
          title: new URL(url).hostname,
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchOgData();
  }, [url]);

  const getDomain = (url: string): string => {
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch {
      return url;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl bg-bg-subtle border border-border animate-pulse">
        <div className="w-16 h-16 rounded-lg bg-bg-elevated shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="h-4 bg-bg-elevated rounded w-3/4" />
          <div className="h-3 bg-bg-elevated rounded w-1/2" />
        </div>
      </div>
    );
  }

  if (!ogData) {
    return null;
  }

  // Compact preview (inline)
  if (compact) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-bg-subtle hover:bg-bg-elevated border border-border transition-colors text-xs group"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          className="text-text-muted group-hover:text-orange"
          style={{ color: undefined }}
        >
          <path
            d="M5 7l2-2m-1.5-1.5L7 2a2.121 2.121 0 0 1 3 3l-1.5 1.5M7 5L5 7m1.5 1.5L5 10a2.121 2.121 0 0 1-3-3l1.5-1.5"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-text-muted group-hover:text-text truncate max-w-[150px]">
          {ogData.title || getDomain(url)}
        </span>
      </a>
    );
  }

  // Full preview card
  return (
    <div className="relative group rounded-xl border border-border bg-bg-subtle overflow-hidden hover:border-orange/30 transition-colors">
      {/* Remove button */}
      {onRemove && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onRemove();
          }}
          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-bg-elevated/80 backdrop-blur-sm flex items-center justify-center text-text-muted hover:text-text hover:bg-bg-card opacity-0 group-hover:opacity-100 transition-all z-10"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M9 3L3 9M3 3l6 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex gap-3 p-3"
      >
        {/* Image preview */}
        {ogData.image && !imageError && (
          <div className="relative w-20 h-20 rounded-lg bg-bg-elevated shrink-0 overflow-hidden">
            <Image
              src={ogData.image}
              alt={ogData.title || "Preview"}
              fill
              className="object-cover"
              onError={() => setImageError(true)}
              unoptimized
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Site name */}
          <p className="text-[10px] text-text-muted uppercase tracking-wide mb-1 flex items-center gap-1">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1" />
              <path d="M2 5h6M5 2v6" stroke="currentColor" strokeWidth="0.75" />
            </svg>
            {ogData.siteName || getDomain(url)}
          </p>

          {/* Title */}
          <p className="font-medium text-sm text-text line-clamp-1 group-hover:text-orange transition-colors">
            {ogData.title || getDomain(url)}
          </p>

          {/* Description */}
          {ogData.description && (
            <p className="text-xs text-text-muted mt-1 line-clamp-2">
              {ogData.description}
            </p>
          )}
        </div>
      </a>
    </div>
  );
}

// Image preview component for inline images
interface ImagePreviewProps {
  url: string;
  alt?: string;
  onRemove?: () => void;
}

export function ImagePreview({ url, alt = "Image", onRemove }: ImagePreviewProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);

  if (error) {
    return (
      <div className="flex items-center gap-2 p-3 rounded-xl bg-bg-subtle border border-border text-text-muted text-sm">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <rect
            x="2"
            y="2"
            width="12"
            height="12"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path
            d="M6 6l4 4M10 6l-4 4"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
        <span>Impossible de charger l&apos;image</span>
      </div>
    );
  }

  return (
    <div className="relative group rounded-xl overflow-hidden border border-border">
      {/* Remove button */}
      {onRemove && (
        <button
          onClick={onRemove}
          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 opacity-0 group-hover:opacity-100 transition-all z-10"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M9 3L3 9M3 3l6 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}

      {/* Loading skeleton */}
      {!isLoaded && (
        <div className="w-full h-48 bg-bg-subtle animate-pulse" />
      )}

      <img
        src={url}
        alt={alt}
        className={`max-w-full max-h-64 object-contain ${isLoaded ? "" : "hidden"}`}
        onLoad={() => setIsLoaded(true)}
        onError={() => setError(true)}
      />

      {/* Open in new tab */}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-black/50 backdrop-blur-sm text-white text-xs opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path
            d="M7 3L3 7M7 3v3M7 3H4"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Ouvrir
      </a>
    </div>
  );
}

// Extract URLs from text
export function extractUrls(text: string): string[] {
  const urlRegex = /(https?:\/\/[^\s<]+[^<.,:;"')\]\s])/g;
  return text.match(urlRegex) || [];
}

// Check if URL is an image
export function isImageUrl(url: string): boolean {
  const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp"];
  const lowerUrl = url.toLowerCase();
  return imageExtensions.some((ext) => lowerUrl.includes(ext));
}

// Render text with link previews
interface TextWithPreviewsProps {
  text: string;
  brandColor?: string;
  showPreviews?: boolean;
}

export function TextWithPreviews({
  text,
  brandColor = "#ff6600",
  showPreviews = true,
}: TextWithPreviewsProps) {
  const urls = extractUrls(text);

  if (!showPreviews || urls.length === 0) {
    return <span>{text}</span>;
  }

  // Separate images from regular links
  const imageUrls = urls.filter(isImageUrl);
  const linkUrls = urls.filter((url) => !isImageUrl(url));

  return (
    <div className="space-y-3">
      {/* Text content */}
      <span>{text}</span>

      {/* Image previews */}
      {imageUrls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {imageUrls.map((url, idx) => (
            <ImagePreview key={idx} url={url} />
          ))}
        </div>
      )}

      {/* Link previews */}
      {linkUrls.slice(0, 3).map((url, idx) => (
        <LinkPreview key={idx} url={url} brandColor={brandColor} />
      ))}

      {/* Show remaining count */}
      {linkUrls.length > 3 && (
        <p className="text-xs text-text-muted">
          +{linkUrls.length - 3} autre{linkUrls.length - 3 > 1 ? "s" : ""} lien{linkUrls.length - 3 > 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
