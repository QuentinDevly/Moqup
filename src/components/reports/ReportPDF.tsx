"use client";

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  pdf,
} from "@react-pdf/renderer";
import type { ReportData, Dashboard, WidgetConfig } from "@/lib/reports-types";

interface ReportPDFProps {
  dashboard: Dashboard;
  data: ReportData;
  workspaceName: string;
  workspaceLogo?: string | null;
  period: string;
  generatedAt?: string;
}

// PDF Styles
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  logo: {
    width: 50,
    height: 50,
  },
  headerText: {
    flex: 1,
    marginLeft: 15,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 12,
    color: "#6b7280",
  },
  date: {
    fontSize: 10,
    color: "#9ca3af",
    textAlign: "right",
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 10,
    paddingBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 15,
  },
  statCard: {
    width: "22%",
    padding: 15,
    backgroundColor: "#f9fafb",
    borderRadius: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#ff6600",
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 10,
    color: "#6b7280",
  },
  table: {
    marginTop: 10,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f3f4f6",
    padding: 10,
    borderRadius: 4,
  },
  tableHeaderCell: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#374151",
    flex: 1,
  },
  tableRow: {
    flexDirection: "row",
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  tableCell: {
    fontSize: 10,
    color: "#4b5563",
    flex: 1,
  },
  chartPlaceholder: {
    height: 150,
    backgroundColor: "#f9fafb",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderStyle: "dashed",
  },
  chartPlaceholderText: {
    fontSize: 12,
    color: "#9ca3af",
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  footerText: {
    fontSize: 8,
    color: "#9ca3af",
  },
  pageNumber: {
    fontSize: 8,
    color: "#9ca3af",
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: "#e5e7eb",
    borderRadius: 4,
    marginRight: 10,
  },
  progressFill: {
    height: 8,
    backgroundColor: "#22c55e",
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#22c55e",
  },
  annotationSummary: {
    flexDirection: "row",
    gap: 20,
    marginTop: 10,
  },
  annotationItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  annotationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  annotationLabel: {
    fontSize: 11,
    color: "#4b5563",
  },
  annotationValue: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#111827",
    marginLeft: 5,
  },
});

