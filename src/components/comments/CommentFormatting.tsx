"use client";

import { useMemo } from "react";
import { parseMarkdown, type ParsedToken } from "@/lib/markdown";
import { extractUrls, isImageUrl } from "./LinkPreview";
import LinkPreview, { ImagePreview } from "./LinkPreview";

interface CommentFormattingProps {
  text: string;
  brandColor?: string;
  showLinkPreviews?: boolean;
  showImagePreviews?: boolean;
  className?: string;
}

export default function CommentFormatting({
  text,
  brandColor = "#ff6600",
  showLinkPreviews = true,
  showImagePreviews = true,
  className = "",
}: CommentFormattingProps) {
  const tokens = useMemo(() => parseMarkdown(text), [text]);
  const urls = useMemo(() => extractUrls(text), [text]);

  const imageUrls = useMemo(
    () => (showImagePreviews ? urls.filter(isImageUrl) : []),
    [urls, showImagePreviews]
  );

  const linkUrls = useMemo(
    () => (showLinkPreviews ? urls.filter((url) => !isImageUrl(url)) : []),
    [urls, showLinkPreviews]
  );

  const renderToken = (token: ParsedToken, idx: number) => {
    switch (token.type) {
      case "bold":
        return (
          <strong key={idx} className="font-semibold text-text">
            {token.content}
          </strong>
        );

      case "italic":
        return (
          <em key={idx} className="italic">
            {token.content}
          </em>
        );

      case "code":
        return (
          <code
            key={idx}
            className="px-1.5 py-0.5 bg-bg-elevated rounded text-orange font-mono text-[0.85em]"
            style={{ color: brandColor }}
          >
            {token.content}
          </code>
        );

      case "link":
        return (
          <a
            key={idx}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:no-underline transition-colors"
            style={{ color: brandColor }}
          >
            {token.content}
          </a>
        );

      case "list_item":
        return (
          <li key={idx} className="ml-4 flex items-start gap-2">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full mt-2 shrink-0"
              style={{ backgroundColor: brandColor }}
            />
            <span>{token.content}</span>
          </li>
        );

      case "newline":
        return <br key={idx} />;

      case "mention":
        return (
          <span
            key={idx}
            className="inline-flex items-center px-1.5 py-0.5 rounded bg-orange-muted font-medium text-[0.9em]"
            style={{
              backgroundColor: `${brandColor}20`,
              color: brandColor,
            }}
          >
            @{token.content}
          </span>
        );

      case "text":
      default:
        return <span key={idx}>{token.content}</span>;
    }
  };

  // Check if content has list items
  const hasListItems = tokens.some((t) => t.type === "list_item");

  return (
    <div className={className}>
      {/* Formatted text content */}
      {hasListItems ? (
        <ul className="space-y-1">
          {tokens.map((token, idx) => renderToken(token, idx))}
        </ul>
      ) : (
        <p className="whitespace-pre-wrap break-words">
          {tokens.map((token, idx) => renderToken(token, idx))}
        </p>
      )}

      {/* Image previews */}
      {imageUrls.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {imageUrls.slice(0, 4).map((url, idx) => (
            <div key={idx} className="max-w-[200px]">
              <ImagePreview url={url} />
            </div>
          ))}
          {imageUrls.length > 4 && (
            <div className="flex items-center justify-center w-[100px] h-[100px] rounded-xl bg-bg-subtle text-text-muted text-sm">
              +{imageUrls.length - 4}
            </div>
          )}
        </div>
      )}

      {/* Link previews */}
      {linkUrls.length > 0 && (
        <div className="mt-3 space-y-2">
          {linkUrls.slice(0, 2).map((url, idx) => (
            <LinkPreview key={idx} url={url} brandColor={brandColor} />
          ))}
          {linkUrls.length > 2 && (
            <p className="text-xs text-text-muted">
              +{linkUrls.length - 2} autre{linkUrls.length - 2 > 1 ? "s" : ""} lien{linkUrls.length - 2 > 1 ? "s" : ""}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// Quoted text block component
interface QuoteBlockProps {
  text: string;
  authorName?: string;
  brandColor?: string;
  onClick?: () => void;
}

export function QuoteBlock({
  text,
  authorName,
  brandColor = "#ff6600",
  onClick,
}: QuoteBlockProps) {
  return (
    <div
      className={`pl-3 py-2 border-l-2 bg-bg-subtle/50 rounded-r-lg ${
        onClick ? "cursor-pointer hover:bg-bg-subtle" : ""
      }`}
      style={{ borderColor: `${brandColor}50` }}
      onClick={onClick}
    >
      {authorName && (
        <p className="text-xs text-text-muted font-medium mb-1">
          {authorName} a ecrit :
        </p>
      )}
      <p className="text-sm text-text-secondary italic line-clamp-2">
        &quot;{text}&quot;
      </p>
    </div>
  );
}

// Edit history display
interface EditHistoryItem {
  previousContent: string;
  editedAt: string;
}

interface EditHistoryProps {
  history: EditHistoryItem[];
  brandColor?: string;
}

export function EditHistory({ history, brandColor = "#ff6600" }: EditHistoryProps) {
  if (history.length === 0) return null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <details className="group">
      <summary className="text-xs text-text-muted cursor-pointer hover:text-text flex items-center gap-1">
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          className="transition-transform group-open:rotate-90"
        >
          <path
            d="M4 2l4 4-4 4"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {history.length} modification{history.length > 1 ? "s" : ""}
      </summary>
      <div className="mt-2 space-y-2 pl-4 border-l-2 border-border">
        {history.map((item, idx) => (
          <div key={idx} className="text-xs">
            <p className="text-text-muted mb-1">{formatDate(item.editedAt)}</p>
            <p className="text-text-secondary line-through opacity-60">
              {item.previousContent}
            </p>
          </div>
        ))}
      </div>
    </details>
  );
}

// Accepted answer badge
interface AcceptedAnswerBadgeProps {
  brandColor?: string;
  size?: "sm" | "md";
}

export function AcceptedAnswerBadge({
  brandColor = "#ff6600",
  size = "md",
}: AcceptedAnswerBadgeProps) {
  const iconSize = size === "sm" ? 12 : 14;
  const badgeClasses = size === "sm"
    ? "px-1.5 py-0.5 text-[10px] gap-1"
    : "px-2 py-1 text-xs gap-1.5";

  return (
    <span
      className={`inline-flex items-center ${badgeClasses} rounded-full font-semibold bg-success/15 text-success`}
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 14 14"
        fill="none"
      >
        <path
          d="M3.5 7l2.5 2.5 4.5-4.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Reponse acceptee
    </span>
  );
}

// Modified indicator
interface ModifiedIndicatorProps {
  editedAt: string;
  editCount: number;
}

export function ModifiedIndicator({ editedAt, editCount }: ModifiedIndicatorProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return "a l'instant";
    if (diffMins < 60) return `il y a ${diffMins} min`;
    if (diffHours < 24) return `il y a ${diffHours}h`;
    return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  };

  return (
    <span
      className="text-xs text-text-muted italic cursor-help"
      title={`Modifie ${editCount} fois. Derniere modification: ${formatDate(editedAt)}`}
    >
      (modifie)
    </span>
  );
}
