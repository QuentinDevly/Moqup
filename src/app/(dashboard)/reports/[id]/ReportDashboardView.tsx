"use client";

import { useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import DashboardGrid from "@/components/reports/DashboardGrid";
import ReportBuilder from "@/components/reports/ReportBuilder";
import { downloadReportPDF } from "@/components/reports/ReportPDF";
import type { Dashboard, ReportData, WidgetConfig, Period } from "@/lib/reports-types";
import type { Workspace, TeamRole } from "@/types/database";

interface ReportDashboardViewProps {
  dashboard: Dashboard;
  data: ReportData;
  workspace: Workspace;
  period: Period;
  isEditing: boolean;
  userRole: TeamRole;
}

const periodLabels: Record<Period, string> = {
  "7d": "7 derniers jours",
  "30d": "30 derniers jours",
  "90d": "90 derniers jours",
  all: "Depuis le debut",
};

function PeriodSelector({ currentPeriod }: { currentPeriod: Period }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handlePeriodChange = useCallback(
    (period: Period) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("period", period);
      router.push(`?${params.toString()}`);
    },
    [router, searchParams]
  );

  return (
    <div className="flex items-center gap-2">
      {(["7d", "30d", "90d", "all"] as Period[]).map((period) => (
        <button
          key={period}
          onClick={() => handlePeriodChange(period)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
            currentPeriod === period
              ? "bg-orange text-white shadow-[0_4px_12px_rgba(255,102,0,0.3)]"
              : "bg-bg-card text-text-secondary hover:text-text border border-border hover:border-orange/30"
          }`}
        >
          {periodLabels[period]}
        </button>
      ))}
    </div>
  );
}

export default function ReportDashboardView({
  dashboard,
  data,
  workspace,
  period,
  isEditing: initialEditing,
  userRole,
}: ReportDashboardViewProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(initialEditing);
  const [widgets, setWidgets] = useState<WidgetConfig[]>(dashboard.widgets || []);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const canEdit = userRole === "owner" || userRole === "admin";

  const handleWidgetsChange = useCallback((newWidgets: WidgetConfig[]) => {
    setWidgets(newWidgets);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/reports/${dashboard.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ widgets }),
      });

      if (response.ok) {
        setIsEditing(false);
        router.refresh();
      }
    } catch (error) {
      console.error("Error saving dashboard:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      await downloadReportPDF(
        {
          dashboard,
          data,
          workspaceName: workspace.name,
          workspaceLogo: workspace.logo_url,
          period: periodLabels[period],
        },
        `rapport-${dashboard.name.toLowerCase().replace(/\s+/g, "-")}.pdf`
      );
    } catch (error) {
      console.error("Error exporting PDF:", error);
    } finally {
      setExporting(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await fetch(`/api/reports/export?dashboardId=${dashboard.id}&period=${period}&format=csv`);
      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `rapport-${dashboard.name.toLowerCase().replace(/\s+/g, "-")}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error("Error exporting CSV:", error);
    }
  };

  const handleShare = async () => {
    try {
      const response = await fetch("/api/reports/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dashboardId: dashboard.id,
          expiresInDays: 7,
        }),
      });

      if (response.ok) {
        const { token } = await response.json();
        const url = `${window.location.origin}/share/report/${token}`;
        setShareUrl(url);
        setShowShareModal(true);
      }
    } catch (error) {
      console.error("Error sharing report:", error);
    }
  };

  const copyShareUrl = () => {
    if (shareUrl) {
      navigator.clipboard.writeText(shareUrl);
    }
  };

  if (isEditing) {
    return (
      <ReportBuilder
        dashboard={dashboard}
        onSave={async (name, description, newWidgets) => {
          setSaving(true);
          try {
            const response = await fetch(`/api/reports/${dashboard.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name, description, widgets: newWidgets }),
            });

            if (response.ok) {
              setIsEditing(false);
              router.refresh();
            }
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => {
          setIsEditing(false);
          setWidgets(dashboard.widgets || []);
        }}
        isClientView={dashboard.is_client_view}
      />
    );
  }

  return (
    <>
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Link
            href="/reports"
            className="p-2 rounded-lg hover:bg-bg-subtle text-text-muted hover:text-text transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M12 4l-6 6 6 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-headline">{dashboard.name}</h1>
              {dashboard.is_default && (
                <span className="text-xs bg-orange/10 text-orange px-2 py-1 rounded-full font-medium">
                  Par defaut
                </span>
              )}
              {dashboard.is_client_view && (
                <span className="text-xs bg-purple-500/10 text-purple-500 px-2 py-1 rounded-full font-medium">
                  Vue client
                </span>
              )}
            </div>
            {dashboard.description && (
              <p className="text-body text-text-secondary mt-1">{dashboard.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Suspense fallback={<div className="h-9 w-72 bg-bg-card rounded-lg animate-pulse" />}>
            <PeriodSelector currentPeriod={period} />
          </Suspense>
        </div>
      </div>

      {/* Actions bar */}
      <div className="flex items-center justify-between mb-6 p-4 bg-bg-card rounded-xl border border-border">
        <div className="flex items-center gap-3">
          {/* Export dropdown */}
          <div className="relative group">
            <button className="btn btn-secondary flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M3 10v2a2 2 0 002 2h6a2 2 0 002-2v-2M8 2v8M8 10L5 7M8 10l3-3"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Exporter
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            <div className="absolute top-full left-0 mt-1 py-2 bg-bg-card rounded-lg border border-border shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20 min-w-[160px]">
              <button
                onClick={handleExportPDF}
                disabled={exporting}
                className="w-full px-4 py-2 text-left text-sm text-text hover:bg-bg-subtle flex items-center gap-2"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-red-500">
                  <path
                    d="M4 1h6l4 4v9a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path d="M10 1v4h4" stroke="currentColor" strokeWidth="1.5" />
                </svg>
                {exporting ? "Export..." : "PDF"}
              </button>
              <button
                onClick={handleExportCSV}
                className="w-full px-4 py-2 text-left text-sm text-text hover:bg-bg-subtle flex items-center gap-2"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-green-500">
                  <path
                    d="M4 1h6l4 4v9a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path d="M5 8h6M5 11h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                CSV / Excel
              </button>
            </div>
          </div>

          {/* Share button */}
          <button onClick={handleShare} className="btn btn-secondary flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="12" cy="4" r="2" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="4" cy="8" r="2" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="M6 9l4 2M6 7l4-2" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            Partager
          </button>

          {/* Schedule button */}
          <Link
            href={`/reports/schedule?dashboard=${dashboard.id}`}
            className="btn btn-secondary flex items-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 5v3l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Planifier
          </Link>
        </div>

        {canEdit && (
          <button
            onClick={() => setIsEditing(true)}
            className="btn btn-primary flex items-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M11.5 2.5l2 2M2 14l1-4 9-9 2 2-9 9-4 1z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Modifier
          </button>
        )}
      </div>

      {/* Dashboard Grid */}
      <div className="bg-bg-card rounded-xl border border-border p-6">
        {widgets.length === 0 ? (
          <div className="py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-bg-subtle flex items-center justify-center mx-auto mb-4">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="text-text-muted">
                <rect x="4" y="4" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
                <rect x="18" y="4" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
                <rect x="4" y="18" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
                <rect x="18" y="18" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-text mb-2">Dashboard vide</h3>
            <p className="text-text-muted mb-4">Ce dashboard n'a pas encore de widgets configures</p>
            {canEdit && (
              <button onClick={() => setIsEditing(true)} className="btn btn-primary">
                Ajouter des widgets
              </button>
            )}
          </div>
        ) : (
          <DashboardGrid
            widgets={widgets}
            data={data}
            editable={false}
            onWidgetsChange={handleWidgetsChange}
          />
        )}
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-bg-card rounded-2xl border border-border p-6 w-full max-w-md mx-4 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-text">Partager le rapport</h2>
              <button
                onClick={() => setShowShareModal(false)}
                className="p-2 text-text-muted hover:text-text transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M5 5l10 10M15 5L5 15"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <div className="mb-6">
              <p className="text-sm text-text-secondary mb-3">
                Ce lien permet d'acceder au rapport en lecture seule. Il expire dans 7 jours.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={shareUrl || ""}
                  readOnly
                  className="input flex-1 text-sm"
                />
                <button onClick={copyShareUrl} className="btn btn-secondary">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="5" y="5" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" />
                    <path
                      d="M11 3H4a1 1 0 00-1 1v7"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button onClick={() => setShowShareModal(false)} className="btn btn-secondary">
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
