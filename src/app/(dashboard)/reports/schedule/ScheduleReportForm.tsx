"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Dashboard, ReportFrequency } from "@/lib/reports-types";

interface ScheduleReportFormProps {
  dashboards: Dashboard[];
  selectedDashboardId?: string;
  workspaceId: string;
}

export default function ScheduleReportForm({
  dashboards,
  selectedDashboardId,
  workspaceId,
}: ScheduleReportFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    dashboardId: selectedDashboardId || "",
    frequency: "weekly" as ReportFrequency,
    recipients: "",
    includePdf: true,
    includeCsv: false,
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!formData.name || !formData.dashboardId || !formData.recipients) {
      setError("Veuillez remplir tous les champs obligatoires");
      setLoading(false);
      return;
    }

    const recipients = formData.recipients
      .split(",")
      .map((email) => email.trim())
      .filter((email) => email.includes("@"));

    if (recipients.length === 0) {
      setError("Veuillez entrer au moins une adresse email valide");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/reports/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          dashboardId: formData.dashboardId,
          name: formData.name,
          frequency: formData.frequency,
          recipients,
          includePdf: formData.includePdf,
          includeCsv: formData.includeCsv,
        }),
      });

      if (response.ok) {
        router.refresh();
        setFormData({
          name: "",
          dashboardId: selectedDashboardId || "",
          frequency: "weekly",
          recipients: "",
          includePdf: true,
          includeCsv: false,
        });
      } else {
        const data = await response.json();
        setError(data.error || "Une erreur est survenue");
      }
    } catch (err) {
      setError("Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
          {error}
        </div>
      )}

      {/* Name */}
      <div>
        <label className="block text-sm font-medium text-text-secondary mb-1.5">
          Nom du rapport *
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Ex: Rapport hebdomadaire"
          className="input w-full"
          required
        />
      </div>

      {/* Dashboard selection */}
      <div>
        <label className="block text-sm font-medium text-text-secondary mb-1.5">
          Dashboard a envoyer *
        </label>
        <select
          value={formData.dashboardId}
          onChange={(e) => setFormData({ ...formData, dashboardId: e.target.value })}
          className="input w-full"
          required
        >
          <option value="">Selectionnez un dashboard</option>
          {dashboards.map((dashboard) => (
            <option key={dashboard.id} value={dashboard.id}>
              {dashboard.name}
              {dashboard.is_client_view && " (Vue client)"}
            </option>
          ))}
        </select>
        {dashboards.length === 0 && (
          <p className="text-xs text-text-muted mt-1">
            Aucun dashboard disponible.{" "}
            <a href="/reports/new" className="text-orange hover:underline">
              Creer un dashboard
            </a>
          </p>
        )}
      </div>

      {/* Frequency */}
      <div>
        <label className="block text-sm font-medium text-text-secondary mb-1.5">
          Frequence d'envoi
        </label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: "daily", label: "Quotidien", desc: "Tous les jours a 8h" },
            { value: "weekly", label: "Hebdomadaire", desc: "Chaque lundi a 8h" },
            { value: "monthly", label: "Mensuel", desc: "Le 1er du mois" },
            { value: "project_end", label: "Fin de projet", desc: "Manuel" },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() =>
                setFormData({ ...formData, frequency: option.value as ReportFrequency })
              }
              className={`p-3 rounded-lg border text-left transition-all ${
                formData.frequency === option.value
                  ? "border-orange bg-orange-muted/30"
                  : "border-border hover:border-orange/50"
              }`}
            >
              <p className="font-medium text-text text-sm">{option.label}</p>
              <p className="text-xs text-text-muted">{option.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Recipients */}
      <div>
        <label className="block text-sm font-medium text-text-secondary mb-1.5">
          Destinataires *
        </label>
        <textarea
          value={formData.recipients}
          onChange={(e) => setFormData({ ...formData, recipients: e.target.value })}
          placeholder="email1@example.com, email2@example.com"
          className="input w-full min-h-[80px] resize-none"
          required
        />
        <p className="text-xs text-text-muted mt-1">
          Separez les adresses email par des virgules
        </p>
      </div>

      {/* Format options */}
      <div>
        <label className="block text-sm font-medium text-text-secondary mb-2">
          Format du rapport
        </label>
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.includePdf}
              onChange={(e) => setFormData({ ...formData, includePdf: e.target.checked })}
              className="w-4 h-4 rounded border-border text-orange focus:ring-orange"
            />
            <div className="flex items-center gap-2">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-red-500">
                <path
                  d="M5 2h7l5 5v11a1 1 0 01-1 1H5a1 1 0 01-1-1V3a1 1 0 011-1z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path d="M12 2v5h5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <span className="text-sm text-text">PDF avec graphiques</span>
            </div>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.includeCsv}
              onChange={(e) => setFormData({ ...formData, includeCsv: e.target.checked })}
              className="w-4 h-4 rounded border-border text-orange focus:ring-orange"
            />
            <div className="flex items-center gap-2">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-green-500">
                <path
                  d="M5 2h7l5 5v11a1 1 0 01-1 1H5a1 1 0 01-1-1V3a1 1 0 011-1z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M6 10h8M6 13h6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <span className="text-sm text-text">CSV / Excel pour les donnees</span>
            </div>
          </label>
        </div>
      </div>

      {/* Submit */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={loading || dashboards.length === 0}
          className="btn btn-primary w-full"
        >
          {loading ? "Creation..." : "Creer la planification"}
        </button>
      </div>
    </form>
  );
}
