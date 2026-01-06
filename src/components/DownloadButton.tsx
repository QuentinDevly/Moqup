"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { trackDownload, getFileDownloadCount } from "@/lib/downloads";

interface DownloadButtonProps {
  fileId: string;
  projectId: string;
  fileUrl: string;
  fileName: string;
  downloaderName?: string;
  downloaderEmail?: string;
  variant?: "primary" | "secondary" | "ghost" | "icon";
  size?: "sm" | "md" | "lg";
  showCount?: boolean;
  className?: string;
  onDownloadStart?: () => void;
  onDownloadComplete?: () => void;
  onDownloadError?: (error: string) => void;
}

// Download icon
function DownloadIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

// Check icon for success state
function CheckIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

// Loading spinner
function LoadingSpinner({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="animate-spin"
    >
      <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
      <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
    </svg>
  );
}

// Download count badge
function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;

  const displayCount = count > 99 ? "99+" : count.toString();

  return (
    <motion.span
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 text-[10px] font-bold bg-orange text-white rounded-full flex items-center justify-center shadow-sm"
    >
      {displayCount}
    </motion.span>
  );
}

export default function DownloadButton({
  fileId,
  projectId,
  fileUrl,
  fileName,
  downloaderName,
  downloaderEmail,
  variant = "primary",
  size = "md",
  showCount = true,
  className = "",
  onDownloadStart,
  onDownloadComplete,
  onDownloadError,
}: DownloadButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [downloadCount, setDownloadCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Fetch download count on mount
  useEffect(() => {
    if (showCount) {
      getFileDownloadCount(fileId).then(setDownloadCount);
    }
  }, [fileId, showCount]);

  // Get user agent
  const getUserAgent = useCallback(() => {
    if (typeof window !== "undefined") {
      return window.navigator.userAgent;
    }
    return null;
  }, []);

  // Handle download
  const handleDownload = async () => {
    if (downloading) return;

    setDownloading(true);
    setError(null);
    onDownloadStart?.();

    try {
      // Track the download
      const result = await trackDownload(fileId, projectId, {
        name: downloaderName,
        email: downloaderEmail,
        userAgent: getUserAgent() || undefined,
      });

      if (!result.success) {
        console.warn("Failed to track download:", result.error);
        // Continue with download even if tracking fails
      }

      // Open the file URL
      // Using window.open for better browser compatibility
      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = fileName;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Update count
      if (showCount) {
        setDownloadCount((prev) => prev + 1);
      }

      // Show success state
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);

      onDownloadComplete?.();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Erreur lors du telechargement";
      setError(errorMessage);
      onDownloadError?.(errorMessage);
    } finally {
      setDownloading(false);
    }
  };

  // Size classes
  const sizeClasses = {
    sm: "text-xs px-2.5 py-1.5",
    md: "text-sm px-4 py-2",
    lg: "text-base px-5 py-2.5",
  };

  const iconSizes = {
    sm: 14,
    md: 16,
    lg: 18,
  };

  // Variant classes
  const variantClasses = {
    primary:
      "bg-orange hover:bg-orange-hover text-white shadow-sm hover:shadow-md",
    secondary:
      "bg-bg-subtle hover:bg-bg-card text-text border border-border hover:border-orange/50",
    ghost:
      "bg-transparent hover:bg-bg-subtle text-text-secondary hover:text-text",
    icon:
      "bg-bg-subtle hover:bg-bg-card text-text-secondary hover:text-orange border border-border hover:border-orange/50 p-2",
  };

  // Icon-only variant
  if (variant === "icon") {
    return (
      <div className={`relative inline-flex ${className}`}>
        <motion.button
          onClick={handleDownload}
          disabled={downloading}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className={`
            relative rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed
            ${variantClasses.icon}
            ${size === "sm" ? "p-1.5" : size === "lg" ? "p-3" : "p-2"}
          `}
          title={`Telecharger ${fileName}`}
        >
          <AnimatePresence mode="wait">
            {downloading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
              >
                <LoadingSpinner size={iconSizes[size]} />
              </motion.div>
            ) : success ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                className="text-green-500"
              >
                <CheckIcon size={iconSizes[size]} />
              </motion.div>
            ) : (
              <motion.div
                key="download"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
              >
                <DownloadIcon size={iconSizes[size]} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {showCount && <CountBadge count={downloadCount} />}
      </div>
    );
  }

  // Button with text
  return (
    <div className={`relative inline-flex ${className}`}>
      <motion.button
        onClick={handleDownload}
        disabled={downloading}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={`
          relative flex items-center gap-2 font-medium rounded-lg transition-all duration-200
          disabled:opacity-50 disabled:cursor-not-allowed
          ${variantClasses[variant]}
          ${sizeClasses[size]}
        `}
      >
        <AnimatePresence mode="wait">
          {downloading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
            >
              <LoadingSpinner size={iconSizes[size]} />
            </motion.div>
          ) : success ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              className={variant === "primary" ? "" : "text-green-500"}
            >
              <CheckIcon size={iconSizes[size]} />
            </motion.div>
          ) : (
            <motion.div
              key="download"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
            >
              <DownloadIcon size={iconSizes[size]} />
            </motion.div>
          )}
        </AnimatePresence>

        <span>
          {downloading
            ? "Telechargement..."
            : success
            ? "Telecharge!"
            : "Telecharger"}
        </span>

        {showCount && downloadCount > 0 && (
          <span
            className={`
              ml-1 px-1.5 py-0.5 text-xs font-medium rounded-full
              ${
                variant === "primary"
                  ? "bg-white/20 text-white"
                  : "bg-bg-subtle text-text-muted"
              }
            `}
          >
            {downloadCount}
          </span>
        )}
      </motion.button>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="absolute top-full left-0 mt-2 px-3 py-2 text-xs text-red-500 bg-red-50 rounded-lg border border-red-100"
        >
          {error}
        </motion.div>
      )}
    </div>
  );
}