// PDF Document Component
function ReportPDFDocument({
  dashboard,
  data,
  workspaceName,
  workspaceLogo,
  period,
  generatedAt,
}: ReportPDFProps) {
  const formatNumber = (num: number) => {
    return num.toLocaleString("fr-FR");
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const resolutionRate =
    data.annotationBreakdown.pending + data.annotationBreakdown.resolved > 0
      ? Math.round(
          (data.annotationBreakdown.resolved /
            (data.annotationBreakdown.pending + data.annotationBreakdown.resolved)) *
            100
        )
      : 0;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          {workspaceLogo && <Image src={workspaceLogo} style={styles.logo} />}
          <View style={styles.headerText}>
            <Text style={styles.title}>{dashboard.name}</Text>
            <Text style={styles.subtitle}>{workspaceName}</Text>
          </View>
          <View>
            <Text style={styles.date}>Periode: {period}</Text>
            <Text style={styles.date}>
              Genere le {formatDate(generatedAt || new Date().toISOString())}
            </Text>
          </View>
        </View>

        {/* Overview Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vue d'ensemble</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{formatNumber(data.overview.totalViews)}</Text>
              <Text style={styles.statLabel}>Vues totales</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{formatNumber(data.overview.uniqueVisitors)}</Text>
              <Text style={styles.statLabel}>Visiteurs uniques</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{formatNumber(data.overview.totalAnnotations)}</Text>
              <Text style={styles.statLabel}>Annotations</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{data.overview.engagementRate}%</Text>
              <Text style={styles.statLabel}>Taux d'engagement</Text>
            </View>
          </View>
        </View>

        {/* Resolution Rate */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Taux de resolution des annotations</Text>
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${resolutionRate}%` }]} />
            </View>
            <Text style={styles.progressText}>{resolutionRate}%</Text>
          </View>
          <View style={styles.annotationSummary}>
            <View style={styles.annotationItem}>
              <View style={[styles.annotationDot, { backgroundColor: "#ff6600" }]} />
              <Text style={styles.annotationLabel}>En attente</Text>
              <Text style={styles.annotationValue}>{data.annotationBreakdown.pending}</Text>
            </View>
            <View style={styles.annotationItem}>
              <View style={[styles.annotationDot, { backgroundColor: "#22c55e" }]} />
              <Text style={styles.annotationLabel}>Resolues</Text>
              <Text style={styles.annotationValue}>{data.annotationBreakdown.resolved}</Text>
            </View>
          </View>
        </View>

        {/* Top Projects */}
        {data.topProjects.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Top 5 projets</Text>
            <View style={styles.table}>
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderCell, { flex: 2 }]}>Projet</Text>
                <Text style={styles.tableHeaderCell}>Vues</Text>
                <Text style={styles.tableHeaderCell}>Visiteurs</Text>
              </View>
              {data.topProjects.slice(0, 5).map((project, index) => (
                <View key={project.projectId} style={styles.tableRow}>
                  <Text style={[styles.tableCell, { flex: 2 }]}>
                    {index + 1}. {project.projectName}
                  </Text>
                  <Text style={styles.tableCell}>{formatNumber(project.totalViews)}</Text>
                  <Text style={styles.tableCell}>{formatNumber(project.uniqueVisitors)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Daily Stats Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activite quotidienne (derniers 7 jours)</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableHeaderCell}>Date</Text>
              <Text style={styles.tableHeaderCell}>Vues</Text>
              <Text style={styles.tableHeaderCell}>Visiteurs</Text>
              <Text style={styles.tableHeaderCell}>Annotations</Text>
            </View>
            {data.dailyStats.slice(-7).map((stat) => (
              <View key={stat.date} style={styles.tableRow}>
                <Text style={styles.tableCell}>{formatDate(stat.date)}</Text>
                <Text style={styles.tableCell}>{formatNumber(stat.views)}</Text>
                <Text style={styles.tableCell}>{formatNumber(stat.uniqueVisitors)}</Text>
                <Text style={styles.tableCell}>{formatNumber(stat.annotations)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            Rapport genere par Moqup - {workspaceName}
          </Text>
          <Text
            style={styles.pageNumber}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`}
          />
        </View>
      </Page>

      {/* Second page for collaborator and client stats if available */}
      {(data.collaboratorStats.length > 0 || data.clientStats.length > 0) && (
        <Page size="A4" style={styles.page}>
          {/* Collaborator Stats */}
          {data.collaboratorStats.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Activite par collaborateur</Text>
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderCell, { flex: 2 }]}>Collaborateur</Text>
                  <Text style={styles.tableHeaderCell}>Annotations</Text>
                  <Text style={styles.tableHeaderCell}>Fichiers</Text>
                </View>
                {data.collaboratorStats.slice(0, 10).map((collab) => (
                  <View key={collab.userId} style={styles.tableRow}>
                    <Text style={[styles.tableCell, { flex: 2 }]}>{collab.name}</Text>
                    <Text style={styles.tableCell}>{formatNumber(collab.annotationsCount)}</Text>
                    <Text style={styles.tableCell}>{formatNumber(collab.filesUploaded)}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Client Stats */}
          {data.clientStats.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Clients les plus actifs</Text>
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderCell, { flex: 2 }]}>Client</Text>
                  <Text style={styles.tableHeaderCell}>Projets</Text>
                  <Text style={styles.tableHeaderCell}>Vues</Text>
                </View>
                {data.clientStats.slice(0, 10).map((client) => (
                  <View key={client.clientId} style={styles.tableRow}>
                    <Text style={[styles.tableCell, { flex: 2 }]}>{client.clientName}</Text>
                    <Text style={styles.tableCell}>{client.projectsCount}</Text>
                    <Text style={styles.tableCell}>{formatNumber(client.totalViews)}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Goals if available */}
          {data.goals.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Objectifs</Text>
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderCell, { flex: 2 }]}>Objectif</Text>
                  <Text style={styles.tableHeaderCell}>Cible</Text>
                  <Text style={styles.tableHeaderCell}>Actuel</Text>
                  <Text style={styles.tableHeaderCell}>Progression</Text>
                </View>
                {data.goals.map((goal) => {
                  const progress = Math.round((goal.current_value / goal.target_value) * 100);
                  return (
                    <View key={goal.id} style={styles.tableRow}>
                      <Text style={[styles.tableCell, { flex: 2 }]}>{goal.name}</Text>
                      <Text style={styles.tableCell}>{goal.target_value}%</Text>
                      <Text style={styles.tableCell}>{goal.current_value}%</Text>
                      <Text
                        style={[
                          styles.tableCell,
                          { color: progress >= 100 ? "#22c55e" : progress >= 75 ? "#f59e0b" : "#ef4444" },
                        ]}
                      >
                        {progress}%
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Footer */}
          <View style={styles.footer} fixed>
            <Text style={styles.footerText}>
              Rapport genere par Moqup - {workspaceName}
            </Text>
            <Text
              style={styles.pageNumber}
              render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`}
            />
          </View>
        </Page>
      )}
    </Document>
  );
}

// Export function to generate PDF blob
export async function generateReportPDF(props: ReportPDFProps): Promise<Blob> {
  const doc = <ReportPDFDocument {...props} />;
  const blob = await pdf(doc).toBlob();
  return blob;
}

// Download helper function
export async function downloadReportPDF(
  props: ReportPDFProps,
  filename: string = "rapport.pdf"
): Promise<void> {
  const blob = await generateReportPDF(props);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default ReportPDFDocument;
