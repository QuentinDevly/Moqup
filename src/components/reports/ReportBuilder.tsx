"use client";

import { useState, useCallback } from "react";
import type { WidgetConfig, WidgetType, MetricType, Dashboard } from "@/lib/reports-types";
import { defaultWidgets, clientViewWidgets } from "@/lib/reports-types";

interface ReportBuilderProps {
  dashboard?: Dashboard | null;
  onSave: (name: string, description: string, widgets: WidgetConfig[]) => Promise<void>;
  onCancel: () => void;
  isClientView?: boolean;
}

const widgetTypes: { type: WidgetType; label: string; icon: React.ReactNode }[] = [
  {
    type: "stat",
    label: "Statistique",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="3" y="3" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="11" y="3" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="3" y="11" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="11" y="11" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    type: "line_chart",
    label: "Graphique ligne",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path
          d="M3 15l4-4 3 3 7-8"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    type: "bar_chart",
    label: "Graphique barres",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="3" y="10" width="3" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="8.5" y="6" width="3" height="11" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="14" y="3" width="3" height="14" rx="1" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    type: "pie_chart",
    label: "Graphique circulaire",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 3v7l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    type: "table",
    label: "Tableau",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 8h14M3 13h14M10 3v14" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    type: "heatmap",
    label: "Carte de chaleur",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="3" y="3" width="4" height="4" rx="1" fill="currentColor" opacity="0.2" />
        <rect x="8" y="3" width="4" height="4" rx="1" fill="currentColor" opacity="0.6" />
        <rect x="13" y="3" width="4" height="4" rx="1" fill="currentColor" opacity="0.4" />
        <rect x="3" y="8" width="4" height="4" rx="1" fill="currentColor" opacity="0.8" />
        <rect x="8" y="8" width="4" height="4" rx="1" fill="currentColor" />
        <rect x="13" y="8" width="4" height="4" rx="1" fill="currentColor" opacity="0.3" />
        <rect x="3" y="13" width="4" height="4" rx="1" fill="currentColor" opacity="0.5" />
        <rect x="8" y="13" width="4" height="4" rx="1" fill="currentColor" opacity="0.7" />
        <rect x="13" y="13" width="4" height="4" rx="1" fill="currentColor" opacity="0.1" />
      </svg>
    ),
  },
  {
    type: "progress_ring",
    label: "Anneau de progression",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2" opacity="0.3" />
        <path
          d="M10 3a7 7 0 0 1 6.06 3.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    type: "activity_feed",
    label: "Flux d'activite",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <circle cx="5" cy="5" r="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="5" cy="10" r="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="5" cy="15" r="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9 5h8M9 10h6M9 15h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
];

const metricOptions: { value: MetricType; label: string; compatibleWith: WidgetType[] }[] = [
  { value: "total_views", label: "Total des vues", compatibleWith: ["stat", "line_chart"] },
  { value: "unique_visitors", label: "Visiteurs uniques", compatibleWith: ["stat", "line_chart"] },
  { value: "total_annotations", label: "Annotations", compatibleWith: ["stat", "line_chart"] },
  { value: "resolution_rate", label: "Taux de resolution", compatibleWith: ["stat", "progress_ring", "pie_chart"] },
  { value: "files_approved", label: "Fichiers approuves", compatibleWith: ["stat"] },
  { value: "files_rejected", label: "Fichiers rejetes", compatibleWith: ["stat"] },
  { value: "files_pending", label: "Fichiers en attente", compatibleWith: ["stat"] },
  { value: "views_by_project", label: "Vues par projet", compatibleWith: ["bar_chart", "table"] },
  { value: "activity_by_collaborator", label: "Activite par collaborateur", compatibleWith: ["table", "bar_chart"] },
  { value: "top_clients", label: "Top clients", compatibleWith: ["table"] },
  { value: "time_spent", label: "Temps passe", compatibleWith: ["table"] },
  { value: "activity_heatmap", label: "Carte d'activite", compatibleWith: ["heatmap"] },
  { value: "annotations_trend", label: "Tendance annotations", compatibleWith: ["line_chart", "activity_feed"] },
  { value: "views_trend", label: "Tendance vues", compatibleWith: ["line_chart"] },
];