// Compact download link for inline use
export function DownloadLink({
  fileId,
  projectId,
  fileUrl,
  fileName,
  downloaderName,
  downloaderEmail,
  children,
  className = "",
  onDownload,
}: {
  fileId: string;
  projectId: string;
  fileUrl: string;
  fileName: string;
  downloaderName?: string;
  downloaderEmail?: string;
  children?: React.ReactNode;
  className?: string;
  onDownload?: () => void;
}) {
  const [downloading, setDownloading] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (downloading) return;

    setDownloading(true);

    try {
      // Track the download
      await trackDownload(fileId, projectId, {
        name: downloaderName,
        email: downloaderEmail,
        userAgent: typeof window !== "undefined" ? window.navigator.userAgent : undefined,
      });

      // Open file
      window.open(fileUrl, "_blank", "noopener,noreferrer");
      onDownload?.();
    } catch (err) {
      console.error("Download error:", err);
      // Still try to open the file
      window.open(fileUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <a
      href={fileUrl}
      onClick={handleClick}
      download={fileName}
      className={`
        inline-flex items-center gap-1.5 text-orange hover:text-orange-hover
        transition-colors cursor-pointer
        ${downloading ? "opacity-50 pointer-events-none" : ""}
        ${className}
      `}
    >
      {downloading ? (
        <LoadingSpinner size={14} />
      ) : (
        <DownloadIcon size={14} />
      )}
      {children || fileName}
    </a>
  );
}

// Download button with file info preview
export function DownloadButtonWithPreview({
  fileId,
  projectId,
  fileUrl,
  fileName,
  fileSize,
  fileType,
  downloaderName,
  downloaderEmail,
  thumbnailUrl,
  className = "",
}: DownloadButtonProps & {
  fileSize?: number;
  fileType?: "image" | "video" | "pdf";
  thumbnailUrl?: string;
}) {
  const [downloadCount, setDownloadCount] = useState(0);

  useEffect(() => {
    getFileDownloadCount(fileId).then(setDownloadCount);
  }, [fileId]);

  // Format file size
  const formatSize = (bytes?: number) => {
    if (!bytes) return null;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // File type icon
  const FileTypeIcon = () => {
    switch (fileType) {
      case "image":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
        );
      case "video":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="23 7 16 12 23 17 23 7" />
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
          </svg>
        );
      case "pdf":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
        );
      default:
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
            <polyline points="13 2 13 9 20 9" />
          </svg>
        );
    }
  };

  return (
    <div
      className={`
        flex items-center gap-4 p-4 bg-bg-card rounded-xl border border-border
        hover:border-orange/30 transition-colors
        ${className}
      `}
    >
      {/* Thumbnail or file type icon */}
      <div className="w-14 h-14 rounded-lg bg-bg-subtle overflow-hidden flex items-center justify-center shrink-0">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={fileName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-text-muted">
            <FileTypeIcon />
          </div>
        )}
      </div>

      {/* File info */}
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-text truncate">{fileName}</h4>
        <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5">
          {formatSize(fileSize) && <span>{formatSize(fileSize)}</span>}
          {formatSize(fileSize) && downloadCount > 0 && <span>-</span>}
          {downloadCount > 0 && (
            <span>
              {downloadCount} telechargement{downloadCount > 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>

      {/* Download button */}
      <DownloadButton
        fileId={fileId}
        projectId={projectId}
        fileUrl={fileUrl}
        fileName={fileName}
        downloaderName={downloaderName}
        downloaderEmail={downloaderEmail}
        variant="icon"
        size="md"
        showCount={false}
      />
    </div>
  );
}
