import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Font,
  Link,
} from "@react-pdf/renderer";
import type { Project, Annotation, Workspace } from "@/types/database";
import type { ExportOptions, FileWithAnnotations } from "@/lib/export";

// Register fonts for better typography
Font.register({
  family: "Inter",
  fonts: [
    {
      src: "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff2",
      fontWeight: 400,
    },
    {
      src: "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYAZ9hjp-Ek-_EeA.woff2",
      fontWeight: 600,
    },
    {
      src: "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuFuYAZ9hjp-Ek-_EeA.woff2",
      fontWeight: 700,
    },
  ],
});

const ORANGE = "#ff6600";
const ORANGE_LIGHT = "#fff3eb";
const GRAY = "#666666";
const GRAY_LIGHT = "#999999";
const BORDER = "#e5e5e5";

const styles = StyleSheet.create({
  page: {
    fontFamily: "Inter",
    fontSize: 10,
    paddingTop: 60,
    paddingBottom: 60,
    paddingHorizontal: 40,
    backgroundColor: "#ffffff",
  },
  // Cover page styles
  coverPage: {
    fontFamily: "Inter",
    padding: 40,
    backgroundColor: "#ffffff",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
  },
  coverLogo: {
    width: 80,
    height: 80,
    marginBottom: 30,
    borderRadius: 12,
    objectFit: "cover",
  },
  coverLogoPlaceholder: {
    width: 80,
    height: 80,
    marginBottom: 30,
    borderRadius: 12,
    backgroundColor: ORANGE,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  coverLogoText: {
    color: "#ffffff",
    fontSize: 32,
    fontWeight: 700,
  },
  coverTitle: {
    fontSize: 28,
    fontWeight: 700,
    color: "#1a1a1a",
    marginBottom: 10,
    textAlign: "center",
  },
  coverSubtitle: {
    fontSize: 14,
    color: GRAY,
    marginBottom: 40,
    textAlign: "center",
  },
  coverMeta: {
    marginTop: 20,
    padding: 20,
    backgroundColor: ORANGE_LIGHT,
    borderRadius: 8,
    width: "100%",
    maxWidth: 400,
  },
  coverMetaRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  coverMetaLabel: {
    fontSize: 10,
    color: GRAY_LIGHT,
    width: 80,
  },
  coverMetaValue: {
    fontSize: 10,
    color: "#1a1a1a",
    fontWeight: 600,
    flex: 1,
  },
  coverBrand: {
    marginTop: 60,
    alignItems: "center",
  },
  coverBrandText: {
    fontSize: 10,
    color: GRAY_LIGHT,
  },
  coverBrandName: {
    fontSize: 12,
    color: ORANGE,
    fontWeight: 600,
    marginTop: 4,
  },
  // Header
  header: {
    position: "absolute",
    top: 20,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingBottom: 10,
  },
  headerLogo: {
    width: 24,
    height: 24,
    borderRadius: 4,
  },
  headerTitle: {
    fontSize: 10,
    color: GRAY,
  },
  headerPage: {
    fontSize: 9,
    color: GRAY_LIGHT,
  },
  // Footer
  footer: {
    position: "absolute",
    bottom: 20,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 10,
  },
  footerText: {
    fontSize: 8,
    color: GRAY_LIGHT,
  },
  // TOC styles
  tocTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: "#1a1a1a",
    marginBottom: 30,
    borderBottomWidth: 2,
    borderBottomColor: ORANGE,
    paddingBottom: 10,
  },
  tocItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  tocItemNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: ORANGE,
    color: "#ffffff",
    fontSize: 10,
    fontWeight: 600,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  tocItemText: {
    flex: 1,
    fontSize: 11,
    color: "#1a1a1a",
  },
  tocItemAnnotations: {
    fontSize: 9,
    color: GRAY_LIGHT,
    backgroundColor: ORANGE_LIGHT,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  // Summary section
  summarySection: {
    marginBottom: 40,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: "#1a1a1a",
    marginBottom: 20,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 15,
  },
  summaryCard: {
    width: "30%",
    padding: 15,
    backgroundColor: ORANGE_LIGHT,
    borderRadius: 8,
    alignItems: "center",
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 700,
    color: ORANGE,
    marginBottom: 5,
  },
  summaryLabel: {
    fontSize: 9,
    color: GRAY,
    textAlign: "center",
  },
  // File section styles
  fileSection: {
    marginBottom: 30,
  },
  fileSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: ORANGE,
  },
  fileNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: ORANGE,
    color: "#ffffff",
    fontSize: 12,
    fontWeight: 700,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  fileTitle: {
    fontSize: 14,
    fontWeight: 600,
    color: "#1a1a1a",
    flex: 1,
  },
  fileStatus: {
    fontSize: 9,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    fontWeight: 600,
  },
  fileThumbnail: {
    width: "100%",
    maxHeight: 300,
    objectFit: "contain",
    marginBottom: 15,
    borderRadius: 8,
    border: `1px solid ${BORDER}`,
  },
  // Annotation styles
  annotationList: {
    marginTop: 10,
  },
  annotationItem: {
    flexDirection: "row",
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  annotationNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: ORANGE_LIGHT,
    color: ORANGE,
    fontSize: 10,
    fontWeight: 700,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    flexShrink: 0,
  },
  annotationContent: {
    flex: 1,
  },
  annotationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    flexWrap: "wrap",
  },
  annotationAuthor: {
    fontSize: 10,
    fontWeight: 600,
    color: ORANGE,
    marginRight: 8,
  },
  annotationDate: {
    fontSize: 8,
    color: GRAY_LIGHT,
    marginRight: 8,
  },
  annotationPosition: {
    fontSize: 8,
    color: GRAY_LIGHT,
    backgroundColor: ORANGE_LIGHT,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 8,
  },
  annotationTimestamp: {
    fontSize: 8,
    color: GRAY_LIGHT,
    backgroundColor: ORANGE_LIGHT,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  annotationComment: {
    fontSize: 10,
    color: "#1a1a1a",
    lineHeight: 1.5,
  },
  annotationStatus: {
    fontSize: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    fontWeight: 600,
    marginTop: 6,
    alignSelf: "flex-start",
  },
  statusResolved: {
    backgroundColor: "#dcfce7",
    color: "#15803d",
  },
  statusPending: {
    backgroundColor: "#fef3c7",
    color: "#b45309",
  },
  // Empty state
  emptyState: {
    padding: 30,
    alignItems: "center",
    backgroundColor: ORANGE_LIGHT,
    borderRadius: 8,
  },
  emptyStateText: {
    fontSize: 11,
    color: GRAY,
  },
});