export default function ReportBuilder({
  dashboard,
  onSave,
  onCancel,
  isClientView = false,
}: ReportBuilderProps) {
  const [name, setName] = useState(dashboard?.name || "");
  const [description, setDescription] = useState(dashboard?.description || "");
  const [widgets, setWidgets] = useState<WidgetConfig[]>(
    dashboard?.widgets || (isClientView ? clientViewWidgets : defaultWidgets)
  );
  const [selectedWidget, setSelectedWidget] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showAddWidget, setShowAddWidget] = useState(false);

  const handleAddWidget = useCallback(
    (type: WidgetType) => {
      const compatibleMetrics = metricOptions.filter((m) => m.compatibleWith.includes(type));
      const defaultMetric = compatibleMetrics[0]?.value || "total_views";

      // Find position for new widget
      const maxY = Math.max(0, ...widgets.map((w) => w.position.y + w.position.h));

      const newWidget: WidgetConfig = {
        id: `widget-${Date.now()}`,
        type,
        title: widgetTypes.find((w) => w.type === type)?.label || "Widget",
        metric: defaultMetric,
        position: {
          x: 0,
          y: maxY,
          w: type === "stat" || type === "progress_ring" ? 3 : 6,
          h: type === "stat" || type === "progress_ring" ? 2 : 4,
        },
        settings: {},
      };

      setWidgets([...widgets, newWidget]);
      setSelectedWidget(newWidget.id);
      setShowAddWidget(false);
    },
    [widgets]
  );

  const handleRemoveWidget = useCallback(
    (widgetId: string) => {
      setWidgets(widgets.filter((w) => w.id !== widgetId));
      if (selectedWidget === widgetId) {
        setSelectedWidget(null);
      }
    },
    [widgets, selectedWidget]
  );

  const handleUpdateWidget = useCallback(
    (widgetId: string, updates: Partial<WidgetConfig>) => {
      setWidgets(widgets.map((w) => (w.id === widgetId ? { ...w, ...updates } : w)));
    },
    [widgets]
  );

  const handleSave = async () => {
    if (!name.trim()) return;

    setSaving(true);
    try {
      await onSave(name, description, widgets);
    } finally {
      setSaving(false);
    }
  };

  const selectedWidgetData = selectedWidget ? widgets.find((w) => w.id === selectedWidget) : null;

  return (
    <div className="flex h-full gap-6">
      {/* Main editor area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex-1 max-w-md">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom du dashboard..."
              className="w-full text-2xl font-bold bg-transparent border-none text-text focus:outline-none placeholder:text-text-muted"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optionnel)"
              className="w-full text-sm bg-transparent border-none text-text-secondary focus:outline-none placeholder:text-text-muted mt-1"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddWidget(true)}
              className="btn btn-secondary flex items-center gap-2"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Ajouter widget
            </button>
            <button onClick={onCancel} className="btn btn-secondary">
              Annuler
            </button>
            <button onClick={handleSave} disabled={!name.trim() || saving} className="btn btn-primary">
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </div>

        {/* Widgets preview grid */}
        <div className="flex-1 bg-bg rounded-xl border border-border p-6 overflow-auto">
          <div className="relative min-h-[600px]">
            {widgets.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center text-text-muted">
                <div className="text-center">
                  <svg
                    width="48"
                    height="48"
                    viewBox="0 0 48 48"
                    fill="none"
                    className="mx-auto mb-4 opacity-50"
                  >
                    <rect x="4" y="4" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
                    <rect x="28" y="4" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
                    <rect x="4" y="28" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
                    <rect x="28" y="28" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
                  </svg>
                  <p className="text-lg font-medium mb-1">Aucun widget</p>
                  <p className="text-sm">Ajoutez des widgets pour construire votre dashboard</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-4 auto-rows-[80px]">
                {widgets.map((widget) => (
                  <div
                    key={widget.id}
                    className={`rounded-xl bg-bg-card border transition-all cursor-pointer ${
                      selectedWidget === widget.id
                        ? "border-orange shadow-[0_0_0_2px_rgba(255,102,0,0.2)]"
                        : "border-border hover:border-orange/50"
                    }`}
                    style={{
                      gridColumn: `span ${widget.position.w}`,
                      gridRow: `span ${widget.position.h}`,
                    }}
                    onClick={() => setSelectedWidget(widget.id)}
                  >
                    <div className="h-full p-4 flex flex-col">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-text truncate">{widget.title}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveWidget(widget.id);
                          }}
                          className="p-1 text-text-muted hover:text-red-500 transition-colors"
                        >
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path
                              d="M3 3l8 8M11 3l-8 8"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                            />
                          </svg>
                        </button>
                      </div>
                      <div className="flex-1 flex items-center justify-center text-text-muted">
                        {widgetTypes.find((w) => w.type === widget.type)?.icon}
                      </div>
                      <div className="text-xs text-text-muted text-center mt-2">
                        {widgetTypes.find((w) => w.type === widget.type)?.label}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Widget settings panel */}
      {selectedWidgetData && (
        <div className="w-80 bg-bg-card rounded-xl border border-border p-6 shrink-0">
          <h3 className="text-lg font-semibold text-text mb-4">Configuration du widget</h3>

          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Titre</label>
              <input
                type="text"
                value={selectedWidgetData.title}
                onChange={(e) => handleUpdateWidget(selectedWidgetData.id, { title: e.target.value })}
                className="input w-full"
              />
            </div>

            {/* Metric */}
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Metrique</label>
              <select
                value={selectedWidgetData.metric}
                onChange={(e) =>
                  handleUpdateWidget(selectedWidgetData.id, { metric: e.target.value as MetricType })
                }
                className="input w-full"
              >
                {metricOptions
                  .filter((m) => m.compatibleWith.includes(selectedWidgetData.type))
                  .map((metric) => (
                    <option key={metric.value} value={metric.value}>
                      {metric.label}
                    </option>
                  ))}
              </select>
            </div>

            {/* Size controls */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">
                  Largeur (colonnes)
                </label>
                <input
                  type="number"
                  min={2}
                  max={12}
                  value={selectedWidgetData.position.w}
                  onChange={(e) =>
                    handleUpdateWidget(selectedWidgetData.id, {
                      position: { ...selectedWidgetData.position, w: parseInt(e.target.value) || 2 },
                    })
                  }
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">
                  Hauteur (lignes)
                </label>
                <input
                  type="number"
                  min={2}
                  max={8}
                  value={selectedWidgetData.position.h}
                  onChange={(e) =>
                    handleUpdateWidget(selectedWidgetData.id, {
                      position: { ...selectedWidgetData.position, h: parseInt(e.target.value) || 2 },
                    })
                  }
                  className="input w-full"
                />
              </div>
            </div>

            {/* Type-specific settings */}
            {(selectedWidgetData.type === "line_chart" ||
              selectedWidgetData.type === "bar_chart" ||
              selectedWidgetData.type === "pie_chart") && (
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedWidgetData.settings?.showLegend ?? true}
                    onChange={(e) =>
                      handleUpdateWidget(selectedWidgetData.id, {
                        settings: { ...selectedWidgetData.settings, showLegend: e.target.checked },
                      })
                    }
                    className="w-4 h-4 rounded border-border text-orange focus:ring-orange"
                  />
                  <span className="text-sm text-text">Afficher la legende</span>
                </label>
              </div>
            )}

            {selectedWidgetData.type === "stat" && (
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedWidgetData.settings?.showTrend ?? false}
                    onChange={(e) =>
                      handleUpdateWidget(selectedWidgetData.id, {
                        settings: { ...selectedWidgetData.settings, showTrend: e.target.checked },
                      })
                    }
                    className="w-4 h-4 rounded border-border text-orange focus:ring-orange"
                  />
                  <span className="text-sm text-text">Afficher la tendance</span>
                </label>
              </div>
            )}

            {selectedWidgetData.type === "progress_ring" && (
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">
                  Objectif (%)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={selectedWidgetData.settings?.goal ?? 100}
                  onChange={(e) =>
                    handleUpdateWidget(selectedWidgetData.id, {
                      settings: { ...selectedWidgetData.settings, goal: parseInt(e.target.value) || 100 },
                    })
                  }
                  className="input w-full"
                />
              </div>
            )}

            {(selectedWidgetData.type === "table" ||
              selectedWidgetData.type === "bar_chart" ||
              selectedWidgetData.type === "activity_feed") && (
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">
                  Nombre d'elements
                </label>
                <input
                  type="number"
                  min={3}
                  max={20}
                  value={selectedWidgetData.settings?.limit ?? 10}
                  onChange={(e) =>
                    handleUpdateWidget(selectedWidgetData.id, {
                      settings: { ...selectedWidgetData.settings, limit: parseInt(e.target.value) || 10 },
                    })
                  }
                  className="input w-full"
                />
              </div>
            )}
          </div>

          <div className="mt-6 pt-6 border-t border-border">
            <button
              onClick={() => handleRemoveWidget(selectedWidgetData.id)}
              className="btn btn-secondary w-full text-red-500 hover:bg-red-500/10"
            >
              Supprimer ce widget
            </button>
          </div>
        </div>
      )}

      {/* Add widget modal */}
      {showAddWidget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-bg-card rounded-2xl border border-border p-6 w-full max-w-lg mx-4 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-text">Ajouter un widget</h2>
              <button
                onClick={() => setShowAddWidget(false)}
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

            <div className="grid grid-cols-2 gap-3">
              {widgetTypes.map((widget) => (
                <button
                  key={widget.type}
                  onClick={() => handleAddWidget(widget.type)}
                  className="flex flex-col items-center gap-3 p-4 rounded-xl bg-bg border border-border hover:border-orange/50 hover:bg-orange-muted/30 transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-bg-card flex items-center justify-center text-text-muted group-hover:text-orange transition-colors">
                    {widget.icon}
                  </div>
                  <span className="text-sm font-medium text-text">{widget.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
