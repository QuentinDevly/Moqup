"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import type { FileDownload } from "@/types/database";
import {
  getFileDownloads,
  formatDownloadTime,
  parseUserAgent,
} from "@/lib/downloads";

interface FileDownloadHistoryProps {
  fileId: string;
  fileName?: string;
  initialDownloads?: FileDownload[];
  showHeader?: boolean;
  maxItems?: number;
  onLoadMore?: () => void;
  className?: string;
}

// Download icon
function DownloadIcon() {
  return (
    <svg
      width="16"
      height="16"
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

// User icon for anonymous downloads
function UserIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

// Browser/Device icon
function DeviceIcon({ userAgent }: { userAgent: string | null }) {
  const browser = parseUserAgent(userAgent);

  if (browser === "iOS" || browser === "Android") {
    return (
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
        <line x1="12" y1="18" x2="12.01" y2="18" />
      </svg>
    );
  }

  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

// Avatar component for downloader
function DownloaderAvatar({ name, email }: { name?: string | null; email?: string | null }) {
  const displayName = name || email || "Anonyme";
  const initial = displayName.charAt(0).toUpperCase();

  // Generate consistent color from name
  const colors = [
    "bg-orange/20 text-orange",
    "bg-blue-500/20 text-blue-500",
    "bg-purple-500/20 text-purple-500",
    "bg-emerald-500/20 text-emerald-500",
    "bg-pink-500/20 text-pink-500",
    "bg-amber-500/20 text-amber-500",
  ];
  const colorIndex = displayName.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;

  return (
    <div
      className={`w-8 h-8 rounded-full ${colors[colorIndex]} flex items-center justify-center text-xs font-bold shrink-0`}
      title={email || displayName}
    >
      {name || email ? initial : <UserIcon />}
    </div>
  );
}

// Single download item
function DownloadItem({
  download,
  isLast,
}: {
  download: FileDownload;
  isLast: boolean;
}) {
  const downloaderName = download.downloader_name || download.downloader_email || "Visiteur anonyme";
  const browser = parseUserAgent(download.user_agent);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-center gap-3 py-3 ${!isLast ? "border-b border-border/50" : ""}`}
    >
      <DownloaderAvatar
        name={download.downloader_name}
        email={download.downloader_email}
      />

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text truncate">
          {downloaderName}
        </p>
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <span className="flex items-center gap-1">
            <DeviceIcon userAgent={download.user_agent} />
            {browser}
          </span>
          <span>-</span>
          <span>{formatDownloadTime(download.downloaded_at)}</span>
        </div>
      </div>
    </motion.div>
  );
}

// Loading skeleton
function DownloadSkeleton() {
  return (
    <div className="flex items-center gap-3 py-3 animate-pulse">
      <div className="w-8 h-8 rounded-full bg-bg-subtle" />
      <div className="flex-1">
        <div className="h-4 w-32 bg-bg-subtle rounded mb-1" />
        <div className="h-3 w-24 bg-bg-subtle rounded" />
      </div>
    </div>
  );
}

// Empty state
function EmptyState() {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-bg-subtle rounded-2xl flex items-center justify-center mx-auto mb-4">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      </div>
      <h3 className="font-semibold text-lg mb-1 text-text">Aucun telechargement</h3>
      <p className="text-text-muted text-sm">
        L&apos;historique des telechargements apparaitra ici
      </p>
    </div>
  );
}

export default function FileDownloadHistory({
  fileId,
  fileName,
  initialDownloads,
  showHeader = true,
  maxItems = 10,
  onLoadMore,
  className = "",
}: FileDownloadHistoryProps) {
  const [downloads, setDownloads] = useState<FileDownload[]>(initialDownloads || []);
  const [loading, setLoading] = useState(!initialDownloads);
  const [totalCount, setTotalCount] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!initialDownloads) {
      fetchDownloads();
    }
  }, [fileId, initialDownloads]);

  async function fetchDownloads() {
    setLoading(true);
    const result = await getFileDownloads(fileId, { limit: maxItems });
    if (result.success && result.data) {
      setDownloads(result.data);
      setTotalCount(result.count || 0);
    }
    setLoading(false);
  }

  async function handleLoadMore() {
    if (onLoadMore) {
      onLoadMore();
      return;
    }

    setLoadingMore(true);
    const result = await getFileDownloads(fileId, {
      limit: maxItems,
      offset: downloads.length,
    });
    if (result.success && result.data) {
      setDownloads((prev) => [...prev, ...result.data!]);
    }
    setLoadingMore(false);
  }

  const hasMore = downloads.length < totalCount;

  return (
    <div className={`bg-bg-card rounded-xl border border-border ${className}`}>
      {showHeader && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange/10 flex items-center justify-center text-orange">
              <DownloadIcon />
            </div>
            <div>
              <h3 className="font-semibold text-text text-sm">
                Historique des telechargements
              </h3>
              {fileName && (
                <p className="text-xs text-text-muted truncate max-w-[200px]">
                  {fileName}
                </p>
              )}
            </div>
          </div>
          {totalCount > 0 && (
            <span className="text-xs font-medium text-text-muted bg-bg-subtle px-2 py-1 rounded-full">
              {totalCount} telechargement{totalCount > 1 ? "s" : ""}
            </span>
          )}
        </div>
      )}

      <div className="px-4">
        {loading ? (
          <div className="divide-y divide-border/50">
            {[...Array(3)].map((_, i) => (
              <DownloadSkeleton key={i} />
            ))}
          </div>
        ) : downloads.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div>
              {downloads.map((download, index) => (
                <DownloadItem
                  key={download.id}
                  download={download}
                  isLast={index === downloads.length - 1}
                />
              ))}
            </div>

            {hasMore && (
              <div className="py-3 text-center border-t border-border/50">
                <button
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="text-sm text-orange hover:text-orange-hover font-medium transition-colors disabled:opacity-50"
                >
                  {loadingMore ? "Chargement..." : "Voir plus"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Compact version for inline display
export function FileDownloadHistoryCompact({
  fileId,
  maxItems = 5,
}: {
  fileId: string;
  maxItems?: number;
}) {
  const [downloads, setDownloads] = useState<FileDownload[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      const result = await getFileDownloads(fileId, { limit: maxItems });
      if (result.success && result.data) {
        setDownloads(result.data);
      }
      setLoading(false);
    }
    fetch();
  }, [fileId, maxItems]);

  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center gap-2 animate-pulse">
            <div className="w-6 h-6 rounded-full bg-bg-subtle" />
            <div className="h-3 w-24 bg-bg-subtle rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (downloads.length === 0) {
    return (
      <p className="text-sm text-text-muted">Aucun telechargement</p>
    );
  }

  return (
    <div className="space-y-2">
      {downloads.map((download) => {
        const name = download.downloader_name || download.downloader_email || "Anonyme";
        return (
          <div key={download.id} className="flex items-center gap-2 text-sm">
            <DownloaderAvatar
              name={download.downloader_name}
              email={download.downloader_email}
            />
            <span className="text-text truncate flex-1">{name}</span>
            <span className="text-text-muted text-xs">
              {formatDownloadTime(download.downloaded_at)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