// Re-export from lib/export for compatibility
export type { ExportOptions, FileWithAnnotations } from "@/lib/export";

export interface PDFReportProps {
  project: Project;
  workspace: Workspace;
  files: FileWithAnnotations[];
  options: ExportOptions;
  exportDate: string;
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const formatTime = (seconds: number | null) => {
  if (seconds === null) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case "approved":
      return { backgroundColor: "#dcfce7", color: "#15803d" };
    case "rejected":
      return { backgroundColor: "#fee2e2", color: "#dc2626" };
    case "review":
      return { backgroundColor: "#fef3c7", color: "#b45309" };
    default:
      return { backgroundColor: ORANGE_LIGHT, color: GRAY };
  }
};

const getStatusLabel = (status: string) => {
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

// Cover Page Component
const CoverPage = ({
  project,
  workspace,
  exportDate,
}: {
  project: Project;
  workspace: Workspace;
  exportDate: string;
}) => (
  <Page size="A4" style={styles.coverPage}>
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      {workspace.logo_url ? (
        <Image src={workspace.logo_url} style={styles.coverLogo} />
      ) : (
        <View style={styles.coverLogoPlaceholder}>
          <Text style={styles.coverLogoText}>
            {workspace.name.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}

      <Text style={styles.coverTitle}>{project.name}</Text>
      <Text style={styles.coverSubtitle}>Rapport des annotations</Text>

      <View style={styles.coverMeta}>
        {project.client_name && (
          <View style={styles.coverMetaRow}>
            <Text style={styles.coverMetaLabel}>Client</Text>
            <Text style={styles.coverMetaValue}>{project.client_name}</Text>
          </View>
        )}
        <View style={styles.coverMetaRow}>
          <Text style={styles.coverMetaLabel}>Workspace</Text>
          <Text style={styles.coverMetaValue}>{workspace.name}</Text>
        </View>
        <View style={styles.coverMetaRow}>
          <Text style={styles.coverMetaLabel}>Cree le</Text>
          <Text style={styles.coverMetaValue}>
            {formatDate(project.created_at)}
          </Text>
        </View>
        <View style={[styles.coverMetaRow, { marginBottom: 0 }]}>
          <Text style={styles.coverMetaLabel}>Exporte le</Text>
          <Text style={styles.coverMetaValue}>{formatDate(exportDate)}</Text>
        </View>
      </View>

      <View style={styles.coverBrand}>
        <Text style={styles.coverBrandText}>Genere avec</Text>
        <Text style={styles.coverBrandName}>Moqup</Text>
      </View>
    </View>
  </Page>
);

// Table of Contents Component
const TableOfContents = ({
  files,
  annotations,
}: {
  files: FileWithAnnotations[];
  annotations: Map<string, Annotation[]>;
}) => (
  <Page size="A4" style={styles.page}>
    <Text style={styles.tocTitle}>Table des matieres</Text>
    {files.map((file, index) => (
      <View key={file.id} style={styles.tocItem}>
        <View style={styles.tocItemNumber}>
          <Text>{index + 1}</Text>
        </View>
        <Text style={styles.tocItemText}>{file.title}</Text>
        <Text style={styles.tocItemAnnotations}>
          {annotations.get(file.id)?.length || 0} annotations
        </Text>
      </View>
    ))}
  </Page>
);

// Summary Page Component
const SummaryPage = ({
  files,
  annotations,
}: {
  files: FileWithAnnotations[];
  annotations: Map<string, Annotation[]>;
}) => {
  const allAnnotations = Array.from(annotations.values()).flat();
  const totalAnnotations = allAnnotations.length;
  const resolvedCount = allAnnotations.filter((a) => a.resolved).length;
  const pendingCount = totalAnnotations - resolvedCount;

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.summarySection}>
        <Text style={styles.summaryTitle}>Resume</Text>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{files.length}</Text>
            <Text style={styles.summaryLabel}>Fichiers</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{totalAnnotations}</Text>
            <Text style={styles.summaryLabel}>Annotations totales</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{pendingCount}</Text>
            <Text style={styles.summaryLabel}>En attente</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{resolvedCount}</Text>
            <Text style={styles.summaryLabel}>Resolues</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>
              {totalAnnotations > 0
                ? Math.round((resolvedCount / totalAnnotations) * 100)
                : 0}
              %
            </Text>
            <Text style={styles.summaryLabel}>Taux de resolution</Text>
          </View>
        </View>
      </View>
    </Page>
  );
};

// File Detail Component
const FileDetail = ({
  file,
  fileIndex,
  annotations,
  options,
}: {
  file: FileWithAnnotations;
  fileIndex: number;
  annotations: Annotation[];
  options: ExportOptions;
}) => {
  const filteredAnnotations = annotations.filter((a) => {
    if (options.includeResolved && options.includePending) return true;
    if (options.includeResolved && !options.includePending) return a.resolved;
    if (!options.includeResolved && options.includePending) return !a.resolved;
    return false;
  });

  // Filter out replies if not included
  const displayAnnotations = options.includeReplies
    ? filteredAnnotations
    : filteredAnnotations.filter((a) => !a.parent_id);

  return (
    <Page size="A4" style={styles.page} wrap>
      <View style={styles.fileSection}>
        <View style={styles.fileSectionHeader}>
          <View style={styles.fileNumber}>
            <Text>{fileIndex + 1}</Text>
          </View>
          <Text style={styles.fileTitle}>{file.title}</Text>
          <Text style={[styles.fileStatus, getStatusStyle(file.status)]}>
            {getStatusLabel(file.status)}
          </Text>
        </View>

        {options.includeThumbnails && file.url && (
          <Image src={file.url} style={styles.fileThumbnail} />
        )}

        <View style={styles.annotationList}>
          {displayAnnotations.length > 0 ? (
            displayAnnotations.map((annotation, index) => (
              <View key={annotation.id} style={styles.annotationItem} wrap={false}>
                <View style={styles.annotationNumber}>
                  <Text>{index + 1}</Text>
                </View>
                <View style={styles.annotationContent}>
                  <View style={styles.annotationHeader}>
                    <Text style={styles.annotationAuthor}>
                      {annotation.author_name}
                    </Text>
                    <Text style={styles.annotationDate}>
                      {formatDate(annotation.created_at)}
                    </Text>
                    <Text style={styles.annotationPosition}>
                      x: {annotation.x_percent.toFixed(1)}% | y:{" "}
                      {annotation.y_percent.toFixed(1)}%
                    </Text>
                    {annotation.timestamp !== null && (
                      <Text style={styles.annotationTimestamp}>
                        @ {formatTime(annotation.timestamp)}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.annotationComment}>
                    {annotation.comment}
                  </Text>
                  <Text
                    style={[
                      styles.annotationStatus,
                      annotation.resolved
                        ? styles.statusResolved
                        : styles.statusPending,
                    ]}
                  >
                    {annotation.resolved ? "Resolu" : "En attente"}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                Aucune annotation pour ce fichier
              </Text>
            </View>
          )}
        </View>
      </View>
    </Page>
  );
};

// Main PDF Report Component
export default function PDFReport({
  project,
  workspace,
  files,
  options,
  exportDate,
}: PDFReportProps) {
  // Filter files if specific ones are selected
  const filteredFiles = options.selectedFileIds?.length
    ? files.filter((f) => options.selectedFileIds?.includes(f.id))
    : files;

  // Create annotations map
  const annotationsMap = new Map<string, Annotation[]>();
  filteredFiles.forEach((file) => {
    annotationsMap.set(file.id, file.annotations || []);
  });

  return (
    <Document
      title={`${project.name} - Rapport des annotations`}
      author={workspace.name}
      subject="Rapport des annotations de projet"
      creator="Moqup"
    >
      <CoverPage
        project={project}
        workspace={workspace}
        exportDate={exportDate}
      />
      <TableOfContents files={filteredFiles} annotations={annotationsMap} />
      <SummaryPage files={filteredFiles} annotations={annotationsMap} />
      {filteredFiles.map((file, index) => (
        <FileDetail
          key={file.id}
          file={file}
          fileIndex={index}
          annotations={annotationsMap.get(file.id) || []}
          options={options}
        />
      ))}
    </Document>
  );
}
