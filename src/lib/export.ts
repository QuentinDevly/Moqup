import type { Project, File, Annotation, Workspace } from "@/types/database";

export type ExportPeriod = "all" | "7days" | "30days";

export interface ExportOptions {
  includeResolved: boolean;
  includePending: boolean;
  includeThumbnails: boolean;
  includeReplies: boolean;
  selectedFileIds?: string[];
  format: "pdf" | "csv";
  period: ExportPeriod;
  sendEmail?: boolean;
  emailRecipients?: string[];
}

export interface FileWithAnnotations extends File {
  annotations: Annotation[];
}

export interface ExportData {
  project: Project;
  workspace: Workspace;
  files: FileWithAnnotations[];
}

/**
 * Format date to French locale
 */
export const formatDateFR = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

/**
 * Format timestamp (seconds) to MM:SS
 */
export const formatTimestamp = (seconds: number | null): string | null => {
  if (seconds === null) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

/**
 * Get status label in French
 */
export const getStatusLabel = (status: string): string => {
  switch (status) {
    case "approved":
      return "Valide";
    case "rejected":
      return "Refuse";
    case "review":
      return "En review";
    default:
      return "Brouillon";
  }
};

/**
 * Escape CSV field - wrap in quotes if contains special characters
 */
const escapeCSVField = (field: string | number | null): string => {
  if (field === null || field === undefined) return "";
  const str = String(field);
  // If contains comma, newline, or quotes, wrap in quotes and escape internal quotes
  if (str.includes(",") || str.includes("\n") || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Export annotations to CSV format
 */
export const exportToCSV = (
  data: ExportData,
  options: ExportOptions
): string => {
  const { project, files } = data;

  // Filter files if specific ones are selected
  const filteredFiles = options.selectedFileIds?.length
    ? files.filter((f) => options.selectedFileIds?.includes(f.id))
    : files;

  // CSV Header
  const headers = [
    "Projet",
    "Fichier",
    "Type",
    "Statut Fichier",
    "Position X (%)",
    "Position Y (%)",
    "Timestamp",
    "Commentaire",
    "Auteur",
    "Date",
    "Statut Annotation",
    "Est une reponse",
  ];

  const rows: string[][] = [headers];

  // Process each file
  filteredFiles.forEach((file) => {
    const annotations = file.annotations || [];

    // Filter annotations based on options
    const filteredAnnotations = annotations.filter((a) => {
      // Filter by resolved/pending status
      if (options.includeResolved && options.includePending) {
        // Include all
      } else if (options.includeResolved && !options.includePending) {
        if (!a.resolved) return false;
      } else if (!options.includeResolved && options.includePending) {
        if (a.resolved) return false;
      } else {
        return false; // Neither selected, include none
      }

      // Filter replies
      if (!options.includeReplies && a.parent_id) {
        return false;
      }

      return true;
    });

    // Add rows for each annotation
    filteredAnnotations.forEach((annotation) => {
      rows.push([
        escapeCSVField(project.name),
        escapeCSVField(file.title),
        escapeCSVField(file.type === "image" ? "Image" : "Video"),
        escapeCSVField(getStatusLabel(file.status)),
        escapeCSVField(annotation.x_percent.toFixed(2)),
        escapeCSVField(annotation.y_percent.toFixed(2)),
        escapeCSVField(formatTimestamp(annotation.timestamp) || "-"),
        escapeCSVField(annotation.comment),
        escapeCSVField(annotation.author_name),
        escapeCSVField(formatDateFR(annotation.created_at)),
        escapeCSVField(annotation.resolved ? "Resolu" : "En attente"),
        escapeCSVField(annotation.parent_id ? "Oui" : "Non"),
      ]);
    });

    // If no annotations, still add file info
    if (filteredAnnotations.length === 0) {
      rows.push([
        escapeCSVField(project.name),
        escapeCSVField(file.title),
        escapeCSVField(file.type === "image" ? "Image" : "Video"),
        escapeCSVField(getStatusLabel(file.status)),
        "-",
        "-",
        "-",
        "(Aucune annotation)",
        "-",
        "-",
        "-",
        "-",
      ]);
    }
  });

  // Convert rows to CSV string
  return rows.map((row) => row.join(",")).join("\n");
};

/**
 * Download a file in the browser
 */
export const downloadFile = (
  content: string | Blob,
  filename: string,
  mimeType: string
): void => {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Download CSV export
 */
export const downloadCSV = (data: ExportData, options: ExportOptions): void => {
  const csvContent = exportToCSV(data, options);
  const filename = `${data.project.name.replace(/[^a-zA-Z0-9]/g, "_")}_annotations_${
    new Date().toISOString().split("T")[0]
  }.csv`;

  // Add BOM for Excel compatibility with UTF-8
  const bom = "\uFEFF";
  downloadFile(bom + csvContent, filename, "text/csv;charset=utf-8");
};

/**
 * Generate export filename
 */
export const generateExportFilename = (
  projectName: string,
  format: "pdf" | "csv"
): string => {
  const sanitizedName = projectName.replace(/[^a-zA-Z0-9]/g, "_");
  const date = new Date().toISOString().split("T")[0];
  return `${sanitizedName}_rapport_${date}.${format}`;
};

/**
 * Get the date cutoff for period filter
 */
export const getPeriodCutoff = (period: ExportPeriod): Date | null => {
  if (period === "all") return null;

  const now = new Date();
  if (period === "7days") {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (period === "30days") {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
  return null;
};

/**
 * Filter annotations by period
 */
export const filterAnnotationsByPeriod = (
  annotations: Annotation[],
  period: ExportPeriod
): Annotation[] => {
  const cutoff = getPeriodCutoff(period);
  if (!cutoff) return annotations;

  return annotations.filter((a) => new Date(a.created_at) >= cutoff);
};

/**
 * Calculate export statistics
 */
export const calculateExportStats = (
  files: FileWithAnnotations[],
  options: ExportOptions
): {
  totalFiles: number;
  totalAnnotations: number;
  resolvedCount: number;
  pendingCount: number;
} => {
  const filteredFiles = options.selectedFileIds?.length
    ? files.filter((f) => options.selectedFileIds?.includes(f.id))
    : files;

  let totalAnnotations = 0;
  let resolvedCount = 0;
  let pendingCount = 0;

  filteredFiles.forEach((file) => {
    let annotations = file.annotations || [];

    // Filter by period
    annotations = filterAnnotationsByPeriod(annotations, options.period);

    annotations.forEach((a) => {
      // Skip replies if not included
      if (!options.includeReplies && a.parent_id) return;

      // Count based on filter
      if (options.includeResolved && a.resolved) {
        totalAnnotations++;
        resolvedCount++;
      }
      if (options.includePending && !a.resolved) {
        totalAnnotations++;
        pendingCount++;
      }
    });
  });

  return {
    totalFiles: filteredFiles.length,
    totalAnnotations,
    resolvedCount,
    pendingCount,
  };
};

/**
 * Get period label in French
 */
export const getPeriodLabel = (period: ExportPeriod): string => {
  switch (period) {
    case "7days":
      return "7 derniers jours";
    case "30days":
      return "30 derniers jours";
    default:
      return "Tout";
  }
};
