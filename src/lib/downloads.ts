import { createClient } from "@/lib/supabase/client";
import type { FileDownload } from "@/types/database";

// Type for downloader information
export interface DownloaderInfo {
  name?: string;
  email?: string;
  ipHash?: string;
  userAgent?: string;
}

// Type for download record with file info
export interface FileDownloadWithFile extends FileDownload {
  file?: {
    id: string;
    title: string;
    type: "image" | "video" | "pdf";
  };
}

// Result type for operations
export interface DownloadResult {
  success: boolean;
  error?: string;
  data?: FileDownload;
}

// Result type for queries
export interface DownloadsQueryResult {
  success: boolean;
  error?: string;
  data?: FileDownload[];
  count?: number;
}

/**
 * Track a file download
 * Records download information to the database
 */
export async function trackDownload(
  fileId: string,
  projectId: string,
  downloaderInfo?: DownloaderInfo
): Promise<DownloadResult> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("file_downloads")
    .insert({
      file_id: fileId,
      project_id: projectId,
      downloader_name: downloaderInfo?.name || null,
      downloader_email: downloaderInfo?.email || null,
      downloader_ip_hash: downloaderInfo?.ipHash || null,
      user_agent: downloaderInfo?.userAgent || null,
    })
    .select()
    .single();

  if (error) {
    console.error("Error tracking download:", error);
    return { success: false, error: error.message };
  }

  return { success: true, data };
}

/**
 * Get download history for a specific file
 * Returns downloads sorted by most recent first
 */
export async function getFileDownloads(
  fileId: string,
  options?: {
    limit?: number;
    offset?: number;
  }
): Promise<DownloadsQueryResult> {
  const supabase = createClient();
  const limit = options?.limit || 50;
  const offset = options?.offset || 0;

  // Get total count
  const { count: totalCount, error: countError } = await supabase
    .from("file_downloads")
    .select("*", { count: "exact", head: true })
    .eq("file_id", fileId);

  if (countError) {
    console.error("Error counting file downloads:", countError);
    return { success: false, error: countError.message };
  }

  // Get downloads
  const { data, error } = await supabase
    .from("file_downloads")
    .select("*")
    .eq("file_id", fileId)
    .order("downloaded_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error("Error fetching file downloads:", error);
    return { success: false, error: error.message };
  }

  return {
    success: true,
    data: data || [],
    count: totalCount || 0,
  };
}

/**
 * Get all downloads for a project
 * Returns downloads sorted by most recent first, with optional file info
 */
export async function getProjectDownloads(
  projectId: string,
  options?: {
    limit?: number;
    offset?: number;
    includeFileInfo?: boolean;
  }
): Promise<DownloadsQueryResult & { data?: FileDownloadWithFile[] }> {
  const supabase = createClient();
  const limit = options?.limit || 50;
  const offset = options?.offset || 0;
  const includeFileInfo = options?.includeFileInfo ?? true;

  // Get total count
  const { count: totalCount, error: countError } = await supabase
    .from("file_downloads")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);

  if (countError) {
    console.error("Error counting project downloads:", countError);
    return { success: false, error: countError.message };
  }

  // Get downloads
  const { data, error } = await supabase
    .from("file_downloads")
    .select("*")
    .eq("project_id", projectId)
    .order("downloaded_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error("Error fetching project downloads:", error);
    return { success: false, error: error.message };
  }

  // If file info needed, fetch files separately
  let downloadsWithFiles: FileDownloadWithFile[] = data || [];
  if (includeFileInfo && data && data.length > 0) {
    const fileIds = [...new Set(data.map(d => d.file_id))];
    const { data: files } = await supabase
      .from("files")
      .select("id, title, type")
      .in("id", fileIds);

    const filesMap = new Map(files?.map(f => [f.id, f]) || []);
    downloadsWithFiles = data.map(d => ({
      ...d,
      file: filesMap.get(d.file_id) as { id: string; title: string; type: "image" | "video" | "pdf" } | undefined,
    }));
  }

  return {
    success: true,
    data: downloadsWithFiles,
    count: totalCount || 0,
  };
}

/**
 * Get download count for a file
 */
export async function getFileDownloadCount(fileId: string): Promise<number> {
  const supabase = createClient();

  const { count, error } = await supabase
    .from("file_downloads")
    .select("*", { count: "exact", head: true })
    .eq("file_id", fileId);

  if (error) {
    console.error("Error counting downloads:", error);
    return 0;
  }

  return count || 0;
}

/**
 * Get download count for a project
 */
export async function getProjectDownloadCount(projectId: string): Promise<number> {
  const supabase = createClient();

  const { count, error } = await supabase
    .from("file_downloads")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);

  if (error) {
    console.error("Error counting project downloads:", error);
    return 0;
  }

  return count || 0;
}

/**
 * Format relative time in French for download timestamps
 */
export function formatDownloadTime(date: string | Date): string {
  const now = new Date();
  const then = new Date(date);
  const diffInSeconds = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return "A l'instant";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `Il y a ${diffInMinutes} min`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `Il y a ${diffInHours}h`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) {
    return "Hier";
  }
  if (diffInDays < 7) {
    return `Il y a ${diffInDays} jours`;
  }

  // Format as date for older downloads
  return then.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: diffInDays > 365 ? "numeric" : undefined,
  });
}

/**
 * Parse user agent to get a readable browser/device description
 */
export function parseUserAgent(userAgent: string | null): string {
  if (!userAgent) return "Inconnu";

  // Common browser detection
  if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) {
    return "Chrome";
  }
  if (userAgent.includes("Firefox")) {
    return "Firefox";
  }
  if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) {
    return "Safari";
  }
  if (userAgent.includes("Edg")) {
    return "Edge";
  }
  if (userAgent.includes("Opera") || userAgent.includes("OPR")) {
    return "Opera";
  }

  // Mobile detection
  if (userAgent.includes("iPhone") || userAgent.includes("iPad")) {
    return "iOS";
  }
  if (userAgent.includes("Android")) {
    return "Android";
  }

  return "Navigateur";
}

/**
 * Get download statistics for a file
 */
export async function getFileDownloadStats(fileId: string): Promise<{
  total: number;
  uniqueDownloaders: number;
  lastDownload: string | null;
}> {
  const supabase = createClient();

  // Get all downloads for the file
  const { data, error } = await supabase
    .from("file_downloads")
    .select("downloader_email, downloader_ip_hash, downloaded_at")
    .eq("file_id", fileId)
    .order("downloaded_at", { ascending: false });

  if (error || !data) {
    return { total: 0, uniqueDownloaders: 0, lastDownload: null };
  }

  // Calculate unique downloaders by email or IP hash
  const uniqueIdentifiers = new Set<string>();
  data.forEach((download) => {
    const identifier = download.downloader_email || download.downloader_ip_hash;
    if (identifier) {
      uniqueIdentifiers.add(identifier);
    }
  });

  return {
    total: data.length,
    uniqueDownloaders: uniqueIdentifiers.size || data.length,
    lastDownload: data[0]?.downloaded_at || null,
  };
}
