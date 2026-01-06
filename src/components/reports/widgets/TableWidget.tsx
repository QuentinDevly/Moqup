"use client";

import type { MetricType, ReportData } from "@/lib/reports-types";

interface TableWidgetProps {
  title: string;
  metric: MetricType;
  data: ReportData;
  settings?: {
    limit?: number;
  };
}

export default function TableWidget({ title, metric, data, settings }: TableWidgetProps) {
  const limit = settings?.limit || 10;

  const renderTable = () => {
    switch (metric) {
      case "views_by_project":
        return <ProjectsTable projects={data.topProjects.slice(0, limit)} />;
      case "activity_by_collaborator":
        return <CollaboratorsTable collaborators={data.collaboratorStats.slice(0, limit)} />;
      case "top_clients":
        return <ClientsTable clients={data.clientStats.slice(0, limit)} />;
      case "time_spent":
        return <TimeSpentTable files={data.timeSpentData.slice(0, limit)} />;
      default:
        return <DailyStatsTable stats={data.dailyStats.slice(-limit)} />;
    }
  };

  return (
    <div className="h-full p-4 flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-text">{title}</h3>
      </div>
      <div className="flex-1 overflow-auto">{renderTable()}</div>
    </div>
  );
}

function ProjectsTable({
  projects,
}: {
  projects: ReportData["topProjects"];
}) {
  if (projects.length === 0) {
    return <EmptyTable />;
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-text-muted border-b border-border">
          <th className="pb-2 font-medium">#</th>
          <th className="pb-2 font-medium">Projet</th>
          <th className="pb-2 font-medium text-right">Vues</th>
          <th className="pb-2 font-medium text-right">Visiteurs</th>
        </tr>
      </thead>
      <tbody>
        {projects.map((project, index) => (
          <tr key={project.projectId} className="border-b border-border/50 hover:bg-bg-subtle">
            <td className="py-2">
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                  index === 0 ? "bg-orange text-white" : "bg-bg-subtle text-text-secondary"
                }`}
              >
                {index + 1}
              </span>
            </td>
            <td className="py-2 text-text truncate max-w-[150px]">{project.projectName}</td>
            <td className="py-2 text-right text-text font-medium">
              {project.totalViews.toLocaleString("fr-FR")}
            </td>
            <td className="py-2 text-right text-text-secondary">
              {project.uniqueVisitors.toLocaleString("fr-FR")}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CollaboratorsTable({
  collaborators,
}: {
  collaborators: ReportData["collaboratorStats"];
}) {
  if (collaborators.length === 0) {
    return <EmptyTable />;
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-text-muted border-b border-border">
          <th className="pb-2 font-medium">Collaborateur</th>
          <th className="pb-2 font-medium text-right">Annotations</th>
          <th className="pb-2 font-medium text-right">Fichiers</th>
        </tr>
      </thead>
      <tbody>
        {collaborators.map((collab) => (
          <tr key={collab.userId} className="border-b border-border/50 hover:bg-bg-subtle">
            <td className="py-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-orange-muted flex items-center justify-center text-xs font-bold text-orange">
                  {collab.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-text truncate max-w-[120px]">{collab.name}</span>
              </div>
            </td>
            <td className="py-2 text-right text-text font-medium">
              {collab.annotationsCount.toLocaleString("fr-FR")}
            </td>
            <td className="py-2 text-right text-text-secondary">
              {collab.filesUploaded.toLocaleString("fr-FR")}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ClientsTable({ clients }: { clients: ReportData["clientStats"] }) {
  if (clients.length === 0) {
    return <EmptyTable />;
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-text-muted border-b border-border">
          <th className="pb-2 font-medium">Client</th>
          <th className="pb-2 font-medium text-right">Projets</th>
          <th className="pb-2 font-medium text-right">Vues</th>
        </tr>
      </thead>
      <tbody>
        {clients.map((client) => (
          <tr key={client.clientId} className="border-b border-border/50 hover:bg-bg-subtle">
            <td className="py-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center text-xs font-bold text-blue-500">
                  {client.clientName.charAt(0).toUpperCase()}
                </div>
                <span className="text-text truncate max-w-[120px]">{client.clientName}</span>
              </div>
            </td>
            <td className="py-2 text-right text-text font-medium">{client.projectsCount}</td>
            <td className="py-2 text-right text-text-secondary">
              {client.totalViews.toLocaleString("fr-FR")}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TimeSpentTable({ files }: { files: ReportData["timeSpentData"] }) {
  if (files.length === 0) {
    return <EmptyTable />;
  }

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h${mins > 0 ? ` ${mins}min` : ""}`;
  };

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-text-muted border-b border-border">
          <th className="pb-2 font-medium">Fichier</th>
          <th className="pb-2 font-medium text-right">Temps</th>
          <th className="pb-2 font-medium text-right">Vues</th>
        </tr>
      </thead>
      <tbody>
        {files.map((file) => (
          <tr key={file.fileId} className="border-b border-border/50 hover:bg-bg-subtle">
            <td className="py-2">
              <div>
                <p className="text-text truncate max-w-[150px]">{file.fileName}</p>
                <p className="text-xs text-text-muted truncate">{file.projectName}</p>
              </div>
            </td>
            <td className="py-2 text-right text-text font-medium">{formatTime(file.totalTime)}</td>
            <td className="py-2 text-right text-text-secondary">{file.viewsCount}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DailyStatsTable({ stats }: { stats: ReportData["dailyStats"] }) {
  if (stats.length === 0) {
    return <EmptyTable />;
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  };

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-text-muted border-b border-border">
          <th className="pb-2 font-medium">Date</th>
          <th className="pb-2 font-medium text-right">Vues</th>
          <th className="pb-2 font-medium text-right">Visiteurs</th>
          <th className="pb-2 font-medium text-right">Annotations</th>
        </tr>
      </thead>
      <tbody>
        {stats.map((stat) => (
          <tr key={stat.date} className="border-b border-border/50 hover:bg-bg-subtle">
            <td className="py-2 text-text">{formatDate(stat.date)}</td>
            <td className="py-2 text-right text-text font-medium">
              {stat.views.toLocaleString("fr-FR")}
            </td>
            <td className="py-2 text-right text-text-secondary">
              {stat.uniqueVisitors.toLocaleString("fr-FR")}
            </td>
            <td className="py-2 text-right text-text-secondary">
              {stat.annotations.toLocaleString("fr-FR")}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EmptyTable() {
  return (
    <div className="h-full flex items-center justify-center text-text-muted">
      <div className="text-center">
        <svg
          width="40"
          height="40"
          viewBox="0 0 48 48"
          fill="none"
          className="mx-auto mb-2 opacity-50"
        >
          <rect x="6" y="8" width="36" height="32" rx="4" stroke="currentColor" strokeWidth="2" />
          <path d="M6 16h36" stroke="currentColor" strokeWidth="2" />
          <path d="M18 8v32M30 8v32" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
        </svg>
        <p className="text-sm">Aucune donnee</p>
      </div>
    </div>
  );
}
